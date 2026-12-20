"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { Flame, Save, Sparkles, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { UserDto } from "@/lib/types";

export function ProfileEditor({ title, subtitle }: { title: string; subtitle: string }) {
  const { data: session, update } = useSession();
  const [name, setName] = React.useState("");
  const [profile, setProfile] = React.useState<UserDto | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!session?.accessToken) return;
    apiFetch<UserDto>("/api/user/profile", { accessToken: session.accessToken })
      .then((u) => {
        setProfile(u);
        setName(u.name);
      })
      .catch(() => {});
  }, [session?.accessToken]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.accessToken || !name.trim()) return;
    setSaving(true);
    try {
      const updated = await apiFetch<UserDto>("/api/user/profile", {
        method: "PUT",
        accessToken: session.accessToken,
        body: JSON.stringify({ name: name.trim() }),
      });
      setProfile(updated);
      await update({ name: updated.name });
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-2xl space-y-8">
        <div className="space-y-1">
          <h1 className="font-display text-4xl tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-4 space-y-1">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Total XP
              </p>
              <p className="font-mono text-2xl font-semibold tabular-nums">
                {profile?.totalPoints ?? 0}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 space-y-1">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Level</p>
              <p className="font-mono text-2xl font-semibold tabular-nums">{profile?.level ?? 1}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 space-y-1">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
                <Flame className="h-3.5 w-3.5 text-accent" />
                Streak
              </p>
              <p className="font-mono text-2xl font-semibold tabular-nums">
                {profile?.currentStreak ?? 0}d
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <UserIcon className="h-4 w-4 text-primary" />
              Account details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="name">Display name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={120}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Email</Label>
                <Input value={profile?.email ?? session?.user?.email ?? ""} disabled />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Role:</span>
                  <Badge variant="secondary" className="font-mono">
                    {profile?.role ?? session?.user?.role}
                  </Badge>
                </div>
                <Button type="submit" disabled={saving || !name.trim()}>
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
