"use client";

import { useEffect, useState } from "react";

/** Persisted stores read localStorage, so render them only after mount to avoid hydration mismatches. */
export function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}
