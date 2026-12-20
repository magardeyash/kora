package com.kora.service;

import com.kora.dto.AnnouncementDtos.AnnouncementDto;
import com.kora.dto.AnnouncementDtos.AnnouncementLikeResponse;
import com.kora.dto.AnnouncementDtos.AuthorDto;
import com.kora.dto.AnnouncementDtos.CourseRefDto;
import com.kora.dto.AnnouncementDtos.CreateAnnouncementRequest;
import com.kora.dto.AnnouncementDtos.UpdateAnnouncementRequest;
import com.kora.exception.ApiException;
import com.kora.model.Announcement;
import com.kora.model.AnnouncementLike;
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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class AnnouncementService {
    private final AnnouncementRepository announcementRepository;
    private final AnnouncementLikeRepository likeRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;

    public AnnouncementService(
            AnnouncementRepository announcementRepository,
            AnnouncementLikeRepository likeRepository,
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository,
            UserRepository userRepository) {
        this.announcementRepository = announcementRepository;
        this.likeRepository = likeRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<AnnouncementDto> listAnnouncements(UserPrincipal principal) {
        if (principal == null) {
            return announcementRepository.findAllPublicWithAuthorAndCourse().stream()
                    .map(a -> toDto(a, null))
                    .toList();
        }

        if (principal.getRole() == Role.TEACHER) {
            return announcementRepository.findByAuthorIdWithAuthorAndCourse(principal.getId()).stream()
                    .map(a -> toDto(a, principal.getId()))
                    .toList();
        }

        List<UUID> enrolledCourseIds = enrollmentRepository.findByUserIdOrderByCreatedAtDesc(principal.getId())
                .stream()
                .map(Enrollment::getCourse)
                .map(Course::getId)
                .toList();

        List<Announcement> announcements = enrolledCourseIds.isEmpty()
                ? announcementRepository.findAllPublicWithAuthorAndCourse()
                : announcementRepository.findPublicOrInCoursesWithAuthorAndCourse(enrolledCourseIds);

        return announcements.stream()
                .map(a -> toDto(a, principal.getId()))
                .toList();
    }

    @Transactional
    public AnnouncementDto createAnnouncement(CreateAnnouncementRequest req, UserPrincipal principal) {
        if (principal.getRole() != Role.TEACHER) {
            throw ApiException.forbidden("Only teachers can create announcements");
        }
        User author = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));

        boolean isPublic = req.isPublic() == null || req.isPublic();
        Course course = resolveOwnedCourse(req.courseId(), principal.getId());
        if (!isPublic && course == null) {
            throw ApiException.badRequest("Private announcements must be scoped to a course");
        }

        Announcement a = new Announcement();
        a.setTitle(req.title().trim());
        a.setContent(req.content().trim());
        a.setAuthor(author);
        a.setCourse(course);
        a.setPublic(isPublic);
        a = announcementRepository.save(a);

        return toDto(a, author.getId());
    }

    @Transactional
    public AnnouncementDto updateAnnouncement(UUID id, UpdateAnnouncementRequest req, UserPrincipal principal) {
        if (principal.getRole() != Role.TEACHER) {
            throw ApiException.forbidden("Only teachers can update announcements");
        }
        Announcement a = announcementRepository.findByIdWithAuthorAndCourse(id)
                .orElseThrow(() -> ApiException.notFound("Announcement not found"));
        if (!a.getAuthor().getId().equals(principal.getId())) {
            throw ApiException.forbidden("Only the announcement author can update it");
        }

        boolean isPublic = req.isPublic() == null ? a.isPublic() : req.isPublic();
        Course course = resolveOwnedCourse(req.courseId(), principal.getId());
        if (!isPublic && course == null) {
            throw ApiException.badRequest("Private announcements must be scoped to a course");
        }

        a.setTitle(req.title().trim());
        a.setContent(req.content().trim());
        a.setCourse(course);
        a.setPublic(isPublic);
        a = announcementRepository.save(a);

        return toDto(a, principal.getId());
    }

    @Transactional
    public void deleteAnnouncement(UUID id, UserPrincipal principal) {
        Announcement a = announcementRepository.findByIdWithAuthorAndCourse(id)
                .orElseThrow(() -> ApiException.notFound("Announcement not found"));
        if (!a.getAuthor().getId().equals(principal.getId())) {
            throw ApiException.forbidden("Only the announcement author can delete it");
        }
        announcementRepository.delete(a);
    }

    @Transactional
    public AnnouncementLikeResponse likeAnnouncement(UUID id, UserPrincipal principal) {
        Announcement a = announcementRepository.findByIdWithAuthorAndCourse(id)
                .orElseThrow(() -> ApiException.notFound("Announcement not found"));
        verifyCanInteract(a, principal);

        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));

        if (!likeRepository.existsByUserIdAndAnnouncementId(user.getId(), id)) {
            AnnouncementLike like = new AnnouncementLike();
            like.setUser(user);
            like.setAnnouncement(a);
            likeRepository.save(like);
        }

        return new AnnouncementLikeResponse(likeRepository.countByAnnouncementId(id), true);
    }

    @Transactional
    public AnnouncementLikeResponse unlikeAnnouncement(UUID id, UserPrincipal principal) {
        Announcement a = announcementRepository.findByIdWithAuthorAndCourse(id)
                .orElseThrow(() -> ApiException.notFound("Announcement not found"));
        verifyCanInteract(a, principal);

        likeRepository.findByUserIdAndAnnouncementId(principal.getId(), id)
                .ifPresent(likeRepository::delete);

        return new AnnouncementLikeResponse(likeRepository.countByAnnouncementId(id), false);
    }

    private void verifyCanInteract(Announcement a, UserPrincipal principal) {
        if (a.isPublic()) return;
        if (a.getAuthor().getId().equals(principal.getId())) return;
        if (a.getCourse() != null && enrollmentRepository.existsByUserIdAndCourseId(principal.getId(), a.getCourse().getId())) {
            return;
        }
        throw ApiException.forbidden("You must be enrolled in the course to interact with this announcement");
    }

    private Course resolveOwnedCourse(UUID courseId, UUID teacherId) {
        if (courseId == null) return null;
        Course course = courseRepository.findByIdWithCreator(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found"));
        if (!course.getCreatedBy().getId().equals(teacherId)) {
            throw ApiException.forbidden("You can only post announcements for courses you own");
        }
        return course;
    }

    private AnnouncementDto toDto(Announcement a, UUID viewerId) {
        long likesCount = likeRepository.countByAnnouncementId(a.getId());
        boolean isLiked = viewerId != null && likeRepository.existsByUserIdAndAnnouncementId(viewerId, a.getId());

        return new AnnouncementDto(
                a.getId(),
                a.getTitle(),
                a.getContent(),
                new AuthorDto(a.getAuthor().getId(), a.getAuthor().getName(), a.getAuthor().getImage()),
                a.getCourse() != null ? new CourseRefDto(a.getCourse().getId(), a.getCourse().getTitle()) : null,
                a.isPublic(),
                likesCount,
                isLiked,
                a.getCreatedAt(),
                a.getUpdatedAt());
    }
}
