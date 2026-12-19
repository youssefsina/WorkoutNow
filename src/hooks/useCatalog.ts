"use client";

import { useEffect, useMemo, useState } from "react";

type Row = string[]; // [equipment, ...primary muscles]
let cache: Row[] | null = null;
let inflight: Promise<Row[]> | null = null;

function load(): Promise<Row[]> {
  if (cache) return Promise.resolve(cache);
  inflight ??= fetch("/api/v1/catalog")
    .then((r) => r.json())
    .then((j) => (cache = j.data as Row[]))
    .catch(() => (inflight = null, []));
  return inflight;
}

/** Exercise counts per equipment, and per muscle for the selected equipment. */
export function useCatalog(selectedEquipment: string[]) {
  const [rows, setRows] = useState<Row[] | null>(cache);
  useEffect(() => {
    if (!rows) load().then(setRows);
  }, [rows]);

  return useMemo(() => {
    const byEquipment: Record<string, number> = {};
    const byMuscle: Record<string, number> = {};
    const eq = new Set(selectedEquipment);
    for (const [e, ...muscles] of rows ?? []) {
      byEquipment[e] = (byEquipment[e] ?? 0) + 1;
      if (eq.has(e)) for (const m of muscles) byMuscle[m] = (byMuscle[m] ?? 0) + 1;
    }
    return { ready: rows !== null, byEquipment, byMuscle };
  }, [rows, selectedEquipment]);
}
