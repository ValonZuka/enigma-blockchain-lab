function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadCertificateSvg(svg: SVGSVGElement | null, filename: string) {
  if (!svg) throw new Error("Certifikata nuk është gati për shkarkim.");
  downloadBlob(
    new Blob([new XMLSerializer().serializeToString(svg)], {
      type: "image/svg+xml;charset=utf-8",
    }),
    filename,
  );
}

export async function downloadCertificatePng(svg: SVGSVGElement | null, filename: string) {
  if (!svg) throw new Error("Certifikata nuk është gati për shkarkim.");
  const svgUrl = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(svg)], {
      type: "image/svg+xml;charset=utf-8",
    }),
  );
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Certifikata nuk mund të përgatitej si PNG."));
      image.src = svgUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = 2400;
    canvas.height = 1700;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Shfletuesi nuk mund të krijojë figurën PNG.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!png) throw new Error("Skedari PNG nuk mund të krijohej.");
    downloadBlob(png, filename);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
