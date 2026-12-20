package com.kora.service;

import com.kora.dto.LearningDtos.ProgressDto;
import com.kora.dto.LearningDtos.ProgressResponse;
import com.kora.dto.LearningDtos.ProgressUpdateRequest;
import com.kora.exception.ApiException;
import com.kora.model.Enrollment;
import com.kora.model.Lesson;
import com.kora.model.Progress;
import com.kora.model.User;
import com.kora.repository.EnrollmentRepository;
import com.kora.repository.LessonRepository;
import com.kora.repository.ProgressRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import com.kora.service.GamificationService.AwardResult;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class ProgressService {
    private static final int MAX_IDEMPOTENCY_KEYS = 5000;

    private final Map<String, Boolean> processedIdempotencyKeys = Collections.synchronizedMap(
            new LinkedHashMap<>(256, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, Boolean> eldest) {
                    return size() > MAX_IDEMPOTENCY_KEYS;
                }
            });

    private final ProgressRepository progressRepository;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final GamificationService gamificationService;

    public ProgressService(
            ProgressRepository progressRepository,
            LessonRepository lessonRepository,
            EnrollmentRepository enrollmentRepository,
            UserRepository userRepository,
            GamificationService gamificationService) {
        this.progressRepository = progressRepository;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
        this.gamificationService = gamificationService;
    }

    @Transactional(readOnly = true)
    public List<ProgressDto> listProgress(UUID courseId, UserPrincipal principal) {
        List<Progress> list = courseId != null
                ? progressRepository.findByUserIdAndCourseId(principal.getId(), courseId)
                : progressRepository.findByUserIdWithLessonAndCourse(principal.getId());
        return list.stream().map(ProgressDto::from).toList();
    }

    @Transactional
    public ProgressResponse updateProgress(ProgressUpdateRequest req, String headerIdempotencyKey, UserPrincipal principal) {
        Lesson lesson = lessonRepository.findByIdWithCourseAndCreator(req.lessonId())
                .orElseThrow(() -> ApiException.notFound("Lesson not found"));

        UUID userId = principal.getId();
        UUID courseId = lesson.getCourse().getId();
        boolean isOwner = lesson.getCourse().getCreatedBy().getId().equals(userId);
        Optional<Enrollment> enrollmentOpt = enrollmentRepository.findByUserIdAndCourseId(userId, courseId);

        if (!isOwner && enrollmentOpt.isEmpty()) {
            throw ApiException.forbidden("Enroll in this course to track progress");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("User not found"));

        String rawKey = (headerIdempotencyKey != null && !headerIdempotencyKey.isBlank())
                ? headerIdempotencyKey.trim()
                : (req.idempotencyKey() != null && !req.idempotencyKey().isBlank() ? req.idempotencyKey().trim() : null);
        String scopedKey = rawKey != null ? userId + ":" + rawKey : null;

        Progress progress = progressRepository.findByUserIdAndLessonId(userId, lesson.getId())
                .orElseGet(() -> {
                    Progress p = new Progress();
                    p.setUser(user);
                    p.setLesson(lesson);
                    p.setPercent(0);
                    p.setPointsEarned(0);
                    p.setTimeSpent(0);
                    return p;
                });

        if (scopedKey != null && processedIdempotencyKeys.containsKey(scopedKey)) {
            if (progress.getId() == null) {
                progress = progressRepository.save(progress);
            }
            return new ProgressResponse(
                    ProgressDto.from(progress),
                    0,
                    user.getTotalPoints(),
                    user.getLevel(),
                    List.of(),
                    enrollmentOpt.map(e -> "completed".equals(e.getStatus())).orElse(false));
        }

        int inputPercent = req.percent() == null ? progress.getPercent() : Math.max(0, Math.min(100, req.percent()));
        int nextPercent = Math.max(progress.getPercent(), inputPercent);
        boolean newlyCompleted = progress.getCompletedAt() == null && nextPercent == 100;

        progress.setPercent(nextPercent);
        if (req.timeSpent() != null && req.timeSpent() > 0) {
            progress.setTimeSpent(progress.getTimeSpent() + Math.min(7200, req.timeSpent()));
        }

        AwardResult award = new AwardResult(0, user.getTotalPoints(), user.getLevel(), List.of());
        if (newlyCompleted) {
            progress.setCompletedAt(Instant.now());
            progress.setPointsEarned(GamificationService.LESSON_POINTS);
        }

        progress = progressRepository.save(progress);

        if (newlyCompleted) {
            award = gamificationService.awardLessonCompletion(user);
        }

        boolean courseCompleted = false;
        if (enrollmentOpt.isPresent()) {
            Enrollment enrollment = enrollmentOpt.get();
            long totalLessons = lessonRepository.countByCourseId(courseId);
            long completedLessons = progressRepository.countCompletedLessonsInCourse(userId, courseId);
            if (totalLessons > 0 && completedLessons >= totalLessons) {
                if (!"completed".equals(enrollment.getStatus())) {
                    enrollment.setStatus("completed");
                    enrollmentRepository.save(enrollment);
                }
                courseCompleted = true;
            }
        }

        if (scopedKey != null) {
            processedIdempotencyKeys.put(scopedKey, Boolean.TRUE);
        }

        return new ProgressResponse(
                ProgressDto.from(progress),
                award.pointsAwarded(),
                award.totalPoints(),
                award.newLevel(),
                award.newAchievements(),
                courseCompleted);
    }
}
