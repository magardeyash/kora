package com.kora.controller;

import com.kora.dto.LearningDtos.EnrollRequest;
import com.kora.dto.LearningDtos.EnrollmentDto;
import com.kora.security.UserPrincipal;
import com.kora.service.EnrollmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/enrollments")
public class EnrollmentController {
    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @GetMapping
    public List<EnrollmentDto> list(@AuthenticationPrincipal UserPrincipal principal) {
        return enrollmentService.listMyEnrollments(principal);
    }

    @PostMapping
    public ResponseEntity<EnrollmentDto> enroll(
            @Valid @RequestBody EnrollRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        EnrollmentDto dto = enrollmentService.enroll(req.courseId(), principal);
        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }
}
