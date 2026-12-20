package com.kora.dto;

import com.kora.model.Course;
import com.kora.model.Lesson;
import com.kora.model.User;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CourseDtos {
    private CourseDtos() {}

    public record InstructorDto(UUID id, String name, String image) {
        public static InstructorDto from(User u) {
            return new InstructorDto(u.getId(), u.getName(), u.getImage());
        }
    }

    public record CourseCountsDto(long lessons, long enrollments) {}

    public record CourseDto(
            UUID id,
            String title,
            String description,
            BigDecimal price,
            String status,
            String category,
            String level,
            InstructorDto instructor,
            CourseCountsDto counts,
            Instant createdAt,
            Instant updatedAt) {

        public static CourseDto from(Course c, long lessonsCount, long enrollmentsCount) {
            return new CourseDto(
                    c.getId(),
                    c.getTitle(),
                    c.getDescription(),
                    c.getPrice(),
                    c.getStatus(),
                    c.getCategory(),
                    c.getLevel(),
                    InstructorDto.from(c.getCreatedBy()),
                    new CourseCountsDto(lessonsCount, enrollmentsCount),
                    c.getCreatedAt(),
                    c.getUpdatedAt());
        }
    }

    public record CreateCourseRequest(
            @NotBlank @Size(min = 3, max = 200) String title,
            @Size(max = 5000) String description,
            @DecimalMin("0.0") BigDecimal price,
            @Pattern(regexp = "draft|published|archived", message = "Invalid status") String status,
            @Size(min = 1, max = 80) String category,
            @Pattern(regexp = "beginner|intermediate|advanced", message = "Invalid level") String level) {}

    public record UpdateCourseRequest(
            @Size(min = 3, max = 200) String title,
            @Size(max = 5000) String description,
            @DecimalMin("0.0") BigDecimal price,
            @Pattern(regexp = "draft|published|archived", message = "Invalid status") String status,
            @Size(min = 1, max = 80) String category,
            @Pattern(regexp = "beginner|intermediate|advanced", message = "Invalid level") String level) {}

    public record LessonDto(
            UUID id,
            UUID courseId,
            String title,
            String description,
            List<String> contentTypes,
            String textContent,
            List<String> externalLinks,
            String videoType,
            String videoUrl,
            String videoPublicId,
            String youtubeUrl,
            int sortOrder,
            Instant createdAt,
            Instant updatedAt) {

        public static LessonDto from(Lesson l) {
            return new LessonDto(
                    l.getId(),
                    l.getCourse().getId(),
                    l.getTitle(),
                    l.getDescription(),
                    l.getContentTypes(),
                    l.getTextContent(),
                    l.getExternalLinks(),
                    l.getVideoType(),
                    l.getVideoUrl(),
                    l.getVideoPublicId(),
                    l.getYoutubeUrl(),
                    l.getSortOrder(),
                    l.getCreatedAt(),
                    l.getUpdatedAt());
        }
    }

    public record CreateLessonRequest(
            UUID courseId,
            @NotBlank @Size(min = 2, max = 200) String title,
            @Size(max = 5000) String description,
            List<String> contentTypes,
            String textContent,
            List<String> externalLinks,
            @Pattern(regexp = "upload|youtube", message = "Invalid videoType") String videoType,
            String videoUrl,
            String videoPublicId,
            String youtubeUrl,
            @Min(0) Integer sortOrder) {}

    public record UpdateLessonRequest(
            @Size(min = 2, max = 200) String title,
            @Size(max = 5000) String description,
            List<String> contentTypes,
            String textContent,
            List<String> externalLinks,
            @Pattern(regexp = "upload|youtube", message = "Invalid videoType") String videoType,
            String videoUrl,
            String videoPublicId,
            String youtubeUrl,
            @Min(0) Integer sortOrder) {}
}
