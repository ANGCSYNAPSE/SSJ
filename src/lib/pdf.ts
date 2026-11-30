/**
 * A very small PDF writer: one page with pictures placed on it, which is all a printable card or certificate needs. Sizes and
 * positions are in millimetres, measured from the top left of the page.
 */
export interface PdfPicture {
  /** A JPEG, as made by canvas.toBlob(..., "image/jpeg"). */
  jpeg: Uint8Array;
  pixelWidth: number;
  pixelHeight: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

const POINTS = 72 / 25.4;

export function makePdf(pageWidth: number, pageHeight: number, pictures: PdfPicture[], lines: [number, number, number, number][] = []): Blob {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (data: string | Uint8Array) => {
    const bytes = typeof data === "string" ? encoder.encode(data) : data;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, body: () => void) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    body();
    push("\nendobj\n");
  };
  const n = (value: number) => (value * POINTS).toFixed(2);

  const content = [
    ...pictures.map((p, i) => `q ${n(p.width)} 0 0 ${n(p.height)} ${n(p.x)} ${n(pageHeight - p.y - p.height)} cm /P${i} Do Q`),
    // thin grey cutting guides
    ...(lines.length ? ["0.6 G 0.25 w", ...lines.map(([x1, y1, x2, y2]) => `${n(x1)} ${n(pageHeight - y1)} m ${n(x2)} ${n(pageHeight - y2)} l S`)] : []),
  ].join("\n");

  push("%PDF-1.4\n");
  object(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
  object(2, () => push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"));
  const resources = pictures.map((_, i) => `/P${i} ${5 + i} 0 R`).join(" ");
  object(3, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(pageWidth)} ${n(pageHeight)}] /Resources << /XObject << ${resources} >> >> /Contents 4 0 R >>`));
  object(4, () => push(`<< /Length ${encoder.encode(content).length} >>\nstream\n${content}\nendstream`));
  pictures.forEach((p, i) =>
    object(5 + i, () => {
      push(`<< /Type /XObject /Subtype /Image /Width ${p.pixelWidth} /Height ${p.pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`);
      push(p.jpeg);
      push("\nendstream");
    }),
  );
  const start = length;
  const count = 5 + pictures.length;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id += 1) push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

export const canvasToBlob = (canvas: HTMLCanvasElement, type = "image/png", quality?: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The picture could not be made."))), type, quality));

export const canvasToJpeg = async (canvas: HTMLCanvasElement) => new Uint8Array(await (await canvasToBlob(canvas, "image/jpeg", 0.94)).arrayBuffer());

/** Hands a file to the browser to save. */
export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const fileSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "member";
