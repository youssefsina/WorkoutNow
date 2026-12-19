"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center p-6">
      <div className="text-center">
        <h2 className="font-display text-3xl font-bold">Something went wrong</h2>
        <p className="mt-2 text-muted">{error.message || "An unexpected error occurred."}</p>
        <button onClick={() => reset()} className="btn-primary mt-6 h-11 px-6 text-sm">
          Try again
        </button>
      </div>
    </div>
  );
}
