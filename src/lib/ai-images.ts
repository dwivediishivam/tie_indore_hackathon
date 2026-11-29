/** OpenAI image calls. Prompts are fixed here: owners pick a style, they never type a prompt. */

export const BANNER_STYLES = {
  workshop: { label: "Craft workshop", prompt: "a hand block printing worktable with carved wooden printing blocks, small dye trays and printed cotton cloth, warm window light, rustic central Indian workshop" },
  drying: { label: "Fabric in the sun", prompt: "long lengths of printed cotton fabric hung to dry in the open air in rural India, warm late afternoon light, green trees behind" },
  festive: { label: "Marigold festive", prompt: "marigold garlands and warm festive light against a soft wall, calm open space" },
  spices: { label: "Spice colours", prompt: "an elegant flat-lay of whole spices in small brass bowls arranged around the edges, warm light, open space in the middle" },
  monsoon: { label: "Monsoon green", prompt: "fresh green leaves with rain drops and soft monsoon light around the edges, open space in the middle" },
} as const;
export type BannerStyle = keyof typeof BANNER_STYLES;

export const SCENES = {
  studio: { label: "Clean studio", prompt: "a clean warm off-white seamless studio backdrop with soft even light and a gentle natural shadow, product centred and straightened" },
  daylight: { label: "Window daylight", prompt: "a warm sand-coloured plaster surface with soft side window light and a gentle shadow" },
  wood: { label: "Teak table", prompt: "a simple teak wood table against a warm limewashed wall, soft daylight" },
  linen: { label: "Linen flat lay", prompt: "a light linen-textured surface, soft daylight, gentle shadow, product centred" },
  festive: { label: "Festive", prompt: "a warm festive surface with softly blurred marigold flowers far at the edges, product fully clear and centred" },
} as const;
export type Scene = keyof typeof SCENES;

const FIDELITY = "Keep the product itself EXACTLY as it is: same material, same printed motifs, same pattern layout, same colours, same shape, same folds, same quantity, same labels. Do not redraw, add or invent any product detail.";

/** Image generation uses OpenAI's own endpoint, so it is only on when that is the configured provider. */
export const imageModelName = () => (process.env.LLM_API_KEY && process.env.LLM_BASE_URL?.includes("api.openai.com")
  ? process.env.LLM_IMAGE_MODEL || "gpt-image-2.6-flare" : null);

let day = "";
let images = 0;
/** Images cost far more than chat, so they have their own cap. Per server instance. */
export function withinImageBudget(today = new Date().toISOString().slice(0, 10)): boolean {
  if (today !== day) { day = today; images = 0; }
  return ++images <= Number(process.env.LLM_IMAGE_DAILY_LIMIT || 60);
}

async function call(url: string, init: RequestInit): Promise<Buffer | null> {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(55_000) });
    if (!res.ok) { console.error(`Image request failed with status ${res.status}`); return null; }
    const data: string | undefined = (await res.json()).data?.[0]?.b64_json;
    return data ? Buffer.from(data, "base64") : null;
  } catch (error) {
    console.error("Image request failed:", error instanceof Error ? error.name : "unknown");
    return null;
  }
}

const auth = () => ({ Authorization: `Bearer ${process.env.LLM_API_KEY}` });

export async function generateBanner(style: BannerStyle): Promise<Buffer | null> {
  const model = imageModelName();
  if (!model) return null;
  return call(`${process.env.LLM_BASE_URL}/images/generations`, {
    method: "POST", headers: { ...auth(), "Content-Type": "application/json" },
    body: JSON.stringify({
      model, n: 1, size: "1536x1024", quality: "low", output_format: "jpeg", output_compression: 82,
      prompt: `A wide editorial photograph for a small Indian shop's website cover: ${BANNER_STYLES[style].prompt}. No people, no hands, no text, no letters, no logos.`,
    }),
  });
}

/** Restyles the background and lighting of the owner's own photo. */
export async function studioPhoto(photo: Buffer, mime: string, scene: Scene): Promise<Buffer | null> {
  const model = imageModelName();
  if (!model) return null;
  const form = new FormData();
  form.set("model", model);
  form.set("prompt", `Turn this phone photo into a professional e-commerce product photo. ${FIDELITY} Only remove background clutter, fix the lighting and place the product on ${SCENES[scene].prompt}. No text, no logos, no people.`);
  form.set("size", "1024x1024");
  form.set("quality", "low");
  form.set("output_format", "jpeg");
  form.set("output_compression", "86");
  form.append("image[]", new Blob([new Uint8Array(photo)], { type: mime }), `photo.${mime.split("/")[1]}`);
  return call(`${process.env.LLM_BASE_URL}/images/edits`, { method: "POST", headers: auth(), body: form });
}
