/* eslint-disable @next/next/no-img-element */
import { readFileSync } from "fs";
import { join } from "path";

// App icons are built from /public/logo.png (the favicon mark) on a white square.
let dataUrl: string | null = null;
function logo() {
  if (!dataUrl) dataUrl = `data:image/png;base64,${readFileSync(join(process.cwd(), "public", "logo.png")).toString("base64")}`;
  return dataUrl;
}

const MARK = { w: 465, h: 295, cx: 234, cy: 153, span: 292 };

/** `fill` is the share of the icon width the mark spans; maskable icons need a smaller one (safe zone). */
export function AppIcon({ size, padded = false }: { size: number; padded?: boolean }) {
  const fill = padded ? 0.62 : 0.8;
  const k = (size * fill) / MARK.span;
  return (
    <div style={{ width: size, height: size, display: "flex", position: "relative", background: "#ffffff" }}>
      <img
        src={logo()}
        width={MARK.w * k}
        height={MARK.h * k}
        style={{ position: "absolute", left: size / 2 - MARK.cx * k, top: size / 2 - MARK.cy * k }}
        alt=""
      />
    </div>
  );
}
