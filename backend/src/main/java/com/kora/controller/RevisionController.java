package com.kora.controller;

import com.kora.dto.AiDtos.RevisionAnalyzeRequest;
import com.kora.dto.AiDtos.RevisionAnalyzeResponse;
import com.kora.dto.AiDtos.RevisionHistoryResponse;
import com.kora.dto.AiDtos.RevisionSaveRequest;
import com.kora.dto.AiDtos.RevisionSaveResponse;
import com.kora.security.UserPrincipal;
import com.kora.service.RevisionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/revision")
public class RevisionController {
    private final RevisionService revisionService;

    public RevisionController(RevisionService revisionService) {
        this.revisionService = revisionService;
    }

    @PostMapping("/analyze")
    public RevisionAnalyzeResponse analyze(@Valid @RequestBody RevisionAnalyzeRequest request) {
        return revisionService.analyze(request);
    }

    @PostMapping("/save")
    public ResponseEntity<RevisionSaveResponse> save(
            @Valid @RequestBody RevisionSaveRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(revisionService.save(request, principal));
    }

    @GetMapping("/history")
    public RevisionHistoryResponse history(@AuthenticationPrincipal UserPrincipal principal) {
        return revisionService.history(principal);
    }
}
