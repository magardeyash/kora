"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api-client";
import type { GenerateQuizResponse, QuizDetailDto } from "@/lib/types";

interface DraftQuestion {
  question: string;
  options: [string, string, string, string];
  correctAnswer: number;
  explanation: string;
  points: number;
}

function emptyQuestion(points = 10): DraftQuestion {
  return {
    question: "",
    options: ["", "", "", ""],
    correctAnswer: 0,
    explanation: "",
    points,
  };
}

export default function CreateQuizPage() {
  const router = useRouter();
  const { data: session } = useSession();

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [topic, setTopic] = React.useState("");
  const [difficulty, setDifficulty] = React.useState<"easy" | "medium" | "hard">("medium");
  const [isPublic, setIsPublic] = React.useState(true);
  const [questions, setQuestions] = React.useState<DraftQuestion[]>([emptyQuestion(10)]);
  const [submitting, setSubmitting] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);
  const [genCount, setGenCount] = React.useState(5);

  const handleAiGenerate = async () => {
    if (!title.trim() || !topic.trim()) {
      toast.error("Enter a title and topic first to generate with AI.");
      return;
    }
    setGenerating(true);
    try {
      const res = await apiFetch<GenerateQuizResponse>("/api/quiz/generate", {
        method: "POST",
        accessToken: session?.accessToken,
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          topic: topic.trim(),
          difficulty,
          questionCount: Math.max(3, Math.min(20, Number(genCount) || 5)),
          isPublic,
        }),
      });
      toast.success(
        `Quiz generated (${res.provider === "local" ? "local engine" : res.provider})!`
      );
      router.push(`/quiz/${res.quizId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not generate quiz.");
    } finally {
      setGenerating(false);
    }
  };

  const updateQuestion = (index: number, patch: Partial<DraftQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const nextOpts = [...q.options] as [string, string, string, string];
        nextOpts[oIndex] = value;
        return { ...q, options: nextOpts };
      })
    );
  };

  const addQuestion = () => {
    const defaultPts = difficulty === "easy" ? 5 : difficulty === "hard" ? 15 : 10;
    setQuestions((prev) => [...prev, emptyQuestion(defaultPts)]);
  };

  const removeQuestion = (index: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !topic.trim()) {
      toast.error("Title and topic are required");
      return;
    }

    const formatted = questions.map((q, idx) => {
      const nonEmptyOpts = q.options.map((o) => o.trim()).filter(Boolean);
      return {
        idx,
        question: q.question.trim(),
        options: nonEmptyOpts,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation.trim(),
        points: Math.max(1, Number(q.points) || 10),
      };
    });

    for (const q of formatted) {
      if (!q.question) {
        toast.error(`Question ${q.idx + 1} needs a prompt`);
        return;
      }
      if (q.options.length < 2) {
        toast.error(`Question ${q.idx + 1} needs at least 2 options`);
        return;
      }
      if (q.correctAnswer < 0 || q.correctAnswer >= q.options.length) {
        toast.error(`Question ${q.idx + 1} has an invalid correct answer index`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const created = await apiFetch<QuizDetailDto>("/api/quiz", {
        method: "POST",
        accessToken: session?.accessToken,
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          topic: topic.trim(),
          difficulty,
          isPublic,
          questions: formatted.map(({ question, options, correctAnswer, explanation, points }) => ({
            question,
            options,
            correctAnswer,
            explanation,
            points,
          })),
        }),
      });
      toast.success("Quiz created");
      router.push(`/quiz/${created.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create quiz");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" asChild>
            <Link href="/quiz" aria-label="Back to quizzes">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Create Quiz</h1>
            <p className="text-sm text-muted-foreground">
              Build a multiple-choice quiz with explanations and server-side grading.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quiz Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="quiz-title">Title</Label>
                <Input
                  id="quiz-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., HTTP Caching Essentials"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="quiz-description">Description</Label>
                <Textarea
                  id="quiz-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short summary of what learners will practice"
                  rows={2}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="quiz-topic">Topic</Label>
                  <Input
                    id="quiz-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., Web Performance"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quiz-difficulty">Difficulty</Label>
                  <select
                    id="quiz-difficulty"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as "easy" | "medium" | "hard")}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="h-4 w-4 rounded border-input"
                />
                Make this quiz visible to all learners
              </label>
            </CardContent>
          </Card>

          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Generate questions with AI
                </p>
                <p className="text-xs text-muted-foreground">
                  Uses the title, topic, and difficulty above to create and save a full quiz automatically.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Input
                  type="number"
                  min={3}
                  max={20}
                  value={genCount}
                  onChange={(e) => setGenCount(Number(e.target.value))}
                  className="w-16 h-9 font-mono text-center"
                  aria-label="Number of questions to generate"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={generating}
                  onClick={() => void handleAiGenerate()}
                >
                  {generating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {generating ? "Generating..." : "Generate & save"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Questions ({questions.length})</h2>
              <Button type="button" variant="outline" size="sm" onClick={addQuestion}>
                <Plus className="h-4 w-4" />
                Add Question
              </Button>
            </div>

            {questions.map((q, qIdx) => (
              <Card key={qIdx}>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="text-base">Question {qIdx + 1}</CardTitle>
                  {questions.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeQuestion(qIdx)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor={`q-prompt-${qIdx}`}>Prompt</Label>
                    <Textarea
                      id={`q-prompt-${qIdx}`}
                      value={q.question}
                      onChange={(e) => updateQuestion(qIdx, { question: e.target.value })}
                      placeholder="Write the question prompt"
                      rows={2}
                      required
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => (
                      <div key={oIdx} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <Label htmlFor={`q-${qIdx}-opt-${oIdx}`}>Option {oIdx + 1}</Label>
                          <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                            <input
                              type="radio"
                              name={`correct-${qIdx}`}
                              checked={q.correctAnswer === oIdx}
                              onChange={() => updateQuestion(qIdx, { correctAnswer: oIdx })}
                            />
                            Correct
                          </label>
                        </div>
                        <Input
                          id={`q-${qIdx}-opt-${oIdx}`}
                          value={opt}
                          onChange={(e) => updateOption(qIdx, oIdx, e.target.value)}
                          placeholder={`Choice ${oIdx + 1}`}
                          required={oIdx < 2}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-4">
                    <div className="sm:col-span-3 space-y-2">
                      <Label htmlFor={`q-exp-${qIdx}`}>Explanation (optional)</Label>
                      <Input
                        id={`q-exp-${qIdx}`}
                        value={q.explanation}
                        onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
                        placeholder="Why is this answer correct?"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`q-pts-${qIdx}`}>Points</Label>
                      <Input
                        id={`q-pts-${qIdx}`}
                        type="number"
                        min={1}
                        max={100}
                        value={q.points}
                        onChange={(e) => updateQuestion(qIdx, { points: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3">
            <Button type="button" variant="outline" asChild>
              <Link href="/quiz">Cancel</Link>
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Publish Quiz"}
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
