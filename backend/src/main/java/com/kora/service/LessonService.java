package com.kora.service;

import com.kora.dto.CourseDtos.CreateLessonRequest;
import com.kora.dto.CourseDtos.LessonDto;
import com.kora.dto.CourseDtos.UpdateLessonRequest;
import com.kora.exception.ApiException;
import com.kora.model.Course;
import com.kora.model.Lesson;
import com.kora.repository.CourseRepository;
import com.kora.repository.EnrollmentRepository;
import com.kora.repository.LessonRepository;
import com.kora.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class LessonService {
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of("video", "text", "notes", "link", "external");

    private final LessonRepository lessonRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseService courseService;

    public LessonService(
            LessonRepository lessonRepository,
            CourseRepository courseRepository,
            EnrollmentRepository enrollmentRepository,
            CourseService courseService) {
        this.lessonRepository = lessonRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.courseService = courseService;
    }

    @Transactional(readOnly = true)
    public List<LessonDto> listByCourse(UUID courseId, UserPrincipal principal) {
        Course course = courseRepository.findByIdWithCreator(courseId)
                .orElseThrow(() -> ApiException.notFound("Course not found"));

        boolean isOwner = principal != null && course.getCreatedBy().getId().equals(principal.getId());
        boolean isPublished = "published".equals(course.getStatus());
        if (!isPublished && !isOwner) {
            throw ApiException.forbidden("You do not have access to this course's lessons");
        }

        return lessonRepository.findByCourseIdOrderBySortOrderAscCreatedAtAsc(courseId).stream()
                .map(LessonDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public LessonDto getById(UUID id, UserPrincipal principal) {
        Lesson lesson = lessonRepository.findByIdWithCourseAndCreator(id)
                .orElseThrow(() -> ApiException.notFound("Lesson not found"));

        boolean isOwner = lesson.getCourse().getCreatedBy().getId().equals(principal.getId());
        boolean isEnrolled = enrollmentRepository.existsByUserIdAndCourseId(principal.getId(), lesson.getCourse().getId());
        if (!isOwner && !isEnrolled) {
            throw ApiException.forbidden("Enroll in this course to view the lesson");
        }

        return LessonDto.from(lesson);
    }

    @Transactional
    public LessonDto create(CreateLessonRequest req, UserPrincipal principal) {
        if (req.courseId() == null) {
            throw ApiException.badRequest("courseId is required");
        }
        Course course = courseService.findOwnedCourse(req.courseId(), principal);
        validateContentTypes(req.contentTypes());
        validateOptionalUrl(req.videoUrl(), "videoUrl");
        validateOptionalUrl(req.youtubeUrl(), "youtubeUrl");
        validateLinks(req.externalLinks());

        int nextSort = req.sortOrder() != null
                ? req.sortOrder()
                : (int) lessonRepository.countByCourseId(course.getId());

        Lesson lesson = new Lesson();
        lesson.setCourse(course);
        lesson.setTitle(req.title().trim());
        lesson.setDescription(req.description() == null ? "" : req.description().trim());
        lesson.setContentTypes(req.contentTypes() == null ? List.of("text") : normalizeTypes(req.contentTypes()));
        lesson.setTextContent(req.textContent());
        lesson.setExternalLinks(req.externalLinks() == null ? List.of() : cleanLinks(req.externalLinks()));
        lesson.setVideoType(req.videoType());
        lesson.setVideoUrl(blankToNull(req.videoUrl()));
        lesson.setVideoPublicId(blankToNull(req.videoPublicId()));
        lesson.setYoutubeUrl(blankToNull(req.youtubeUrl()));
        lesson.setSortOrder(nextSort);

        lesson = lessonRepository.save(lesson);
        return LessonDto.from(lesson);
    }

    @Transactional
    public LessonDto update(UUID id, UpdateLessonRequest req, UserPrincipal principal) {
        Lesson lesson = lessonRepository.findByIdWithCourseAndCreator(id)
                .orElseThrow(() -> ApiException.notFound("Lesson not found"));
        courseService.findOwnedCourse(lesson.getCourse().getId(), principal);

        if (req.title() != null) {
            lesson.setTitle(req.title().trim());
        }
        if (req.description() != null) {
            lesson.setDescription(req.description().trim());
        }
        if (req.contentTypes() != null) {
            validateContentTypes(req.contentTypes());
            lesson.setContentTypes(normalizeTypes(req.contentTypes()));
        }
        if (req.textContent() != null) {
            lesson.setTextContent(req.textContent());
        }
        if (req.externalLinks() != null) {
            validateLinks(req.externalLinks());
            lesson.setExternalLinks(cleanLinks(req.externalLinks()));
        }
        if (req.videoType() != null) {
            lesson.setVideoType(req.videoType());
        }
        if (req.videoUrl() != null) {
            validateOptionalUrl(req.videoUrl(), "videoUrl");
            lesson.setVideoUrl(blankToNull(req.videoUrl()));
        }
        if (req.videoPublicId() != null) {
            lesson.setVideoPublicId(blankToNull(req.videoPublicId()));
        }
        if (req.youtubeUrl() != null) {
            validateOptionalUrl(req.youtubeUrl(), "youtubeUrl");
            lesson.setYoutubeUrl(blankToNull(req.youtubeUrl()));
        }
        if (req.sortOrder() != null) {
            lesson.setSortOrder(req.sortOrder());
        }

        lesson = lessonRepository.save(lesson);
        return LessonDto.from(lesson);
    }

    @Transactional
    public void delete(UUID id, UserPrincipal principal) {
        Lesson lesson = lessonRepository.findByIdWithCourseAndCreator(id)
                .orElseThrow(() -> ApiException.notFound("Lesson not found"));
        courseService.findOwnedCourse(lesson.getCourse().getId(), principal);
        lessonRepository.delete(lesson);
    }

    private void validateContentTypes(List<String> contentTypes) {
        if (contentTypes == null) return;
        for (String t : contentTypes) {
            if (t == null || !ALLOWED_CONTENT_TYPES.contains(t.trim().toLowerCase())) {
                throw ApiException.badRequest("Invalid content type: " + t);
            }
        }
    }

    private List<String> normalizeTypes(List<String> types) {
        return types.stream().map(t -> t.trim().toLowerCase()).distinct().toList();
    }

    private void validateLinks(List<String> links) {
        if (links == null) return;
        for (String link : links) {
            validateOptionalUrl(link, "externalLinks");
        }
    }

    private List<String> cleanLinks(List<String> links) {
        return links.stream().filter(l -> l != null && !l.isBlank()).map(String::trim).toList();
    }

    private void validateOptionalUrl(String url, String field) {
        if (url == null || url.isBlank()) return;
        try {
            URI uri = URI.create(url.trim());
            String scheme = uri.getScheme();
            if (scheme == null || (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme))) {
                throw ApiException.badRequest(field + " must use http or https");
            }
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Invalid URL for " + field);
        }
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
