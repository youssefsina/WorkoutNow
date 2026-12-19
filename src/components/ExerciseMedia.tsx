"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { imageUrl } from "@/lib/muscles";

/**
 * Exercise photos come in two frames (start and end position).
 * Crossfading them gives a lightweight motion demo. Photos are desaturated
 * to sit quietly in the UI and regain colour on hover, or when `live` is set.
 */
export default function ExerciseMedia({
  id,
  name,
  className = "",
  live = false,
  animate = true,
}: {
  id: string;
  name: string;
  className?: string;
  live?: boolean;
  animate?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className={`flex items-center justify-center bg-raised text-faint ${className}`}>
        <ImageOff size={20} />
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden bg-raised ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl(id, 0)}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`photo absolute inset-0 h-full w-full object-cover ${live ? "photo-live" : ""}`}
      />
      {animate && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl(id, 1)}
          alt=""
          aria-hidden
          loading="lazy"
          className={`photo frame-b absolute inset-0 h-full w-full object-cover ${live ? "photo-live" : ""}`}
        />
      )}
    </div>
  );
}
