/* eslint-disable @next/next/no-img-element */

// The WorkoutNow mark: the blue "W" with a rising arrow from /public/logo.png (also the favicon).
// The source image is 465 × 295 with the mark at roughly x 88–380, y 55–252, so it is
// positioned to sit centred on a white rounded tile, like the favicon.
const MARK = { w: 465, cx: 234, cy: 153, span: 292 };

export function LogoMark({ className = "h-7 w-7", fill = 0.82 }: { className?: string; fill?: number }) {
  const scale = (fill * 100) / MARK.span; // % of tile per source pixel
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-[28%] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06)] ${className}`}>
      <img
        src="/logo.png"
        alt=""
        aria-hidden
        draggable={false}
        className="absolute max-w-none"
        style={{
          width: `${MARK.w * scale}%`,
          left: `${50 - MARK.cx * scale}%`,
          top: `${50 - MARK.cy * scale}%`,
        }}
      />
    </span>
  );
}

export default function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className="h-8 w-8" />
      <span className="font-display text-[17px] font-semibold tracking-tight">
        Workout<span className="text-muted">Now</span>
      </span>
    </span>
  );
}
