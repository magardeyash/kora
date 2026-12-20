package com.kora.dto;

import com.kora.dto.CourseDtos.CourseDto;
import com.kora.model.Achievement;
import com.kora.model.Progress;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class LearningDtos {
    private LearningDtos() {}

    public record EnrollRequest(@NotNull UUID courseId) {}

    public record EnrollmentDto(
            UUID id,
            UUID userId,
            UUID courseId,
            String status,
            CourseDto course,
            int completedLessons,
            int totalLessons,
            int progressPercent,
            int timeSpentSeconds,
            Instant createdAt,
            Instant updatedAt) {}

    public record ProgressUpdateRequest(
            @NotNull UUID lessonId,
            @Min(0) @Max(100) Integer percent,
            @Min(0) @Max(7200) Integer timeSpent,
            String idempotencyKey) {}

    public record ProgressDto(
            UUID id,
            UUID userId,
            UUID lessonId,
            UUID courseId,
            int percent,
            Instant completedAt,
            int pointsEarned,
            int timeSpent,
            Instant createdAt,
            Instant updatedAt) {
        public static ProgressDto from(Progress p) {
            return new ProgressDto(
                    p.getId(),
                    p.getUser().getId(),
                    p.getLesson().getId(),
                    p.getLesson().getCourse().getId(),
                    p.getPercent(),
                    p.getCompletedAt(),
                    p.getPointsEarned(),
                    p.getTimeSpent(),
                    p.getCreatedAt(),
                    p.getUpdatedAt());
        }
    }

    public record ProgressResponse(
            ProgressDto progress,
            int pointsEarned,
            int totalPoints,
            int newLevel,
            List<AchievementDto> newAchievements,
            boolean courseCompleted) {}

    public record LearningTimeRequest(
            @NotNull UUID lessonId,
            UUID courseId,
            @NotNull @Min(0) @Max(7200) Integer duration) {}

    public record DailyLearningPoint(
            LocalDate date,
            String label,
            int seconds,
            double hours) {}

    public record LearningTimeStatsResponse(
            List<DailyLearningPoint> dailyData,
            double totalHours,
            double avgHoursPerDay,
            int totalSeconds) {}

    public record AchievementDto(
            UUID id,
            String type,
            String title,
            String description,
            int points,
            Instant createdAt) {
        public static AchievementDto from(Achievement a) {
            return new AchievementDto(
                    a.getId(),
                    a.getType(),
                    a.getTitle(),
                    a.getDescription(),
                    a.getPoints(),
                    a.getCreatedAt());
        }
    }

    public record AchievementDefinitionDto(
            String type,
            String title,
            String description,
            int points,
            boolean unlocked,
            Instant unlockedAt) {}

    public record GamificationActionRequest(@NotBlank String action) {}

    public record GamificationStatsResponse(
            int totalPoints,
            int level,
            int levelFloor,
            int pointsForNextLevel,
            double progressToNextLevel,
            int currentStreak,
            int longestStreak,
            LocalDate lastActivityDate,
            List<AchievementDto> unlockedAchievements,
            List<AchievementDefinitionDto> allAchievements,
            List<AchievementDto> newAchievements,
            int pointsAwarded) {}

    public record LeaderboardEntryDto(
            int rank,
            UUID userId,
            String name,
            String image,
            int totalPoints,
            int level,
            int currentStreak) {}

    public record CourseProgressItemDto(
            UUID courseId,
            String title,
            String category,
            String level,
            String instructorName,
            String enrollmentStatus,
            int totalLessons,
            int completedLessons,
            int progressPercent,
            int timeSpentSeconds,
            Instant lastUpdated) {}

    public record StudentDashboardStatsResponse(
            int activeCourses,
            int completedCourses,
            int averageProgress,
            int lessonsCompleted,
            double learningHours,
            int totalPoints,
            int level,
            double progressToNextLevel,
            int currentStreak,
            int longestStreak,
            List<CourseProgressItemDto> courseProgresses,
            List<DailyLearningPoint> dailyData) {}

    public record TeacherCourseAnalyticsDto(
            UUID courseId,
            String title,
            String status,
            String category,
            long enrollments,
            long lessons,
            double averageProgress,
            long completions,
            double revenue) {}

    public record TeacherDashboardStatsResponse(
            long totalCourses,
            long publishedCourses,
            long draftCourses,
            long totalLessons,
            long totalEnrollments,
            long completedEnrollments,
            long uniqueStudents,
            double averageProgress,
            double totalRevenue,
            List<TeacherCourseAnalyticsDto> courseAnalytics) {}
}
