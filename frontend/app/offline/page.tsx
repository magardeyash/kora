"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, RefreshCw, WifiOff } from "lucide-react";
import { KoraWordmark } from "@/components/brand/kora-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function OfflinePage() {
  const [retrying, setRetrying] = React.useState(false);

  const handleRetry = () => {
    setRetrying(true);
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border bg-background/90">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 md:px-8">
          <Link href="/">
            <KoraWordmark />
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md text-center">
          <CardContent className="pt-8 pb-8 space-y-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-warning/15 text-warning">
              <WifiOff className="h-7 w-7" />
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-3xl tracking-tight">You are offline</h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                This page is not cached yet. Check your connection to reload, or open one of your
                downloaded courses to keep studying offline.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <Button onClick={handleRetry} disabled={retrying}>
                <RefreshCw className={retrying ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
                Retry connection
              </Button>
              <Button variant="outline" asChild>
                <Link href="/student/my-courses">
                  <BookOpen className="h-4 w-4" />
                  Cached courses
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
