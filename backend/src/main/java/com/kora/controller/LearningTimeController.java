package com.kora.controller;

import com.kora.dto.LearningDtos.LearningTimeRequest;
import com.kora.dto.LearningDtos.LearningTimeStatsResponse;
import com.kora.exception.ApiException;
import com.kora.security.UserPrincipal;
import com.kora.service.LearningTimeService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/learning-time")
public class LearningTimeController {
    private final LearningTimeService learningTimeService;

    public LearningTimeController(LearningTimeService learningTimeService) {
        this.learningTimeService = learningTimeService;
    }

    @GetMapping
    public LearningTimeStatsResponse stats(
            @RequestParam(defaultValue = "7") int days,
            @AuthenticationPrincipal UserPrincipal principal) {
        return learningTimeService.getStats(principal, days);
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Boolean>> recordJson(
            @Valid @RequestBody LearningTimeRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        learningTimeService.record(req.lessonId(), req.courseId(), req.duration(), principal);
        return ResponseEntity.ok(Map.of("ok", true));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Boolean>> recordForm(
            @RequestParam("lessonId") String lessonIdStr,
            @RequestParam(value = "courseId", required = false) String courseIdStr,
            @RequestParam("duration") String durationStr,
            @AuthenticationPrincipal UserPrincipal principal) {
        try {
            UUID lessonId = UUID.fromString(lessonIdStr.trim());
            UUID courseId = (courseIdStr == null || courseIdStr.isBlank()) ? null : UUID.fromString(courseIdStr.trim());
            int duration = Integer.parseInt(durationStr.trim());
            learningTimeService.record(lessonId, courseId, duration, principal);
            return ResponseEntity.ok(Map.of("ok", true));
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Invalid learning-time form payload");
        }
    }
}
