// Monoline equipment icons, 24×24, drawn to match lucide's 1.75 stroke.
export default function EquipmentIcon({ kind, className = "h-6 w-6" }: { kind: string; className?: string }) {
  const p = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  const body = (() => {
    switch (kind) {
      case "body only":
        return (
          <>
            <circle cx="12" cy="4.5" r="2" {...p} />
            <path d="M5 9.5l7 1 7-1M12 10.5v4.5M12 15l-3.5 6M12 15l3.5 6" {...p} />
          </>
        );
      case "dumbbell":
        return (
          <>
            <path d="M8.5 12h7" {...p} />
            <rect x="4.5" y="7.5" width="4" height="9" rx="1.2" {...p} />
            <rect x="15.5" y="7.5" width="4" height="9" rx="1.2" {...p} />
            <path d="M2.5 10v4M21.5 10v4" {...p} />
          </>
        );
      case "barbell":
        return (
          <>
            <path d="M1.5 12h21" {...p} />
            <rect x="4.5" y="6" width="2.5" height="12" rx="1" {...p} />
            <rect x="17" y="6" width="2.5" height="12" rx="1" {...p} />
            <path d="M8.5 8.5v7M15.5 8.5v7" {...p} />
          </>
        );
      case "kettlebells":
        return (
          <>
            <path d="M9 9.2V7a3 3 0 016 0v2.2" {...p} />
            <path d="M6.5 15a5.5 5.5 0 1111 0c0 2-1 3.5-2 4.5h-7c-1-1-2-2.5-2-4.5z" {...p} />
          </>
        );
      case "cable":
        return (
          <>
            <path d="M5 3v18M19 3v18M5 4h14" {...p} />
            <circle cx="12" cy="6.5" r="1.6" {...p} />
            <path d="M12 8.1v7.4" {...p} />
            <path d="M9.5 15.5h5l-1 3h-3z" {...p} />
          </>
        );
      case "machine":
        return (
          <>
            <rect x="4" y="3" width="5" height="18" rx="1.5" {...p} />
            <path d="M6.5 6.5h0M6.5 10h0M6.5 13.5h0" {...p} strokeWidth={2.5} />
            <path d="M9 8h6.5a2 2 0 012 2v9M13 21h7" {...p} />
          </>
        );
      case "bands":
        return (
          <>
            <path d="M4 7c4 3 12 3 16 0M4 17c4-3 12-3 16 0" {...p} />
            <rect x="2" y="5" width="3" height="4" rx="1" {...p} />
            <rect x="19" y="5" width="3" height="4" rx="1" {...p} />
            <rect x="2" y="15" width="3" height="4" rx="1" {...p} />
            <rect x="19" y="15" width="3" height="4" rx="1" {...p} />
          </>
        );
      case "e-z curl bar":
        return (
          <>
            <path d="M2 12h4l1.5-2 2 4 2-4 2 4 2-4 1.5 2h4" {...p} />
            <path d="M4 8.5v7M20 8.5v7" {...p} />
          </>
        );
      case "exercise ball":
        return (
          <>
            <circle cx="12" cy="12" r="8.5" {...p} />
            <path d="M4 10c4 1.5 12 1.5 16 0M5.5 16.5c4-1 9-1 13 0" {...p} />
          </>
        );
      default:
        // Pull-up bar with rings
        return (
          <>
            <path d="M2 4h20M5 4v16M19 4v16" {...p} />
            <path d="M10 4v7M14 4v7" {...p} />
            <circle cx="10" cy="13.2" r="2.2" {...p} />
            <circle cx="14" cy="13.2" r="2.2" {...p} />
          </>
        );
    }
  })();
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {body}
    </svg>
  );
}
