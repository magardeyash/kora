"use client";

import * as React from "react";
import { CheckCircle2, CloudDownload, Loader2, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useOfflineCourse } from "@/hooks/use-offline-course";

interface OfflineCourseButtonProps {
  courseId: string;
  size?: "sm" | "default" | "lg";
  className?: string;
}

export function OfflineCourseButton({
  courseId,
  size = "default",
  className,
}: OfflineCourseButtonProps) {
  const { isDownloaded, checking, downloading, removing, download, remove } =
    useOfflineCourse(courseId);

  if (checking) {
    return (
      <Button variant="outline" size={size} className={className} disabled>
        <Loader2 className="h-4 w-4 animate-spin" />
        Offline
      </Button>
    );
  }

  if (isDownloaded) {
    return (
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" size={size} className={className} disabled={removing}>
            {removing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-success" />
            )}
            Saved offline
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove offline copy?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes the downloaded lessons, linked quizzes, and cached media for this course
              from your device. Your online progress is unaffected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction onClick={() => void remove()}>
              <Trash2 className="h-4 w-4" />
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  return (
    <Button
      variant="outline"
      size={size}
      className={className}
      disabled={downloading}
      onClick={() => void download()}
    >
      {downloading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <CloudDownload className="h-4 w-4" />
      )}
      {downloading ? "Saving..." : "Save offline"}
    </Button>
  );
}
