import { getImage, mimeOf } from "@/lib/server/media";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string; name: string }> }) {
  const { slug, name } = await params;
  const path = `/media/${slug}/${name}`;
  const bytes = await getImage(path);
  if (!bytes) return new Response("Not found", { status: 404 });
  // The name is a hash of the content, so a given address can never change.
  return new Response(new Uint8Array(bytes), { headers: {
    "Content-Type": mimeOf(name), "Cache-Control": "public, max-age=31536000, immutable",
    "Content-Security-Policy": "default-src 'none'", "X-Content-Type-Options": "nosniff",
  } });
}
