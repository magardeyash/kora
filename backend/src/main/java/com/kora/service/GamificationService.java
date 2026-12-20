package com.kora.service;

import com.kora.dto.LearningDtos.AchievementDefinitionDto;
import com.kora.dto.LearningDtos.AchievementDto;
import com.kora.dto.LearningDtos.GamificationStatsResponse;
import com.kora.dto.LearningDtos.LeaderboardEntryDto;
import com.kora.exception.ApiException;
import com.kora.model.Achievement;
import com.kora.model.User;
import com.kora.repository.AchievementRepository;
import com.kora.repository.ProgressRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class GamificationService {
    public static final int LESSON_POINTS = 50;
    public static final int QUIZ_POINTS = 30;
    public static final int PERFECT_QUIZ_BONUS = 50;
    public static final int STREAK_BONUS = 20;

    public record AchievementMeta(String type, String title, String description, int points) {}

    public static final List<AchievementMeta> ACHIEVEMENT_CATALOG = List.of(
            new AchievementMeta("first_lesson", "First Steps", "Complete your first lesson on Kora.", 100),
            new AchievementMeta("week_streak", "Consistent Learner", "Maintain a 7-day learning streak.", 200),
            new AchievementMeta("quiz_master", "Quiz Master", "Complete 10 or more quiz attempts.", 300),
            new AchievementMeta("perfect_score", "Perfectionist", "Score 100% on a quiz attempt.", 150),
            new AchievementMeta("level_up_5", "Rising Scholar", "Reach Level 5 by earning XP.", 250)
    );

    public record AwardResult(int pointsAwarded, int totalPoints, int newLevel, List<AchievementDto> newAchievements) {}

    private final UserRepository userRepository;
    private final AchievementRepository achievementRepository;
    private final ProgressRepository progressRepository;

    public GamificationService(
            UserRepository userRepository,
            AchievementRepository achievementRepository,
            ProgressRepository progressRepository) {
        this.userRepository = userRepository;
        this.achievementRepository = achievementRepository;
        this.progressRepository = progressRepository;
    }

    public static int calculateLevel(int totalPoints) {
        int safe = Math.max(0, totalPoints);
        return (int) Math.floor(Math.sqrt(safe / 100.0)) + 1;
    }

    public static int levelFloor(int level) {
        int safe = Math.max(1, level);
        return (safe - 1) * (safe - 1) * 100;
    }

    public static int pointsForNextLevel(int level) {
        int safe = Math.max(1, level);
        return safe * safe * 100;
    }

    public static double progressToNextLevel(int totalPoints) {
        int safe = Math.max(0, totalPoints);
        int level = calculateLevel(safe);
        int floor = levelFloor(level);
        int next = pointsForNextLevel(level);
        if (next <= floor) return 100.0;
        double pct = ((double) (safe - floor) / (next - floor)) * 100.0;
        return Math.round(Math.max(0.0, Math.min(100.0, pct)) * 10.0) / 10.0;
    }

    public static int calculateRevisionPoints(int score) {
        int safe = Math.max(0, score);
        return Math.max(10, (safe / 10) * 5);
    }

    /**
     * Updates the user's streak using UTC LocalDate comparison.
     * Returns STREAK_BONUS (20) when extending a streak from yesterday, otherwise 0.
     */
    public int applyStreakUpdate(User user, LocalDate todayUtc) {
        LocalDate last = user.getLastActivityDate();
        int bonus = 0;

        if (last == null) {
            user.setCurrentStreak(1);
            user.setLastActivityDate(todayUtc);
        } else if (last.equals(todayUtc)) {
            if (user.getCurrentStreak() == 0) {
                user.setCurrentStreak(1);
            }
        } else if (last.equals(todayUtc.minusDays(1))) {
            user.setCurrentStreak(user.getCurrentStreak() + 1);
            user.setLastActivityDate(todayUtc);
            bonus = STREAK_BONUS;
        } else {
            user.setCurrentStreak(1);
            user.setLastActivityDate(todayUtc);
        }

        if (user.getCurrentStreak() > user.getLongestStreak()) {
            user.setLongestStreak(user.getCurrentStreak());
        }
        return bonus;
    }

    /**
     * Single transactional method for all point, level, streak, and achievement updates.
     */
    @Transactional
    public AwardResult awardPoints(
            User user,
            int basePoints,
            boolean updateStreak,
            LocalDate todayUtc,
            long completedLessonsCount,
            long quizAttemptsCount,
            boolean hasPerfectScore) {
        int totalAwarded = Math.max(0, basePoints);

        if (updateStreak) {
            totalAwarded += applyStreakUpdate(user, todayUtc);
        }

        user.setTotalPoints(user.getTotalPoints() + totalAwarded);
        user.setLevel(calculateLevel(user.getTotalPoints()));
        userRepository.save(user);

        List<AchievementDto> newlyUnlocked = new ArrayList<>();
        int achPoints = 0;

        achPoints += maybeUnlock(user, "first_lesson", completedLessonsCount >= 1, newlyUnlocked);
        achPoints += maybeUnlock(user, "week_streak", user.getCurrentStreak() >= 7, newlyUnlocked);
        achPoints += maybeUnlock(user, "quiz_master", quizAttemptsCount >= 10, newlyUnlocked);
        achPoints += maybeUnlock(user, "perfect_score", hasPerfectScore, newlyUnlocked);

        if (achPoints > 0) {
            user.setTotalPoints(user.getTotalPoints() + achPoints);
            user.setLevel(calculateLevel(user.getTotalPoints()));
            totalAwarded += achPoints;
        }

        int levelAchPoints = maybeUnlock(user, "level_up_5", user.getLevel() >= 5, newlyUnlocked);
        if (levelAchPoints > 0) {
            user.setTotalPoints(user.getTotalPoints() + levelAchPoints);
            user.setLevel(calculateLevel(user.getTotalPoints()));
            totalAwarded += levelAchPoints;
        }

        userRepository.save(user);

        return new AwardResult(totalAwarded, user.getTotalPoints(), user.getLevel(), newlyUnlocked);
    }

    @Transactional
    public AwardResult awardLessonCompletion(User user) {
        long completedLessons = progressRepository.countByUserIdAndPercent(user.getId(), 100);
        return awardPoints(user, LESSON_POINTS, true, LocalDate.now(ZoneOffset.UTC), completedLessons, 0, false);
    }

    @Transactional(readOnly = true)
    public GamificationStatsResponse getStats(UserPrincipal principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));
        return buildStatsResponse(user, List.of(), 0);
    }

    @Transactional
    public GamificationStatsResponse performAction(UserPrincipal principal, String action) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));

        String normalized = action == null ? "" : action.trim().toLowerCase();
        long completedLessons = progressRepository.countByUserIdAndPercent(user.getId(), 100);

        AwardResult result = switch (normalized) {
            case "update_streak" -> awardPoints(user, 0, true, LocalDate.now(ZoneOffset.UTC), completedLessons, 0, false);
            case "check_achievements" -> awardPoints(user, 0, false, LocalDate.now(ZoneOffset.UTC), completedLessons, 0, false);
            default -> throw ApiException.badRequest("Invalid action. Allowed: update_streak, check_achievements");
        };

        return buildStatsResponse(user, result.newAchievements(), result.pointsAwarded());
    }

    @Transactional(readOnly = true)
    public List<LeaderboardEntryDto> getLeaderboard(int limit) {
        int safeLimit = Math.max(1, Math.min(100, limit));
        List<User> topUsers = userRepository.findAllByOrderByTotalPointsDescCreatedAtAsc(PageRequest.of(0, safeLimit));
        List<LeaderboardEntryDto> entries = new ArrayList<>(topUsers.size());
        for (int i = 0; i < topUsers.size(); i++) {
            User u = topUsers.get(i);
            entries.add(new LeaderboardEntryDto(
                    i + 1,
                    u.getId(),
                    u.getName(),
                    u.getImage(),
                    u.getTotalPoints(),
                    u.getLevel(),
                    u.getCurrentStreak()));
        }
        return entries;
    }

    private int maybeUnlock(User user, String type, boolean condition, List<AchievementDto> newlyUnlocked) {
        if (!condition) return 0;
        if (achievementRepository.existsByUserIdAndType(user.getId(), type)) return 0;

        AchievementMeta meta = ACHIEVEMENT_CATALOG.stream()
                .filter(m -> m.type().equals(type))
                .findFirst()
                .orElse(null);
        if (meta == null) return 0;

        Achievement a = new Achievement();
        a.setUser(user);
        a.setType(meta.type());
        a.setTitle(meta.title());
        a.setDescription(meta.description());
        a.setPoints(meta.points());
        a.setCreatedAt(Instant.now());
        a = achievementRepository.save(a);
        newlyUnlocked.add(AchievementDto.from(a));
        return meta.points();
    }

    private GamificationStatsResponse buildStatsResponse(User user, List<AchievementDto> newAchievements, int pointsAwarded) {
        List<Achievement> unlocked = achievementRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        Map<String, Achievement> unlockedMap = unlocked.stream()
                .collect(Collectors.toMap(Achievement::getType, Function.identity(), (a, b) -> a));

        List<AchievementDto> unlockedDtos = unlocked.stream().map(AchievementDto::from).toList();
        List<AchievementDefinitionDto> allDtos = ACHIEVEMENT_CATALOG.stream()
                .map(meta -> {
                    Achievement existing = unlockedMap.get(meta.type());
                    return new AchievementDefinitionDto(
                            meta.type(),
                            meta.title(),
                            meta.description(),
                            meta.points(),
                            existing != null,
                            existing != null ? existing.getCreatedAt() : null);
                })
                .toList();

        int level = calculateLevel(user.getTotalPoints());
        return new GamificationStatsResponse(
                user.getTotalPoints(),
                level,
                levelFloor(level),
                pointsForNextLevel(level),
                progressToNextLevel(user.getTotalPoints()),
                user.getCurrentStreak(),
                user.getLongestStreak(),
                user.getLastActivityDate(),
                unlockedDtos,
                allDtos,
                newAchievements,
                pointsAwarded);
    }
}
