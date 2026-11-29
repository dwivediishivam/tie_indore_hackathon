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

/** Crops an illustration to a wide banner and shrinks it enough to sit inside the signed record. */
export async function fitBanner(source: string): Promise<string> {
  const image = await createImageBitmap(await (await fetch(source)).blob());
  for (const [width, quality] of [[1200, 0.76], [1040, 0.7], [880, 0.64], [720, 0.58]] as const) {
    const height = Math.round(width / 2.4);
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    const scale = Math.max(width / image.width, height / image.height);
    // Anchored near the top, where the decoration usually sits.
    canvas.getContext("2d")!.drawImage(image, (width - image.width * scale) / 2, (height - image.height * scale) * 0.15, image.width * scale, image.height * scale);
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length <= 100_000) return url;
  }
  throw new Error("Could not make this image small enough.");
}
