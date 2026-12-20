package com.kora.controller;

import com.kora.dto.ForumDtos.CreateReplyRequest;
import com.kora.dto.ForumDtos.CreateThreadRequest;
import com.kora.dto.ForumDtos.LikeToggleResponse;
import com.kora.dto.ForumDtos.PagedResponse;
import com.kora.dto.ForumDtos.ReplyDto;
import com.kora.dto.ForumDtos.ThreadDto;
import com.kora.security.UserPrincipal;
import com.kora.service.ForumService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/forum")
public class ForumController {
    private final ForumService forumService;

    public ForumController(ForumService forumService) {
        this.forumService = forumService;
    }

    @GetMapping("/threads")
    public PagedResponse<ThreadDto> listThreads(
            @RequestParam(required = false) UUID courseId,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int pageSize,
            @AuthenticationPrincipal UserPrincipal principal) {
        return forumService.listThreads(courseId, q, page, pageSize, principal);
    }

    @PostMapping("/threads")
    public ResponseEntity<ThreadDto> createThread(
            @Valid @RequestBody CreateThreadRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(forumService.createThread(request, principal));
    }

    @GetMapping("/threads/{id}")
    public ThreadDto getThread(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return forumService.getThread(id, principal);
    }

    @DeleteMapping("/threads/{id}")
    public ResponseEntity<Void> deleteThread(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        forumService.deleteThread(id, principal);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/threads/{id}/like")
    public LikeToggleResponse likeThread(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return forumService.likeThread(id, principal);
    }

    @DeleteMapping("/threads/{id}/like")
    public LikeToggleResponse unlikeThread(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return forumService.unlikeThread(id, principal);
    }

    @GetMapping("/threads/{id}/replies")
    public PagedResponse<ReplyDto> listReplies(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "50") int pageSize,
            @AuthenticationPrincipal UserPrincipal principal) {
        return forumService.listReplies(id, page, pageSize, principal);
    }

    @PostMapping("/threads/{id}/replies")
    public ResponseEntity<ReplyDto> createReply(
            @PathVariable UUID id,
            @Valid @RequestBody CreateReplyRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(forumService.createReply(id, request, principal));
    }

    @PostMapping("/replies/{replyId}/like")
    public LikeToggleResponse likeReply(
            @PathVariable UUID replyId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return forumService.likeReply(replyId, principal);
    }

    @DeleteMapping("/replies/{replyId}/like")
    public LikeToggleResponse unlikeReply(
            @PathVariable UUID replyId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return forumService.unlikeReply(replyId, principal);
    }
}
