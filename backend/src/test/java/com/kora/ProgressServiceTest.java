package com.kora;

import com.kora.dto.LearningDtos.ProgressResponse;
import com.kora.dto.LearningDtos.ProgressUpdateRequest;
import com.kora.exception.ApiException;
import com.kora.model.Course;
import com.kora.model.Enrollment;
import com.kora.model.Lesson;
import com.kora.model.Progress;
import com.kora.model.Role;
import com.kora.model.User;
import com.kora.repository.EnrollmentRepository;
import com.kora.repository.LessonRepository;
import com.kora.repository.ProgressRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import com.kora.service.GamificationService;
import com.kora.service.GamificationService.AwardResult;
import com.kora.service.ProgressService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProgressServiceTest {

    @Mock
    private ProgressRepository progressRepository;
    @Mock
    private LessonRepository lessonRepository;
    @Mock
    private EnrollmentRepository enrollmentRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private GamificationService gamificationService;

    private ProgressService progressService;

    private User student;
    private User teacher;
    private Course course;
    private Lesson lesson;
    private Enrollment enrollment;
    private UserPrincipal studentPrincipal;

    @BeforeEach
    void setUp() {
        progressService = new ProgressService(
                progressRepository, lessonRepository, enrollmentRepository, userRepository, gamificationService);

        teacher = new User();
        teacher.setId(UUID.randomUUID());
        teacher.setRole(Role.TEACHER);
        teacher.setName("Instructor");

        student = new User();
        student.setId(UUID.randomUUID());
        student.setRole(Role.STUDENT);
        student.setName("Student");
        student.setTotalPoints(0);
        student.setLevel(1);
        studentPrincipal = UserPrincipal.from(student);

        course = new Course();
        course.setId(UUID.randomUUID());
        course.setCreatedBy(teacher);
        course.setStatus("published");

        lesson = new Lesson();
        lesson.setId(UUID.randomUUID());
        lesson.setCourse(course);

        enrollment = new Enrollment();
        enrollment.setId(UUID.randomUUID());
        enrollment.setUser(student);
        enrollment.setCourse(course);
        enrollment.setStatus("active");

        lenient().when(progressRepository.save(any(Progress.class))).thenAnswer(inv -> {
            Progress p = inv.getArgument(0);
            if (p.getId() == null) p.setId(UUID.randomUUID());
            return p;
        });
        lenient().when(enrollmentRepository.save(any(Enrollment.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void completingLessonTwiceNeverDoubleAwardsPoints() {
        Progress existing = new Progress();
        existing.setId(UUID.randomUUID());
        existing.setUser(student);
        existing.setLesson(lesson);
        existing.setPercent(100);
        existing.setCompletedAt(Instant.now());
        existing.setPointsEarned(50);

        when(lessonRepository.findByIdWithCourseAndCreator(lesson.getId())).thenReturn(Optional.of(lesson));
        when(enrollmentRepository.findByUserIdAndCourseId(student.getId(), course.getId())).thenReturn(Optional.of(enrollment));
        when(userRepository.findById(student.getId())).thenReturn(Optional.of(student));
        when(progressRepository.findByUserIdAndLessonId(student.getId(), lesson.getId())).thenReturn(Optional.of(existing));
        when(lessonRepository.countByCourseId(course.getId())).thenReturn(2L);
        when(progressRepository.countCompletedLessonsInCourse(student.getId(), course.getId())).thenReturn(1L);

        ProgressResponse resp = progressService.updateProgress(
                new ProgressUpdateRequest(lesson.getId(), 100, 0, null), null, studentPrincipal);

        assertThat(resp.pointsEarned()).isZero();
        assertThat(resp.progress().percent()).isEqualTo(100);
        verify(gamificationService, never()).awardLessonCompletion(any());
    }

    @Test
    void idempotencyKeyPreventsDoubleTimeIncrement() {
        Progress existing = new Progress();
        existing.setId(UUID.randomUUID());
        existing.setUser(student);
        existing.setLesson(lesson);
        existing.setPercent(50);
        existing.setTimeSpent(0);

        when(lessonRepository.findByIdWithCourseAndCreator(lesson.getId())).thenReturn(Optional.of(lesson));
        when(enrollmentRepository.findByUserIdAndCourseId(student.getId(), course.getId())).thenReturn(Optional.of(enrollment));
        when(userRepository.findById(student.getId())).thenReturn(Optional.of(student));
        when(progressRepository.findByUserIdAndLessonId(student.getId(), lesson.getId())).thenReturn(Optional.of(existing));

        ProgressUpdateRequest req = new ProgressUpdateRequest(lesson.getId(), 50, 30, null);
        progressService.updateProgress(req, "idem-key-123", studentPrincipal);
        progressService.updateProgress(req, "idem-key-123", studentPrincipal);

        assertThat(existing.getTimeSpent()).isEqualTo(30);
    }

    @Test
    void progressNeverRegressesAndCompletesEnrollmentWhenAllLessonsDone() {
        Progress existing = new Progress();
        existing.setId(UUID.randomUUID());
        existing.setUser(student);
        existing.setLesson(lesson);
        existing.setPercent(80);
        existing.setTimeSpent(10);

        when(lessonRepository.findByIdWithCourseAndCreator(lesson.getId())).thenReturn(Optional.of(lesson));
        when(enrollmentRepository.findByUserIdAndCourseId(student.getId(), course.getId())).thenReturn(Optional.of(enrollment));
        when(userRepository.findById(student.getId())).thenReturn(Optional.of(student));
        when(progressRepository.findByUserIdAndLessonId(student.getId(), lesson.getId())).thenReturn(Optional.of(existing));
        when(gamificationService.awardLessonCompletion(student))
                .thenReturn(new AwardResult(150, 150, 2, List.of()));
        when(lessonRepository.countByCourseId(course.getId())).thenReturn(1L);
        when(progressRepository.countCompletedLessonsInCourse(student.getId(), course.getId())).thenReturn(1L);

        // First call tries to regress to 40 -> stays 80
        ProgressResponse r1 = progressService.updateProgress(
                new ProgressUpdateRequest(lesson.getId(), 40, 0, null), null, studentPrincipal);
        assertThat(r1.progress().percent()).isEqualTo(80);

        // Second call completes lesson -> triggers award + enrollment completion
        ProgressResponse r2 = progressService.updateProgress(
                new ProgressUpdateRequest(lesson.getId(), 100, 0, null), null, studentPrincipal);
        assertThat(r2.pointsEarned()).isEqualTo(150);
        assertThat(r2.courseCompleted()).isTrue();
        assertThat(enrollment.getStatus()).isEqualTo("completed");
        verify(gamificationService, times(1)).awardLessonCompletion(student);
    }

    @Test
    void unenrolledStudentIsForbidden() {
        when(lessonRepository.findByIdWithCourseAndCreator(lesson.getId())).thenReturn(Optional.of(lesson));
        when(enrollmentRepository.findByUserIdAndCourseId(student.getId(), course.getId())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> progressService.updateProgress(
                new ProgressUpdateRequest(lesson.getId(), 50, 0, null), null, studentPrincipal))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Enroll");
    }
}
