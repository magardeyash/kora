package com.kora.dto;

import com.kora.dto.LearningDtos.AchievementDto;
import com.kora.model.Quiz;
import com.kora.model.QuizAttempt;
import com.kora.model.QuizQuestion;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class QuizDtos {
    private QuizDtos() {}

    public record AuthorSummary(UUID id, String name, String image) {}

    public record QuizSummaryDto(
            UUID id,
            String title,
            String description,
            String topic,
            String difficulty,
            boolean isPublic,
            int questionCount,
            int totalPoints,
            AuthorSummary createdBy,
            Instant createdAt,
            Instant updatedAt) {
        public static QuizSummaryDto from(Quiz q, int questionCount, int totalPoints) {
            return new QuizSummaryDto(
                    q.getId(),
                    q.getTitle(),
                    q.getDescription(),
                    q.getTopic(),
                    q.getDifficulty(),
                    q.isPublic(),
                    questionCount,
                    totalPoints,
                    new AuthorSummary(q.getCreatedBy().getId(), q.getCreatedBy().getName(), q.getCreatedBy().getImage()),
                    q.getCreatedAt(),
                    q.getUpdatedAt());
        }
    }

    public record QuizQuestionDto(
            UUID id,
            String question,
            List<String> options,
            Integer correctAnswer,
            String explanation,
            int points,
            int sortOrder) {
        public static QuizQuestionDto from(QuizQuestion qq, boolean revealAnswers) {
            return new QuizQuestionDto(
                    qq.getId(),
                    qq.getQuestion(),
                    qq.getOptions(),
                    revealAnswers ? qq.getCorrectAnswer() : null,
                    revealAnswers ? qq.getExplanation() : null,
                    qq.getPoints(),
                    qq.getSortOrder());
        }
    }

    public record QuizDetailDto(
            UUID id,
            String title,
            String description,
            String topic,
            String difficulty,
            boolean isPublic,
            boolean answersRevealed,
            boolean isOwner,
            boolean hasAttempted,
            int totalPoints,
            AuthorSummary createdBy,
            List<QuizQuestionDto> questions,
            Instant createdAt,
            Instant updatedAt) {}

    public record CreateQuizQuestionRequest(
            @NotBlank String question,
            @NotEmpty @Size(min = 2, max = 8) List<@NotBlank String> options,
            @NotNull @Min(0) Integer correctAnswer,
            String explanation,
            @Min(1) Integer points) {}

    public record CreateQuizRequest(
            @NotBlank @Size(max = 200) String title,
            String description,
            @NotBlank @Size(max = 120) String topic,
            @NotBlank String difficulty,
            Boolean isPublic,
            @NotEmpty @Size(min = 1, max = 50) List<@Valid CreateQuizQuestionRequest> questions) {}

    public record SubmitQuizAttemptRequest(
            @NotNull Map<String, Integer> answers,
            @Min(0) Integer timeSpent) {}

    public record QuizAttemptDto(
            UUID id,
            UUID quizId,
            String quizTitle,
            String quizTopic,
            String difficulty,
            UUID userId,
            int score,
            int totalPoints,
            double percentage,
            boolean isPerfect,
            Map<String, Integer> answers,
            int timeSpent,
            boolean completed,
            Instant createdAt) {
        public static QuizAttemptDto from(QuizAttempt a) {
            double pct = a.getTotalPoints() == 0
                    ? 0.0
                    : Math.round((a.getScore() * 1000.0) / a.getTotalPoints()) / 10.0;
            boolean perfect = a.getTotalPoints() > 0 && a.getScore() == a.getTotalPoints();
            return new QuizAttemptDto(
                    a.getId(),
                    a.getQuiz().getId(),
                    a.getQuiz().getTitle(),
                    a.getQuiz().getTopic(),
                    a.getQuiz().getDifficulty(),
                    a.getUser().getId(),
                    a.getScore(),
                    a.getTotalPoints(),
                    pct,
                    perfect,
                    a.getAnswers(),
                    a.getTimeSpent(),
                    a.isCompleted(),
                    a.getCreatedAt());
        }
    }

    public record SubmitQuizAttemptResponse(
            QuizAttemptDto attempt,
            int pointsEarned,
            int totalPoints,
            int newLevel,
            List<AchievementDto> newAchievements,
            List<QuizQuestionDto> questions) {}

    public record QuizLeaderboardEntryDto(
            int rank,
            UUID userId,
            String name,
            String image,
            int bestScore,
            int totalPoints,
            double percentage,
            int timeSpent,
            Instant achievedAt) {}
}
