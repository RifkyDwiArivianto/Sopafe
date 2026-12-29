/** Menyimpan SVG flowchart (beserta warnanya) sebagai PNG, dengan judul dan keterangan di atasnya. */
const PROPS = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-dasharray", "opacity", "font-family", "font-size", "font-weight", "letter-spacing", "text-anchor", "dominant-baseline"];

export async function exportFlowchartPng(svg: SVGSVGElement, title: string, subtitle: string, legend: string, filename: string) {
  const { width, height } = svg.viewBox.baseVal;
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const from = svg.querySelectorAll("*");
  // variabel CSS tidak ikut ke berkas gambar, jadi warna dan huruf ditulis langsung
  copy.querySelectorAll("*").forEach((el, i) => {
    const css = getComputedStyle(from[i]);
    for (const p of PROPS) (el as SVGElement).style.setProperty(p, css.getPropertyValue(p));
  });
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(width));
  copy.setAttribute("height", String(height));

  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await img.decode();

  const pad = 24;
  const head = legend ? 76 : 56;
  const w = Math.max(width, 480) + pad * 2;
  const h = height + head + pad * 2;
  const canvas = document.createElement("canvas");
  // 2x agar tajam, diturunkan bila melewati batas kanvas peramban HP (sekitar 16 juta piksel)
  const scale = Math.min(2, Math.sqrt(16_000_000 / (w * h)));
  canvas.width = Math.floor(w * scale);
  canvas.height = Math.floor(h * scale);
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Kanvas tidak tersedia.");
  g.scale(scale, scale);
  g.fillStyle = "#fff";
  g.fillRect(0, 0, w, h);
  const family = getComputedStyle(document.body).fontFamily;
  g.textBaseline = "top";
  g.fillStyle = "#15181e";
  g.font = `600 20px ${family}`;
  g.fillText(title, pad, pad, w - pad * 2);
  g.font = `13px ${family}`;
  g.fillText(subtitle, pad, pad + 30, w - pad * 2);
  if (legend) g.fillText(legend, pad, pad + 50, w - pad * 2);
  g.drawImage(img, pad, pad + head, width, height);

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("Gambar terlalu besar.");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
