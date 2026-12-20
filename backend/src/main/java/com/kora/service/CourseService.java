package com.kora.service;

import com.kora.dto.CourseDtos.CourseDto;
import com.kora.dto.CourseDtos.CreateCourseRequest;
import com.kora.dto.CourseDtos.UpdateCourseRequest;
import com.kora.exception.ApiException;
import com.kora.model.Course;
import com.kora.model.Role;
import com.kora.model.User;
import com.kora.repository.CourseRepository;
import com.kora.repository.EnrollmentRepository;
import com.kora.repository.LessonRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
public class CourseService {
    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;

    public CourseService(
            CourseRepository courseRepository,
            LessonRepository lessonRepository,
            EnrollmentRepository enrollmentRepository,
            UserRepository userRepository) {
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<CourseDto> listPublic(String q, String priceType, String sort, String category, String level) {
        List<Course> courses = courseRepository.findAllPublishedWithCreator();

        String query = q == null ? "" : q.trim().toLowerCase();
        String priceFilter = priceType == null ? "" : priceType.trim().toLowerCase();
        String categoryFilter = category == null ? "" : category.trim().toLowerCase();
        String levelFilter = level == null ? "" : level.trim().toLowerCase();
        String sortKey = sort == null ? "newest" : sort.trim().toLowerCase();

        var stream = courses.stream()
                .filter(c -> query.isEmpty()
                        || c.getTitle().toLowerCase().contains(query)
                        || c.getDescription().toLowerCase().contains(query)
                        || c.getCategory().toLowerCase().contains(query))
                .filter(c -> switch (priceFilter) {
                    case "free" -> c.getPrice().compareTo(BigDecimal.ZERO) == 0;
                    case "paid" -> c.getPrice().compareTo(BigDecimal.ZERO) > 0;
                    default -> true;
                })
                .filter(c -> categoryFilter.isEmpty() || "all".equals(categoryFilter)
                        || c.getCategory().equalsIgnoreCase(categoryFilter))
                .filter(c -> levelFilter.isEmpty() || "all".equals(levelFilter)
                        || c.getLevel().equalsIgnoreCase(levelFilter));

        Comparator<Course> comparator = switch (sortKey) {
            case "price_asc" -> Comparator.comparing(Course::getPrice);
            case "price_desc" -> Comparator.comparing(Course::getPrice).reversed();
            case "title" -> Comparator.comparing(Course::getTitle, String.CASE_INSENSITIVE_ORDER);
            case "popular" -> Comparator.comparingLong((Course c) -> enrollmentRepository.countByCourseId(c.getId())).reversed();
            default -> Comparator.comparing(Course::getCreatedAt).reversed();
        };

        return stream.sorted(comparator).map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<CourseDto> listForUser(UserPrincipal principal, boolean teacherOnly) {
        if (teacherOnly) {
            if (principal.getRole() != Role.TEACHER) {
                throw ApiException.forbidden("Only teachers can list their authored courses");
            }
            return courseRepository.findByCreatedByIdWithCreator(principal.getId()).stream()
                    .map(this::toDto)
                    .toList();
        }
        return courseRepository.findAllPublishedWithCreator().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public CourseDto getById(UUID id, UserPrincipal principal) {
        Course course = courseRepository.findByIdWithCreator(id)
                .orElseThrow(() -> ApiException.notFound("Course not found"));

        boolean isPublished = "published".equals(course.getStatus());
        boolean isOwner = principal != null && course.getCreatedBy().getId().equals(principal.getId());
        if (!isPublished && !isOwner) {
            throw ApiException.notFound("Course not found");
        }
        return toDto(course);
    }

    @Transactional
    public CourseDto create(CreateCourseRequest req, UserPrincipal principal) {
        if (principal.getRole() != Role.TEACHER) {
            throw ApiException.forbidden("Only teachers can create courses");
        }
        User creator = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.unauthorized("User not found"));

        Course course = new Course();
        course.setTitle(req.title().trim());
        course.setDescription(req.description() == null ? "" : req.description().trim());
        course.setPrice(req.price() == null ? BigDecimal.ZERO : req.price());
        course.setStatus(req.status() == null || req.status().isBlank() ? "draft" : req.status().trim().toLowerCase());
        course.setCategory(req.category() == null || req.category().isBlank() ? "General" : req.category().trim());
        course.setLevel(req.level() == null || req.level().isBlank() ? "beginner" : req.level().trim().toLowerCase());
        course.setCreatedBy(creator);

        course = courseRepository.save(course);
        return toDto(course);
    }

    @Transactional
    public CourseDto update(UUID id, UpdateCourseRequest req, UserPrincipal principal) {
        Course course = findOwnedCourse(id, principal);

        if (req.title() != null) {
            course.setTitle(req.title().trim());
        }
        if (req.description() != null) {
            course.setDescription(req.description().trim());
        }
        if (req.price() != null) {
            course.setPrice(req.price());
        }
        if (req.status() != null) {
            course.setStatus(req.status().trim().toLowerCase());
        }
        if (req.category() != null) {
            course.setCategory(req.category().trim());
        }
        if (req.level() != null) {
            course.setLevel(req.level().trim().toLowerCase());
        }

        course = courseRepository.save(course);
        return toDto(course);
    }

    @Transactional
    public void delete(UUID id, UserPrincipal principal) {
        Course course = findOwnedCourse(id, principal);
        courseRepository.delete(course);
    }

    public Course findOwnedCourse(UUID id, UserPrincipal principal) {
        if (principal.getRole() != Role.TEACHER) {
            throw ApiException.forbidden("Only teachers can modify courses");
        }
        Course course = courseRepository.findByIdWithCreator(id)
                .orElseThrow(() -> ApiException.notFound("Course not found"));
        if (!course.getCreatedBy().getId().equals(principal.getId())) {
            throw ApiException.forbidden("You do not own this course");
        }
        return course;
    }

    private CourseDto toDto(Course c) {
        long lessonsCount = lessonRepository.countByCourseId(c.getId());
        long enrollmentsCount = enrollmentRepository.countByCourseId(c.getId());
        return CourseDto.from(c, lessonsCount, enrollmentsCount);
    }
}
