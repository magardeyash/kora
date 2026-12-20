"use client";

import * as React from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF9F6] text-[#1f2430] flex items-center justify-center p-6 font-sans antialiased">
        <div className="w-full max-w-md rounded-xl border border-[#e0e3eb] bg-white p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold tracking-tight">Unexpected application error</h1>
          <p className="text-sm text-[#61697a]">
            {error.message || "Please reload the page to recover."}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center rounded-md bg-[#2554D8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1f47b8] cursor-pointer"
          >
            Reload app
          </button>
        </div>
      </body>
    </html>
  );
}
