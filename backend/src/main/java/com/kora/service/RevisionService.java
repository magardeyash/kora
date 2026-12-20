package com.kora.service;

import com.kora.ai.AiService;
import com.kora.ai.AiService.RevisionAnalysisResult;
import com.kora.dto.AiDtos.RevisionAnalyzeRequest;
import com.kora.dto.AiDtos.RevisionAnalyzeResponse;
import com.kora.dto.AiDtos.RevisionHistoryResponse;
import com.kora.dto.AiDtos.RevisionSaveRequest;
import com.kora.dto.AiDtos.RevisionSaveResponse;
import com.kora.dto.AiDtos.RevisionSessionDto;
import com.kora.dto.AiDtos.RevisionStreakDto;
import com.kora.exception.ApiException;
import com.kora.model.Course;
import com.kora.model.RevisionSession;
import com.kora.model.RevisionStreak;
import com.kora.model.User;
import com.kora.repository.CourseRepository;
import com.kora.repository.ProgressRepository;
import com.kora.repository.RevisionSessionRepository;
import com.kora.repository.RevisionStreakRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import com.kora.service.GamificationService.AwardResult;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class RevisionService {
    private final AiService aiService;
    private final RevisionSessionRepository sessionRepository;
    private final RevisionStreakRepository streakRepository;
    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final ProgressRepository progressRepository;
    private final GamificationService gamificationService;

    public RevisionService(
            AiService aiService,
            RevisionSessionRepository sessionRepository,
            RevisionStreakRepository streakRepository,
            UserRepository userRepository,
            CourseRepository courseRepository,
            ProgressRepository progressRepository,
            GamificationService gamificationService) {
        this.aiService = aiService;
        this.sessionRepository = sessionRepository;
        this.streakRepository = streakRepository;
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.progressRepository = progressRepository;
        this.gamificationService = gamificationService;
    }

    public RevisionAnalyzeResponse analyze(RevisionAnalyzeRequest req) {
        RevisionAnalysisResult result = aiService.analyzeRevision(req.topic().trim(), req.explanation().trim());
        return new RevisionAnalyzeResponse(result.feedback(), result.provider());
    }

    @Transactional
    public RevisionSaveResponse save(RevisionSaveRequest req, UserPrincipal principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));

        Course course = null;
        if (req.courseId() != null) {
            course = courseRepository.findById(req.courseId()).orElse(null);
        }

        RevisionSession session = new RevisionSession();
        session.setUser(user);
        session.setCourse(course);
        session.setTopic(req.topic().trim());
        session.setExplanation(req.explanation().trim());
        session.setScore(Math.max(0, Math.min(100, req.score())));
        session.setFeedback(req.feedback() == null ? new HashMap<>() : new HashMap<>(req.feedback()));
        session.setDuration(Math.max(0, req.duration()));
        session = sessionRepository.save(session);

        LocalDate todayUtc = LocalDate.now(ZoneOffset.UTC);
        RevisionStreak streak = updateRevisionStreak(user, todayUtc);

        int basePoints = GamificationService.calculateRevisionPoints(session.getScore());
        long completedLessons = progressRepository.countByUserIdAndPercent(user.getId(), 100);
        AwardResult award = gamificationService.awardPoints(
                user, basePoints, true, todayUtc, completedLessons, 0, false);

        return new RevisionSaveResponse(
                toDto(session),
                award.pointsAwarded(),
                award.totalPoints(),
                award.newLevel(),
                new RevisionStreakDto(streak.getCurrentStreak(), streak.getLongestStreak(), streak.getLastRevisionDate()),
                award.newAchievements());
    }

    @Transactional(readOnly = true)
    public RevisionHistoryResponse history(UserPrincipal principal) {
        List<RevisionSession> sessions = sessionRepository.findRecentByUserId(
                principal.getId(), PageRequest.of(0, 50));
        RevisionStreakDto streakDto = streakRepository.findByUserId(principal.getId())
                .map(s -> new RevisionStreakDto(s.getCurrentStreak(), s.getLongestStreak(), s.getLastRevisionDate()))
                .orElse(new RevisionStreakDto(0, 0, null));

        double avg = sessions.isEmpty()
                ? 0.0
                : Math.round((sessions.stream().mapToInt(RevisionSession::getScore).average().orElse(0.0)) * 10.0) / 10.0;

        return new RevisionHistoryResponse(
                sessions.stream().map(this::toDto).toList(),
                streakDto,
                sessions.size(),
                avg);
    }

    RevisionStreak updateRevisionStreak(User user, LocalDate todayUtc) {
        RevisionStreak streak = streakRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    RevisionStreak created = new RevisionStreak();
                    created.setUser(user);
                    return created;
                });

        LocalDate last = streak.getLastRevisionDate();
        if (last == null) {
            streak.setCurrentStreak(1);
            streak.setLastRevisionDate(todayUtc);
        } else if (last.equals(todayUtc)) {
            if (streak.getCurrentStreak() == 0) {
                streak.setCurrentStreak(1);
            }
        } else if (last.equals(todayUtc.minusDays(1))) {
            streak.setCurrentStreak(streak.getCurrentStreak() + 1);
            streak.setLastRevisionDate(todayUtc);
        } else {
            streak.setCurrentStreak(1);
            streak.setLastRevisionDate(todayUtc);
        }

        if (streak.getCurrentStreak() > streak.getLongestStreak()) {
            streak.setLongestStreak(streak.getCurrentStreak());
        }
        return streakRepository.save(streak);
    }

    private RevisionSessionDto toDto(RevisionSession s) {
        Map<String, Object> fb = s.getFeedback() == null ? Map.of() : s.getFeedback();
        return new RevisionSessionDto(
                s.getId(),
                s.getCourse() == null ? null : s.getCourse().getId(),
                s.getCourse() == null ? null : s.getCourse().getTitle(),
                s.getTopic(),
                s.getExplanation(),
                s.getScore(),
                fb,
                s.getDuration(),
                s.getCreatedAt());
    }
}
