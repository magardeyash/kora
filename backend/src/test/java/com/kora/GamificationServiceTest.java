package com.kora;

import com.kora.dto.LearningDtos.LeaderboardEntryDto;
import com.kora.exception.ApiException;
import com.kora.model.Achievement;
import com.kora.model.Role;
import com.kora.model.User;
import com.kora.repository.AchievementRepository;
import com.kora.repository.ProgressRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import com.kora.service.GamificationService;
import com.kora.service.GamificationService.AwardResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GamificationServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private AchievementRepository achievementRepository;
    @Mock
    private ProgressRepository progressRepository;

    private GamificationService service;

    @BeforeEach
    void setUp() {
        service = new GamificationService(userRepository, achievementRepository, progressRepository);
        lenient().when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(achievementRepository.save(any(Achievement.class))).thenAnswer(inv -> {
            Achievement a = inv.getArgument(0);
            a.setId(UUID.randomUUID());
            return a;
        });
    }

    @Test
    void levelFormulaMatchesSpec() {
        assertThat(GamificationService.calculateLevel(0)).isEqualTo(1);
        assertThat(GamificationService.calculateLevel(99)).isEqualTo(1);
        assertThat(GamificationService.calculateLevel(100)).isEqualTo(2);
        assertThat(GamificationService.calculateLevel(399)).isEqualTo(2);
        assertThat(GamificationService.calculateLevel(400)).isEqualTo(3);
        assertThat(GamificationService.calculateLevel(1600)).isEqualTo(5);

        assertThat(GamificationService.levelFloor(3)).isEqualTo(400);
        assertThat(GamificationService.pointsForNextLevel(3)).isEqualTo(900);
        assertThat(GamificationService.progressToNextLevel(650)).isEqualTo(50.0);
    }

    @Test
    void streakFirstActivitySetsStreakToOneWithNoBonus() {
        User user = makeUser(0, 0, 0, null);
        LocalDate today = LocalDate.of(2026, 12, 20);

        int bonus = service.applyStreakUpdate(user, today);

        assertThat(bonus).isZero();
        assertThat(user.getCurrentStreak()).isEqualTo(1);
        assertThat(user.getLongestStreak()).isEqualTo(1);
        assertThat(user.getLastActivityDate()).isEqualTo(today);
    }

    @Test
    void streakSameDayKeepsStreakWithNoBonus() {
        LocalDate today = LocalDate.of(2026, 12, 20);
        User user = makeUser(100, 4, 5, today);

        int bonus = service.applyStreakUpdate(user, today);

        assertThat(bonus).isZero();
        assertThat(user.getCurrentStreak()).isEqualTo(4);
        assertThat(user.getLongestStreak()).isEqualTo(5);
        assertThat(user.getLastActivityDate()).isEqualTo(today);
    }

    @Test
    void streakYesterdayIncrementsAndAwardsBonus() {
        LocalDate today = LocalDate.of(2026, 12, 20);
        User user = makeUser(100, 6, 6, today.minusDays(1));

        int bonus = service.applyStreakUpdate(user, today);

        assertThat(bonus).isEqualTo(GamificationService.STREAK_BONUS);
        assertThat(user.getCurrentStreak()).isEqualTo(7);
        assertThat(user.getLongestStreak()).isEqualTo(7);
        assertThat(user.getLastActivityDate()).isEqualTo(today);
    }

    @Test
    void streakGapResetsToOneAndPreservesLongest() {
        LocalDate today = LocalDate.of(2026, 12, 20);
        User user = makeUser(100, 5, 9, today.minusDays(3));

        int bonus = service.applyStreakUpdate(user, today);

        assertThat(bonus).isZero();
        assertThat(user.getCurrentStreak()).isEqualTo(1);
        assertThat(user.getLongestStreak()).isEqualTo(9);
        assertThat(user.getLastActivityDate()).isEqualTo(today);
    }

    @Test
    void awardPointsUnlocksFirstLessonAndWeekStreakOnce() {
        LocalDate today = LocalDate.of(2026, 12, 20);
        User user = makeUser(0, 6, 6, today.minusDays(1));
        when(achievementRepository.existsByUserIdAndType(eq(user.getId()), any())).thenReturn(false);

        AwardResult result = service.awardPoints(user, 50, true, today, 1, 0, false);

        // 50 lesson + 20 streak bonus + 100 first_lesson + 200 week_streak = 370
        assertThat(result.pointsAwarded()).isEqualTo(370);
        assertThat(result.totalPoints()).isEqualTo(370);
        assertThat(result.newLevel()).isEqualTo(GamificationService.calculateLevel(370));
        assertThat(result.newAchievements()).hasSize(2);
    }

    @Test
    void performActionRejectsArbitraryActions() {
        User user = makeUser(50, 1, 1, LocalDate.now());
        UserPrincipal principal = UserPrincipal.from(user);
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> service.performAction(principal, "add_points"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Invalid action");
    }

    @Test
    void leaderboardSanitizesUserFields() {
        User u = makeUser(500, 3, 5, LocalDate.now());
        u.setName("Top Learner");
        u.setEmail("secret@learner.kora.study");
        when(userRepository.findAllByOrderByTotalPointsDescCreatedAtAsc(any(Pageable.class)))
                .thenReturn(List.of(u));

        List<LeaderboardEntryDto> board = service.getLeaderboard(10);

        assertThat(board).hasSize(1);
        assertThat(board.get(0).rank()).isEqualTo(1);
        assertThat(board.get(0).name()).isEqualTo("Top Learner");
        assertThat(board.get(0).totalPoints()).isEqualTo(500);
    }

    private User makeUser(int points, int streak, int longest, LocalDate lastDate) {
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setName("Test User");
        u.setEmail("test@learner.kora.study");
        u.setRole(Role.STUDENT);
        u.setTotalPoints(points);
        u.setLevel(GamificationService.calculateLevel(points));
        u.setCurrentStreak(streak);
        u.setLongestStreak(longest);
        u.setLastActivityDate(lastDate);
        return u;
    }
}
