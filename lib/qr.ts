// A QR code as one SVG path, with qrcode-generator. `margin` is the quiet zone, in modules.
import qrcode from "qrcode-generator";

export type Ecc = "L" | "M" | "Q" | "H";

export function qrPath(text: string, ecc: Ecc, margin: number) {
  const qr = qrcode(0, ecc);
  qr.addData(text, "Byte");
  qr.make();
  const count = qr.getModuleCount();
  let d = "";
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) if (qr.isDark(row, col)) d += `M${col + margin} ${row + margin}h1v1h-1z`;
  }
  return { d, size: count + margin * 2, modules: count };
}
