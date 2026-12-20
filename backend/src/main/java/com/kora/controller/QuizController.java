package com.kora.controller;

import com.kora.dto.QuizDtos.CreateQuizRequest;
import com.kora.dto.QuizDtos.QuizAttemptDto;
import com.kora.dto.QuizDtos.QuizDetailDto;
import com.kora.dto.QuizDtos.QuizLeaderboardEntryDto;
import com.kora.dto.QuizDtos.QuizSummaryDto;
import com.kora.dto.QuizDtos.SubmitQuizAttemptRequest;
import com.kora.dto.QuizDtos.SubmitQuizAttemptResponse;
import com.kora.security.UserPrincipal;
import com.kora.service.QuizService;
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
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/quiz")
public class QuizController {
    private final QuizService quizService;

    public QuizController(QuizService quizService) {
        this.quizService = quizService;
    }

    @GetMapping("/public")
    public List<QuizSummaryDto> getPublicQuizzes() {
        return quizService.getPublicQuizzes();
    }

    @GetMapping("/my")
    public List<QuizSummaryDto> getMyQuizzes(@AuthenticationPrincipal UserPrincipal principal) {
        return quizService.getMyQuizzes(principal);
    }

    @GetMapping("/attempts")
    public List<QuizAttemptDto> getMyAttempts(@AuthenticationPrincipal UserPrincipal principal) {
        return quizService.getMyAttempts(principal);
    }

    @GetMapping("/{id}")
    public QuizDetailDto getQuizById(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return quizService.getQuizById(id, principal);
    }

    @PostMapping
    public ResponseEntity<QuizDetailDto> createQuiz(
            @Valid @RequestBody CreateQuizRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        QuizDetailDto created = quizService.createQuiz(request, principal);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteQuiz(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        quizService.deleteQuiz(id, principal);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/attempt")
    public ResponseEntity<SubmitQuizAttemptResponse> submitAttempt(
            @PathVariable UUID id,
            @Valid @RequestBody SubmitQuizAttemptRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(quizService.submitAttempt(id, request, principal));
    }

    @GetMapping("/{id}/attempt")
    public List<QuizAttemptDto> getMyQuizAttempts(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return quizService.getMyAttemptsForQuiz(id, principal);
    }

    @GetMapping("/{id}/leaderboard")
    public List<QuizLeaderboardEntryDto> getLeaderboard(@PathVariable UUID id) {
        return quizService.getLeaderboard(id);
    }
}
