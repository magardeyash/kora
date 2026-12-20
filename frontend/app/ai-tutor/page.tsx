"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { Bot, Check, Copy, Loader2, Send, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { AiChatMessage, AiTutorMode, AiTutorResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "kora_ai_chats";

const MODES: Array<{ id: AiTutorMode; label: string; hint: string }> = [
  { id: "general", label: "General", hint: "Clear study guidance" },
  { id: "concept", label: "Concept", hint: "Step-by-step mental model" },
  { id: "practice", label: "Practice", hint: "Escalating exercises" },
  { id: "debate", label: "Debate", hint: "Pros, cons, and trade-offs" },
];

const QUICK_PROMPTS = [
  "Explain how database indexes speed up SQL queries",
  "When should I use constructor injection in Spring Boot?",
  "Compare React useEffect with derived state",
];

function formatProviderLabel(provider?: string): string {
  if (!provider) return "AI";
  if (provider === "local") return "Local engine";
  return provider.charAt(0).toUpperCase() + provider.slice(1);
}

export default function AiTutorPage() {
  const { data: session } = useSession();
  const [mode, setMode] = React.useState<AiTutorMode>("general");
  const [messages, setMessages] = React.useState<AiChatMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [copiedIdx, setCopiedIdx] = React.useState<number | null>(null);
  const endRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AiChatMessage[];
        if (Array.isArray(parsed)) {
          queueMicrotask(() => setMessages(parsed.slice(-40)));
        }
      }
    } catch {
      // Ignore corrupt local history
    }
  }, []);

  React.useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // Ignore quota errors
    }
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    const userMsg: AiChatMessage = {
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const payload = {
        mode,
        messages: nextHistory.slice(-10).map((m) => ({ role: m.role, content: m.content })),
      };
      const res = await apiFetch<AiTutorResponse>("/api/ai-tutor", {
        method: "POST",
        accessToken: session?.accessToken,
        body: JSON.stringify(payload),
      });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.message,
          provider: res.provider,
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not reach the AI tutor.");
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (content: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    } catch {
      toast.error("Could not copy message.");
    }
  };

  const clearChat = () => {
    setMessages([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-4xl tracking-tight">AI Tutor</h1>
            <p className="text-sm text-muted-foreground">
              Ask focused questions in four study modes. Falls back cleanly to Kora&apos;s local engine when no API key is configured.
            </p>
          </div>
          {messages.length > 0 && (
            <Button variant="outline" size="sm" onClick={clearChat}>
              <Trash2 className="h-4 w-4" />
              Clear chat
            </Button>
          )}
        </div>

        {/* Mode selector */}
        <div className="flex flex-wrap gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={cn(
                "rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer",
                mode === m.id
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-foreground hover:border-primary/40"
              )}
            >
              <p className="text-xs font-semibold">{m.label}</p>
              <p className="text-[11px] text-muted-foreground">{m.hint}</p>
            </button>
          ))}
        </div>

        {/* Conversation */}
        <Card>
          <CardContent className="p-4 md:p-6 space-y-4 min-h-[340px] max-h-[55vh] overflow-y-auto">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Bot className="h-6 w-6" />
                </div>
                <div className="space-y-1 max-w-md">
                  <h2 className="font-semibold">What are you studying today?</h2>
                  <p className="text-sm text-muted-foreground">
                    Try one of these prompts or type your own question below.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <Button
                      key={prompt}
                      variant="outline"
                      size="sm"
                      onClick={() => void sendMessage(prompt)}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                      {prompt}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={`${msg.createdAt}-${idx}`}
                  className={cn(
                    "flex flex-col gap-1.5",
                    msg.role === "user" ? "items-end" : "items-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-lg border px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap",
                      msg.role === "user"
                        ? "border-primary/20 bg-primary text-primary-foreground"
                        : "border-border bg-muted/40 text-foreground"
                    )}
                  >
                    {msg.content}
                  </div>
                  <div className="flex items-center gap-2 px-1">
                    {msg.role === "assistant" && (
                      <>
                        <Badge variant={msg.provider === "local" ? "secondary" : "outline"} className="text-[10px]">
                          {formatProviderLabel(msg.provider)}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => void handleCopy(msg.content, idx)}
                          className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          {copiedIdx === idx ? (
                            <>
                              <Check className="h-3 w-3 text-success" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Thinking...
              </div>
            )}
            <div ref={endRef} />
          </CardContent>
        </Card>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
        >
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask in ${mode} mode...`}
            rows={2}
            className="flex-1 resize-none"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void sendMessage();
              }
            }}
          />
          <Button type="submit" disabled={sending || !input.trim()} className="sm:h-[60px] sm:px-5">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send
          </Button>
        </form>
      </div>
    </AppShell>
  );
}
