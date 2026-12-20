package com.kora.service;

import com.kora.dto.CourseDtos.CourseDto;
import com.kora.dto.LearningDtos.EnrollmentDto;
import com.kora.exception.ApiException;
import com.kora.model.Course;
import com.kora.model.Enrollment;
import com.kora.model.Progress;
import com.kora.model.User;
import com.kora.repository.CourseRepository;
import com.kora.repository.EnrollmentRepository;
import com.kora.repository.LessonRepository;
import com.kora.repository.ProgressRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class EnrollmentService {
    private final EnrollmentRepository enrollmentRepository;
    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final ProgressRepository progressRepository;
    private final UserRepository userRepository;

    public EnrollmentService(
            EnrollmentRepository enrollmentRepository,
            CourseRepository courseRepository,
            LessonRepository lessonRepository,
            ProgressRepository progressRepository,
            UserRepository userRepository) {
        this.enrollmentRepository = enrollmentRepository;
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.progressRepository = progressRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public EnrollmentDto enroll(UUID courseId, UserPrincipal principal) {
        Course course = courseRepository.findByIdWithCreator(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found"));

        if (!"published".equals(course.getStatus())) {
            throw ApiException.notFound("Course not found");
        }

        Enrollment enrollment = enrollmentRepository.findByUserIdAndCourseId(principal.getId(), courseId)
                .orElseGet(() -> {
                    User user = userRepository.findById(principal.getId())
                            .orElseThrow(() -> ApiException.unauthorized("User not found"));
                    Enrollment e = new Enrollment();
                    e.setUser(user);
                    e.setCourse(course);
                    e.setStatus("active");
                    return enrollmentRepository.save(e);
                });

        List<Progress> courseProgress = progressRepository.findByUserIdAndCourseId(principal.getId(), courseId);
        return toDto(enrollment, courseProgress);
    }

    @Transactional(readOnly = true)
    public List<EnrollmentDto> listMyEnrollments(UserPrincipal principal) {
        List<Enrollment> enrollments = enrollmentRepository.findByUserIdWithCourseAndCreator(principal.getId());
        Map<UUID, List<Progress>> progressByCourse = progressRepository.findByUserIdWithLessonAndCourse(principal.getId())
                .stream()
                .collect(Collectors.groupingBy(p -> p.getLesson().getCourse().getId()));

        return enrollments.stream()
                .map(e -> toDto(e, progressByCourse.getOrDefault(e.getCourse().getId(), List.of())))
                .toList();
    }

    private EnrollmentDto toDto(Enrollment e, List<Progress> courseProgress) {
        Course c = e.getCourse();
        int totalLessons = (int) lessonRepository.countByCourseId(c.getId());
        long enrollmentsCount = enrollmentRepository.countByCourseId(c.getId());
        int completedLessons = (int) courseProgress.stream().filter(p -> p.getPercent() == 100).count();
        int timeSpent = courseProgress.stream().mapToInt(Progress::getTimeSpent).sum();
        int sumPercent = courseProgress.stream().mapToInt(Progress::getPercent).sum();
        int progressPercent = totalLessons == 0 ? 0 : Math.min(100, Math.round((float) sumPercent / totalLessons));

        return new EnrollmentDto(
                e.getId(),
                e.getUser().getId(),
                c.getId(),
                e.getStatus(),
                CourseDto.from(c, totalLessons, enrollmentsCount),
                completedLessons,
                totalLessons,
                progressPercent,
                timeSpent,
                e.getCreatedAt(),
                e.getUpdatedAt());
    }
}
