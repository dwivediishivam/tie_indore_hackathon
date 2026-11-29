import "server-only";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { DeleteObjectCommand, GetObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { MEDIA_PATH } from "../schema.ts";
import { HttpError } from "./http.ts";

export const MAX_IMAGE_BYTES = 1_800_000;
export const MAX_MEDIA_PER_WORKSPACE = 150;

const TYPES = {
  jpg: { mime: "image/jpeg", magic: (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  png: { mime: "image/png", magic: (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  webp: { mime: "image/webp", magic: (b: Buffer) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP" },
} as const;
export type Ext = keyof typeof TYPES;

/** The type comes from the bytes themselves, never from what the sender says it is. */
export function sniff(bytes: Buffer): Ext | null {
  return (Object.keys(TYPES) as Ext[]).find((ext) => TYPES[ext].magic(bytes)) ?? null;
}
export const mimeOf = (name: string) => TYPES[name.split(".").pop() as Ext].mime;

const s3 = () => new S3Client({
  endpoint: process.env.SETU_S3_ENDPOINT, region: process.env.SETU_S3_REGION, forcePathStyle: true,
  credentials: { accessKeyId: process.env.SETU_S3_ACCESS_KEY_ID!, secretAccessKey: process.env.SETU_S3_SECRET_ACCESS_KEY! },
});
const localDir = () => path.join(process.cwd(), ".data", "media");

export async function putImage(slug: string, bytes: Buffer): Promise<string> {
  const ext = sniff(bytes);
  if (!ext) throw new HttpError(415, "Use a JPG, PNG or WebP picture.");
  if (bytes.length > MAX_IMAGE_BYTES) throw new HttpError(413, "That picture is too large.");
  const name = `${createHash("sha256").update(bytes).digest("hex")}.${ext}`;
  if (process.env.SETU_S3_BUCKET) {
    await s3().send(new PutObjectCommand({ Bucket: process.env.SETU_S3_BUCKET, Key: `media/${slug}/${name}`, Body: bytes, ContentType: TYPES[ext].mime }));
  } else {
    if (process.env.VERCEL) throw new HttpError(503, "Image storage is not configured.");
    await mkdir(path.join(localDir(), slug), { recursive: true });
    await writeFile(path.join(localDir(), slug, name), bytes);
  }
  return `/media/${slug}/${name}`;
}

export async function getImage(mediaPath: string): Promise<Buffer | null> {
  if (!MEDIA_PATH.test(mediaPath)) return null;
  const key = mediaPath.slice(1);
  try {
    if (process.env.SETU_S3_BUCKET) {
      const object = await s3().send(new GetObjectCommand({ Bucket: process.env.SETU_S3_BUCKET, Key: key }));
      return Buffer.from(await object.Body!.transformToByteArray());
    }
    return await readFile(path.join(localDir(), key.slice("media/".length)));
  } catch (error) {
    const e = error as { $metadata?: { httpStatusCode?: number }; code?: string };
    if (e.$metadata?.httpStatusCode === 404 || e.code === "ENOENT") return null;
    throw error;
  }
}

/** Deleting a workspace deletes all of its pictures. */
export async function removeImages(slug: string) {
  if (!/^shop-[0-9a-f]{10}$/.test(slug)) return;
  const Bucket = process.env.SETU_S3_BUCKET;
  if (!Bucket) {
    await readdir(path.join(localDir(), slug)).catch(() => []);
    await rm(path.join(localDir(), slug), { recursive: true, force: true });
    return;
  }
  const client = s3();
  const listed = await client.send(new ListObjectsV2Command({ Bucket, Prefix: `media/${slug}/` }));
  await Promise.all((listed.Contents ?? []).map((o) => client.send(new DeleteObjectCommand({ Bucket, Key: o.Key! }))));
}
