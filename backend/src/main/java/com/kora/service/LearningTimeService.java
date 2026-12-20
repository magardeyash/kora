package com.kora.service;

import com.kora.dto.LearningDtos.DailyLearningPoint;
import com.kora.dto.LearningDtos.LearningTimeStatsResponse;
import com.kora.exception.ApiException;
import com.kora.model.Course;
import com.kora.model.LearningSession;
import com.kora.model.Lesson;
import com.kora.model.Progress;
import com.kora.model.User;
import com.kora.repository.EnrollmentRepository;
import com.kora.repository.LearningSessionRepository;
import com.kora.repository.LessonRepository;
import com.kora.repository.ProgressRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class LearningTimeService {
    private static final int MAX_DURATION_PER_BEAT = 7200;

    private final LearningSessionRepository learningSessionRepository;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final ProgressRepository progressRepository;
    private final UserRepository userRepository;

    public LearningTimeService(
            LearningSessionRepository learningSessionRepository,
            LessonRepository lessonRepository,
            EnrollmentRepository enrollmentRepository,
            ProgressRepository progressRepository,
            UserRepository userRepository) {
        this.learningSessionRepository = learningSessionRepository;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.progressRepository = progressRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void record(UUID lessonId, UUID courseId, int rawDuration, UserPrincipal principal) {
        if (lessonId == null) {
            throw ApiException.badRequest("lessonId is required");
        }
        int duration = Math.max(0, Math.min(MAX_DURATION_PER_BEAT, rawDuration));
        if (duration == 0) {
            return;
        }

        Lesson lesson = lessonRepository.findByIdWithCourseAndCreator(lessonId)
                .orElseThrow(() -> ApiException.notFound("Lesson not found"));
        Course course = lesson.getCourse();
        if (courseId != null && !course.getId().equals(courseId)) {
            throw ApiException.badRequest("lessonId does not belong to courseId");
        }

        UUID userId = principal.getId();
        boolean isOwner = course.getCreatedBy().getId().equals(userId);
        boolean isEnrolled = enrollmentRepository.existsByUserIdAndCourseId(userId, course.getId());
        if (!isOwner && !isEnrolled) {
            throw ApiException.forbidden("Enroll in this course to record learning time");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("User not found"));

        Instant endTime = Instant.now();
        Instant startTime = endTime.minusSeconds(duration);
        LocalDate sessionDate = endTime.atZone(ZoneOffset.UTC).toLocalDate();

        LearningSession session = new LearningSession();
        session.setUser(user);
        session.setLesson(lesson);
        session.setCourse(course);
        session.setStartTime(startTime);
        session.setEndTime(endTime);
        session.setDuration(duration);
        session.setSessionDate(sessionDate);
        learningSessionRepository.save(session);

        Progress progress = progressRepository.findByUserIdAndLessonId(userId, lessonId)
                .orElseGet(() -> {
                    Progress p = new Progress();
                    p.setUser(user);
                    p.setLesson(lesson);
                    p.setPercent(0);
                    p.setPointsEarned(0);
                    p.setTimeSpent(0);
                    return p;
                });
        progress.setTimeSpent(progress.getTimeSpent() + duration);
        progressRepository.save(progress);
    }

    @Transactional(readOnly = true)
    public LearningTimeStatsResponse getStats(UserPrincipal principal, int days) {
        int safeDays = Math.max(1, Math.min(90, days));
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate start = today.minusDays(safeDays - 1L);

        List<LearningSession> sessions = learningSessionRepository
                .findByUserIdAndSessionDateBetweenOrderBySessionDateAsc(principal.getId(), start, today);

        Map<LocalDate, Integer> byDate = new HashMap<>();
        for (LearningSession s : sessions) {
            byDate.merge(s.getSessionDate(), s.getDuration(), Integer::sum);
        }

        List<DailyLearningPoint> dailyData = new ArrayList<>(safeDays);
        int totalSeconds = 0;
        for (int i = 0; i < safeDays; i++) {
            LocalDate d = start.plusDays(i);
            int secs = byDate.getOrDefault(d, 0);
            totalSeconds += secs;
            String label = d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            double hours = round2(secs / 3600.0);
            dailyData.add(new DailyLearningPoint(d, label, secs, hours));
        }

        double totalHours = round2(totalSeconds / 3600.0);
        double avgHoursPerDay = round2(totalHours / safeDays);
        return new LearningTimeStatsResponse(dailyData, totalHours, avgHoursPerDay, totalSeconds);
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
