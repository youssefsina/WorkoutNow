import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-6 text-center">
      <div>
        <div className="num font-display text-7xl font-bold">404</div>
        <p className="mt-2 text-muted">This page doesn&apos;t exist.</p>
        <Link href="/" className="btn-primary mt-6 h-11 px-6 text-sm">
          Build a workout
        </Link>
      </div>
    </div>
  );
}
