/** Frames the owner's own photo on a white square. Product pixels are only resized, never generated. */
export async function framePhoto(file: File): Promise<string> {
  const image = await createImageBitmap(file);
  for (const [size, quality] of [[640, 0.82], [560, 0.72], [440, 0.65], [320, 0.6]] as const) {
    const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, size, size);
    const scale = (size * 0.92) / Math.max(image.width, image.height);
    const w = image.width * scale, h = image.height * scale;
    context.drawImage(image, (size - w) / 2, (size - h) / 2, w, h);
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length <= 100_000) return url;
  }
  throw new Error("Could not make this photo small enough.");
}
