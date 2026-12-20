package com.kora.controller;

import com.kora.dto.LearningDtos.ProgressDto;
import com.kora.dto.LearningDtos.ProgressResponse;
import com.kora.dto.LearningDtos.ProgressUpdateRequest;
import com.kora.security.UserPrincipal;
import com.kora.service.ProgressService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/progress")
public class ProgressController {
    private final ProgressService progressService;

    public ProgressController(ProgressService progressService) {
        this.progressService = progressService;
    }

    @GetMapping
    public List<ProgressDto> list(
            @RequestParam(required = false) UUID courseId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return progressService.listProgress(courseId, principal);
    }

    @PostMapping
    public ProgressResponse update(
            @Valid @RequestBody ProgressUpdateRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @RequestHeader(value = "idempotencyKey", required = false) String legacyIdempotencyKey,
            @AuthenticationPrincipal UserPrincipal principal) {
        String key = idempotencyKey != null && !idempotencyKey.isBlank() ? idempotencyKey : legacyIdempotencyKey;
        return progressService.updateProgress(req, key, principal);
    }
}
