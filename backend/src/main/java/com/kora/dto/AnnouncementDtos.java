package com.kora.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class AnnouncementDtos {
    private AnnouncementDtos() {}

    public record AuthorDto(UUID id, String name, String image) {}

    public record CourseRefDto(UUID id, String title) {}

    public record AnnouncementDto(
            UUID id,
            String title,
            String content,
            AuthorDto author,
            CourseRefDto course,
            boolean isPublic,
            long likesCount,
            boolean isLiked,
            Instant createdAt,
            Instant updatedAt) {}

    public record CreateAnnouncementRequest(
            @NotBlank @Size(max = 200) String title,
            @NotBlank String content,
            UUID courseId,
            Boolean isPublic) {}

    public record UpdateAnnouncementRequest(
            @NotBlank @Size(max = 200) String title,
            @NotBlank String content,
            UUID courseId,
            Boolean isPublic) {}

    public record AnnouncementLikeResponse(long likesCount, boolean isLiked) {}
}
