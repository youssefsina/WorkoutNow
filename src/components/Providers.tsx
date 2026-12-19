"use client";

import { useEffect, useRef } from "react";
import { Toaster } from "react-hot-toast";
import { useAuth } from "@/store/auth";
import { useLog } from "@/store/log";

export default function Providers({ children }: { children: React.ReactNode }) {
  const user = useAuth((s) => s.user);
  const lastUser = useRef<string | null>(null);

  useEffect(() => {
    useAuth.getState().init();
  }, []);

  // When someone signs in, push sessions recorded on this device and pull their cloud log.
  useEffect(() => {
    const id = user?.id ?? null;
    if (id && id !== lastUser.current) useLog.getState().sync();
    if (!id && lastUser.current) useLog.getState().clearCloud();
    lastUser.current = id;
  }, [user]);

  return (
    <>
      {children}
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 2400,
          style: {
            background: "rgb(var(--ink))",
            color: "rgb(var(--on-ink))",
            borderRadius: "999px",
            fontSize: "13px",
            fontWeight: 500,
            padding: "8px 16px",
          },
        }}
      />
    </>
  );
}
