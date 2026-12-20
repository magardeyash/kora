package com.kora.service;

import com.kora.dto.LearningDtos.CourseProgressItemDto;
import com.kora.dto.LearningDtos.LearningTimeStatsResponse;
import com.kora.dto.LearningDtos.StudentDashboardStatsResponse;
import com.kora.dto.LearningDtos.TeacherCourseAnalyticsDto;
import com.kora.dto.LearningDtos.TeacherDashboardStatsResponse;
import com.kora.exception.ApiException;
import com.kora.model.Course;
import com.kora.model.Enrollment;
import com.kora.model.Lesson;
import com.kora.model.Progress;
import com.kora.model.Role;
import com.kora.model.User;
import com.kora.repository.CourseRepository;
import com.kora.repository.EnrollmentRepository;
import com.kora.repository.LearningSessionRepository;
import com.kora.repository.LessonRepository;
import com.kora.repository.ProgressRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class DashboardService {
    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final ProgressRepository progressRepository;
    private final LearningSessionRepository learningSessionRepository;
    private final LearningTimeService learningTimeService;

    public DashboardService(
            UserRepository userRepository,
            CourseRepository courseRepository,
            LessonRepository lessonRepository,
            EnrollmentRepository enrollmentRepository,
            ProgressRepository progressRepository,
            LearningSessionRepository learningSessionRepository,
            LearningTimeService learningTimeService) {
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.progressRepository = progressRepository;
        this.learningSessionRepository = learningSessionRepository;
        this.learningTimeService = learningTimeService;
    }

    @Transactional(readOnly = true)
    public StudentDashboardStatsResponse getStudentStats(UserPrincipal principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));

        List<Enrollment> enrollments = enrollmentRepository.findByUserIdWithCourseAndCreator(user.getId());
        Map<UUID, List<Progress>> progressByCourse = progressRepository.findByUserIdWithLessonAndCourse(user.getId())
                .stream()
                .collect(Collectors.groupingBy(p -> p.getLesson().getCourse().getId()));

        int activeCourses = 0;
        int completedCourses = 0;
        int totalProgressSum = 0;
        int totalLessonsCompleted = 0;

        List<CourseProgressItemDto> items = new ArrayList<>(enrollments.size());
        for (Enrollment e : enrollments) {
            Course c = e.getCourse();
            int totalLessons = (int) lessonRepository.countByCourseId(c.getId());
            List<Progress> cp = progressByCourse.getOrDefault(c.getId(), List.of());
            int completedLessons = (int) cp.stream().filter(p -> p.getPercent() == 100).count();
            int timeSpent = cp.stream().mapToInt(Progress::getTimeSpent).sum();
            int pct = totalLessons == 0
                    ? 0
                    : Math.min(100, Math.round((float) cp.stream().mapToInt(Progress::getPercent).sum() / totalLessons));
            Instant lastUpdated = cp.stream()
                    .map(Progress::getUpdatedAt)
                    .max(Comparator.naturalOrder())
                    .orElse(e.getUpdatedAt());

            totalLessonsCompleted += completedLessons;
            totalProgressSum += pct;
            if ("completed".equals(e.getStatus()) || (totalLessons > 0 && completedLessons >= totalLessons)) {
                completedCourses++;
            } else {
                activeCourses++;
            }

            items.add(new CourseProgressItemDto(
                    c.getId(),
                    c.getTitle(),
                    c.getCategory(),
                    c.getLevel(),
                    c.getCreatedBy().getName(),
                    e.getStatus(),
                    totalLessons,
                    completedLessons,
                    pct,
                    timeSpent,
                    lastUpdated));
        }

        int avgProgress = enrollments.isEmpty() ? 0 : Math.round((float) totalProgressSum / enrollments.size());
        long totalSessionSecs = learningSessionRepository.sumDurationByUserId(user.getId());
        double learningHours = Math.round((totalSessionSecs / 3600.0) * 100.0) / 100.0;
        LearningTimeStatsResponse timeStats = learningTimeService.getStats(principal, 7);

        int level = GamificationService.calculateLevel(user.getTotalPoints());
        return new StudentDashboardStatsResponse(
                activeCourses,
                completedCourses,
                avgProgress,
                totalLessonsCompleted,
                learningHours,
                user.getTotalPoints(),
                level,
                GamificationService.progressToNextLevel(user.getTotalPoints()),
                user.getCurrentStreak(),
                user.getLongestStreak(),
                items,
                timeStats.dailyData());
    }

    @Transactional(readOnly = true)
    public TeacherDashboardStatsResponse getTeacherAnalytics(UserPrincipal principal) {
        if (principal.getRole() != Role.TEACHER) {
            throw ApiException.forbidden("Only teachers can access instructor analytics");
        }

        List<Course> courses = courseRepository.findByCreatedByIdWithCreator(principal.getId());
        if (courses.isEmpty()) {
            return new TeacherDashboardStatsResponse(0, 0, 0, 0, 0, 0, 0, 0.0, 0.0, List.of());
        }

        List<UUID> courseIds = courses.stream().map(Course::getId).toList();
        Map<UUID, List<Lesson>> lessonsByCourse = lessonRepository.findByCourseIdIn(courseIds).stream()
                .collect(Collectors.groupingBy(l -> l.getCourse().getId()));
        Map<UUID, List<Enrollment>> enrollmentsByCourse = enrollmentRepository.findByCourseIdInWithUserAndCourse(courseIds).stream()
                .collect(Collectors.groupingBy(e -> e.getCourse().getId()));
        Map<UUID, List<Progress>> progressByCourse = progressRepository.findByCourseIdIn(courseIds).stream()
                .collect(Collectors.groupingBy(p -> p.getLesson().getCourse().getId()));

        long published = courses.stream().filter(c -> "published".equals(c.getStatus())).count();
        long draft = courses.stream().filter(c -> "draft".equals(c.getStatus())).count();
        long totalLessons = 0;
        long totalEnrollments = 0;
        long completedEnrollments = 0;
        double totalRevenue = 0.0;
        double progressSumAcrossEnrollments = 0.0;
        Set<UUID> uniqueStudentIds = new HashSet<>();

        List<TeacherCourseAnalyticsDto> analytics = new ArrayList<>(courses.size());
        for (Course c : courses) {
            List<Lesson> lessons = lessonsByCourse.getOrDefault(c.getId(), List.of());
            List<Enrollment> enrollments = enrollmentsByCourse.getOrDefault(c.getId(), List.of());
            List<Progress> progressRows = progressByCourse.getOrDefault(c.getId(), List.of());

            Map<UUID, List<Progress>> byStudent = progressRows.stream()
                    .collect(Collectors.groupingBy(p -> p.getUser().getId()));

            long completions = 0;
            double coursePctSum = 0.0;
            for (Enrollment e : enrollments) {
                uniqueStudentIds.add(e.getUser().getId());
                if ("completed".equals(e.getStatus())) {
                    completions++;
                }
                if (!lessons.isEmpty()) {
                    List<Progress> sp = byStudent.getOrDefault(e.getUser().getId(), List.of());
                    double studentPct = sp.stream().mapToInt(Progress::getPercent).sum() / (double) lessons.size();
                    coursePctSum += Math.min(100.0, studentPct);
                }
            }

            double avgCourseProgress = enrollments.isEmpty() ? 0.0 : round1(coursePctSum / enrollments.size());
            double revenue = c.getPrice().doubleValue() * enrollments.size();

            totalLessons += lessons.size();
            totalEnrollments += enrollments.size();
            completedEnrollments += completions;
            totalRevenue += revenue;
            progressSumAcrossEnrollments += coursePctSum;

            analytics.add(new TeacherCourseAnalyticsDto(
                    c.getId(),
                    c.getTitle(),
                    c.getStatus(),
                    c.getCategory(),
                    enrollments.size(),
                    lessons.size(),
                    avgCourseProgress,
                    completions,
                    round2(revenue)));
        }

        double overallAvg = totalEnrollments == 0 ? 0.0 : round1(progressSumAcrossEnrollments / totalEnrollments);
        return new TeacherDashboardStatsResponse(
                courses.size(),
                published,
                draft,
                totalLessons,
                totalEnrollments,
                completedEnrollments,
                uniqueStudentIds.size(),
                overallAvg,
                round2(totalRevenue),
                analytics);
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
