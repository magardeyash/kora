package com.kora.dto;

import com.kora.dto.LearningDtos.AchievementDto;
import com.kora.dto.QuizDtos.QuizDetailDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class AiDtos {
    private AiDtos() {}

    public record ChatMessage(
            @NotBlank String role,
            @NotBlank @Size(max = 4000) String content) {}

    public record AiTutorRequest(
            @NotEmpty @Size(max = 50) List<@Valid ChatMessage> messages,
            String mode) {}

    public record AiTutorResponse(
            String message,
            String provider) {}

    public record GenerateQuizRequest(
            @NotBlank @Size(max = 200) String title,
            String description,
            @NotBlank @Size(max = 120) String topic,
            @NotBlank String difficulty,
            @Min(3) @Max(20) Integer questionCount,
            Boolean isPublic) {}

    public record GenerateQuizResponse(
            boolean success,
            UUID quizId,
            String provider,
            QuizDetailDto quiz) {}

    public record RevisionFeedback(
            int overallScore,
            List<String> correctConcepts,
            List<String> missingConcepts,
            List<String> incorrectConcepts,
            List<String> suggestions,
            String encouragement) {}

    public record RevisionAnalyzeRequest(
            @NotBlank @Size(max = 200) String topic,
            @NotBlank @Size(max = 8000) String explanation,
            UUID courseId) {}

    public record RevisionAnalyzeResponse(
            RevisionFeedback feedback,
            String provider) {}

    public record RevisionSaveRequest(
            @NotBlank @Size(max = 200) String topic,
            @NotBlank @Size(max = 8000) String explanation,
            @Min(0) @Max(100) int score,
            Map<String, Object> feedback,
            @Min(0) int duration,
            UUID courseId) {}

    public record RevisionSessionDto(
            UUID id,
            UUID courseId,
            String courseTitle,
            String topic,
            String explanation,
            int score,
            Map<String, Object> feedback,
            int duration,
            Instant createdAt) {}

    public record RevisionStreakDto(
            int currentStreak,
            int longestStreak,
            LocalDate lastRevisionDate) {}

    public record RevisionSaveResponse(
            RevisionSessionDto session,
            int pointsEarned,
            int totalPoints,
            int newLevel,
            RevisionStreakDto streak,
            List<AchievementDto> newAchievements) {}

    public record RevisionHistoryResponse(
            List<RevisionSessionDto> sessions,
            RevisionStreakDto streak,
            int totalSessions,
            double averageScore) {}
}
