import type { Metadata } from "next";
import { Site } from "@/components/site/Site";
import { exampleRecord } from "@/lib/example";
import { TEMPLATES, THEMES_LIST } from "@/lib/schema";

export const metadata: Metadata = { title: "Example shop: Reva Chhaap", description: "A fictional Bagh block-print shop showing what Vyapar Setu builds." };

export default async function Example({ searchParams }: { searchParams: Promise<{ design?: string; colour?: string }> }) {
  const { design, colour } = await searchParams;
  return <Site preview record={exampleRecord(TEMPLATES.find((t) => t === design), THEMES_LIST.find((t) => t === colour))} />;
}
