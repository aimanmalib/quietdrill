"use client";

// A QR code drawn in the page with qrcode-generator: one SVG path, dark on white in both themes, with a quiet zone of
// `margin` modules. Nothing leaves the browser.
import { qrPath, type Ecc } from "@/lib/qr";

export function QrCode({ text, label, ecc, margin }: { text: string; label: string; ecc: string; margin: number }) {
  const { d, size, modules } = qrPath(text, ecc as Ecc, margin);
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      className="mt-3 block aspect-square w-qr max-w-full"
      data-testid="qr"
      data-modules={modules}
    >
      <rect width={size} height={size} className="fill-[var(--qr-light)]" />
      <path d={d} className="fill-[var(--qr-dark)]" />
    </svg>
  );
}
