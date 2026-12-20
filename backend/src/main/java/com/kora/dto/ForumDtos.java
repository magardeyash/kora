package com.kora.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ForumDtos {
    private ForumDtos() {}

    public record AuthorDto(UUID id, String name, String image, String role) {}

    public record CourseRefDto(UUID id, String title) {}

    public record ThreadDto(
            UUID id,
            String title,
            String body,
            AuthorDto author,
            CourseRefDto course,
            long replyCount,
            long likesCount,
            boolean isLiked,
            Instant lastActivityAt,
            Instant createdAt,
            Instant updatedAt) {}

    public record ReplyDto(
            UUID id,
            UUID threadId,
            UUID parentReplyId,
            String body,
            AuthorDto author,
            long likesCount,
            boolean isLiked,
            Instant createdAt,
            Instant updatedAt) {}

    public record PagedResponse<T>(
            List<T> items,
            int page,
            int pageSize,
            long total,
            int pages) {}

    public record CreateThreadRequest(
            @NotBlank @Size(max = 200) String title,
            @NotBlank String body,
            UUID courseId) {}

    public record CreateReplyRequest(
            @NotBlank String body,
            UUID parentReplyId) {}

    public record LikeToggleResponse(long likesCount, boolean isLiked) {}
}
