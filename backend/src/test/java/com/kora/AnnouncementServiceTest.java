package com.kora;

import com.kora.dto.AnnouncementDtos.AnnouncementDto;
import com.kora.dto.AnnouncementDtos.CreateAnnouncementRequest;
import com.kora.exception.ApiException;
import com.kora.model.Announcement;
import com.kora.model.Course;
import com.kora.model.Enrollment;
import com.kora.model.Role;
import com.kora.model.User;
import com.kora.repository.AnnouncementLikeRepository;
import com.kora.repository.AnnouncementRepository;
import com.kora.repository.CourseRepository;
import com.kora.repository.EnrollmentRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import com.kora.service.AnnouncementService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AnnouncementServiceTest {

    @Mock private AnnouncementRepository announcementRepository;
    @Mock private AnnouncementLikeRepository likeRepository;
    @Mock private CourseRepository courseRepository;
    @Mock private EnrollmentRepository enrollmentRepository;
    @Mock private UserRepository userRepository;

    private AnnouncementService service;
    private User teacher;
    private User otherTeacher;
    private User student;
    private Course course;
    private Announcement privateAnn;

    @BeforeEach
    void setUp() {
        service = new AnnouncementService(
                announcementRepository, likeRepository, courseRepository, enrollmentRepository, userRepository);

        teacher = new User();
        teacher.setId(UUID.randomUUID());
        teacher.setName("Teacher");
        teacher.setRole(Role.TEACHER);

        otherTeacher = new User();
        otherTeacher.setId(UUID.randomUUID());
        otherTeacher.setName("Other Teacher");
        otherTeacher.setRole(Role.TEACHER);

        student = new User();
        student.setId(UUID.randomUUID());
        student.setName("Student");
        student.setRole(Role.STUDENT);

        course = new Course();
        course.setId(UUID.randomUUID());
        course.setTitle("Spring Course");
        course.setCreatedBy(teacher);

        privateAnn = new Announcement();
        privateAnn.setId(UUID.randomUUID());
        privateAnn.setTitle("Cohort Update");
        privateAnn.setContent("Live call Friday");
        privateAnn.setAuthor(teacher);
        privateAnn.setCourse(course);
        privateAnn.setPublic(false);
    }

    @Test
    void studentSeesPublicAndEnrolledCourseAnnouncements() {
        Enrollment enrollment = new Enrollment();
        enrollment.setCourse(course);
        enrollment.setUser(student);

        when(enrollmentRepository.findByUserIdOrderByCreatedAtDesc(student.getId())).thenReturn(List.of(enrollment));
        when(announcementRepository.findPublicOrInCoursesWithAuthorAndCourse(List.of(course.getId())))
                .thenReturn(List.of(privateAnn));
        when(likeRepository.countByAnnouncementId(privateAnn.getId())).thenReturn(2L);
        when(likeRepository.existsByUserIdAndAnnouncementId(student.getId(), privateAnn.getId())).thenReturn(false);

        List<AnnouncementDto> list = service.listAnnouncements(UserPrincipal.from(student));
        assertThat(list).hasSize(1);
        assertThat(list.get(0).likesCount()).isEqualTo(2L);
    }

    @Test
    void anonymousUserOnlySeesPublicAnnouncements() {
        Announcement pub = new Announcement();
        pub.setId(UUID.randomUUID());
        pub.setTitle("Public Notice");
        pub.setContent("Welcome");
        pub.setAuthor(teacher);
        pub.setPublic(true);

        when(announcementRepository.findAllPublicWithAuthorAndCourse()).thenReturn(List.of(pub));
        when(likeRepository.countByAnnouncementId(pub.getId())).thenReturn(0L);

        List<AnnouncementDto> list = service.listAnnouncements(null);
        assertThat(list).hasSize(1);
        assertThat(list.get(0).isPublic()).isTrue();
    }

    @Test
    void teacherCannotCreateAnnouncementForUnownedCourse() {
        when(userRepository.findById(otherTeacher.getId())).thenReturn(Optional.of(otherTeacher));
        when(courseRepository.findByIdWithCreator(course.getId())).thenReturn(Optional.of(course));

        assertThatThrownBy(() -> service.createAnnouncement(
                new CreateAnnouncementRequest("Hijack", "Body", course.getId(), false),
                UserPrincipal.from(otherTeacher)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("own");
    }

    @Test
    void unenrolledStudentCannotLikePrivateAnnouncement() {
        when(announcementRepository.findByIdWithAuthorAndCourse(privateAnn.getId())).thenReturn(Optional.of(privateAnn));
        when(enrollmentRepository.existsByUserIdAndCourseId(student.getId(), course.getId())).thenReturn(false);

        assertThatThrownBy(() -> service.likeAnnouncement(privateAnn.getId(), UserPrincipal.from(student)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("enrolled");
    }
}
