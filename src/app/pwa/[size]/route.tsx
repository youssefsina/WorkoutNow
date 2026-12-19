import { ImageResponse } from "next/og";
import { AppIcon } from "@/lib/appIcon";

const SIZES = ["192", "512", "maskable-512"];

export function generateStaticParams() {
  return SIZES.map((size) => ({ size }));
}

export function GET(_req: Request, { params }: { params: { size: string } }) {
  const maskable = params.size.startsWith("maskable");
  const px = parseInt(params.size.replace("maskable-", "")) === 192 ? 192 : 512;
  return new ImageResponse(<AppIcon size={px} padded={maskable} />, { width: px, height: px });
}
