import "server-only";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { neon } from "@neondatabase/serverless";
import { emptyWorkspace, type Workspace } from "../schema.ts";

export const slugFor = (id: string) => `shop-${id.replace(/-/g, "").slice(0, 10)}`;
const isId = (id: string) => /^[0-9a-f-]{36}$/.test(id);
const isSlug = (slug: string) => /^shop-[0-9a-f]{10}$/.test(slug);

interface Store {
  load(id: string): Promise<Workspace | null>;
  loadBySlug(slug: string): Promise<Workspace | null>;
  /** Runs fn on the latest workspace and saves it without losing concurrent writes. */
  mutate(id: string, fn: (ws: Workspace) => Workspace | Promise<Workspace>): Promise<Workspace>;
  remove(id: string): Promise<void>;
}

function fileStore(): Store {
  const dir = path.join(process.cwd(), ".data", "workspaces");
  const fileFor = (slug: string) => path.join(dir, `${slug}.json`);
  const read = async (slug: string): Promise<Workspace | null> => {
    try { return JSON.parse(await readFile(fileFor(slug), "utf8")); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return null; throw error; }
  };
  const queues = new Map<string, Promise<unknown>>();
  const load = async (id: string) => {
    if (!isId(id)) return null;
    const ws = await read(slugFor(id));
    return ws?.id === id ? ws : null;
  };
  return {
    load,
    async remove(id) {
      await queues.get(id)?.catch(() => {});
      if (await load(id)) await rm(fileFor(slugFor(id)), { force: true });
    },
    loadBySlug: async (slug) => (isSlug(slug) ? read(slug) : null),
    mutate(id, fn) {
      const job = (queues.get(id) ?? Promise.resolve()).catch(() => {}).then(async () => {
        const next = await fn((await load(id)) ?? emptyWorkspace(id, slugFor(id)));
        await mkdir(dir, { recursive: true });
        const tmp = `${fileFor(next.slug)}.tmp`;
        await writeFile(tmp, JSON.stringify(next));
        await rename(tmp, fileFor(next.slug));
        return next;
      });
      queues.set(id, job);
      return job;
    },
  };
}

function neonStore(url: string): Store {
  const sql = neon(url);
  let ready: Promise<unknown> | null = null;
  const init = () => (ready ??= sql.query(
    "CREATE TABLE IF NOT EXISTS setu_workspaces (id text PRIMARY KEY, slug text UNIQUE NOT NULL, rev integer NOT NULL, data jsonb NOT NULL)"));
  const row = async (column: "id" | "slug", value: string) => {
    await init();
    const rows = (await sql.query(`SELECT rev, data FROM setu_workspaces WHERE ${column} = $1`, [value])) as { rev: number; data: Workspace }[];
    return rows[0] ?? null;
  };
  return {
    load: async (id) => (await row("id", id))?.data ?? null,
    loadBySlug: async (slug) => (await row("slug", slug))?.data ?? null,
    async remove(id) {
      await init();
      await sql.query("DELETE FROM setu_workspaces WHERE id = $1", [id]);
    },
    async mutate(id, fn) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const current = await row("id", id);
        const next = await fn(current?.data ?? emptyWorkspace(id, slugFor(id)));
        const saved = (current
          ? await sql.query("UPDATE setu_workspaces SET data = $2, rev = rev + 1 WHERE id = $1 AND rev = $3 RETURNING id", [id, JSON.stringify(next), current.rev])
          : await sql.query("INSERT INTO setu_workspaces (id, slug, rev, data) VALUES ($1, $2, 1, $3) ON CONFLICT DO NOTHING RETURNING id", [id, next.slug, JSON.stringify(next)])) as unknown[];
        if (saved.length) return next;
      }
      throw new Error("The workspace is busy. Please try again.");
    },
  };
}

/**
 * One private JSON object per workspace. Writes are conditional on the object's ETag, so of two
 * simultaneous saves only one lands and the other is redone on the newer copy.
 */
function objectStore(Bucket: string): Store {
  const s3 = new S3Client({
    endpoint: process.env.SETU_S3_ENDPOINT, region: process.env.SETU_S3_REGION, forcePathStyle: true,
    credentials: { accessKeyId: process.env.SETU_S3_ACCESS_KEY_ID!, secretAccessKey: process.env.SETU_S3_SECRET_ACCESS_KEY! },
  });
  const keyFor = (slug: string) => `workspaces/${slug}.json`;
  const status = (error: unknown) => (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
  const read = async (slug: string) => {
    try {
      const object = await s3.send(new GetObjectCommand({ Bucket, Key: keyFor(slug) }));
      return { ws: JSON.parse(await object.Body!.transformToString()) as Workspace, etag: object.ETag! };
    } catch (error) {
      if (status(error) === 404) return null;
      throw error;
    }
  };
  const load = async (id: string) => {
    if (!isId(id)) return null;
    const found = await read(slugFor(id));
    return found?.ws.id === id ? found.ws : null;
  };
  return {
    load,
    loadBySlug: async (slug) => (isSlug(slug) ? ((await read(slug))?.ws ?? null) : null),
    async remove(id) {
      if (await load(id)) await s3.send(new DeleteObjectCommand({ Bucket, Key: keyFor(slugFor(id)) }));
    },
    async mutate(id, fn) {
      for (let attempt = 0; attempt < 6; attempt++) {
        const current = await read(slugFor(id));
        if (current && current.ws.id !== id) throw new Error("Workspace address collision.");
        const next = await fn(current?.ws ?? emptyWorkspace(id, slugFor(id)));
        try {
          await s3.send(new PutObjectCommand({
            Bucket, Key: keyFor(next.slug), Body: JSON.stringify(next), ContentType: "application/json",
            ...(current ? { IfMatch: current.etag } : { IfNoneMatch: "*" }),
          }));
          return next;
        } catch (error) {
          if (status(error) !== 412 && status(error) !== 409) throw error;
          await new Promise((resolve) => setTimeout(resolve, 40 * (attempt + 1) + Math.random() * 80));
        }
      }
      throw new Error("The workspace is busy. Please try again.");
    },
  };
}

let instance: Store | null = null;
export function store(): Store {
  if (instance) return instance;
  if (process.env.SETU_S3_BUCKET) return (instance = objectStore(process.env.SETU_S3_BUCKET));
  if (process.env.DATABASE_URL) return (instance = neonStore(process.env.DATABASE_URL));
  if (process.env.VERCEL) throw new Error("Set SETU_S3_BUCKET or DATABASE_URL: serverless hosting has no durable local disk.");
  return (instance = fileStore());
}
