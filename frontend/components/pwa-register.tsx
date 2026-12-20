"use client";

import * as React from "react";
import { useOffline } from "@/hooks/use-offline";

export function PwaRegister() {
  // Ensures initial syncPendingData() runs on app start and listens for TRIGGER_SYNC / online events
  useOffline();

  React.useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      // Only register the service worker in production builds to avoid interfering with HMR/dev
      return;
    }

    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => {
          // Ignore registration failures in restricted browser modes
        });
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
      return () => window.removeEventListener("load", register);
    }
  }, []);

  return null;
}
