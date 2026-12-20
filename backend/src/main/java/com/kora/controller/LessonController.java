package com.kora.controller;

import com.kora.dto.CourseDtos.CreateLessonRequest;
import com.kora.dto.CourseDtos.LessonDto;
import com.kora.dto.CourseDtos.UpdateLessonRequest;
import com.kora.security.UserPrincipal;
import com.kora.service.LessonService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/lessons")
public class LessonController {
    private final LessonService lessonService;

    public LessonController(LessonService lessonService) {
        this.lessonService = lessonService;
    }

    @GetMapping
    public List<LessonDto> listByCourse(
            @RequestParam UUID courseId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return lessonService.listByCourse(courseId, principal);
    }

    @GetMapping("/{id}")
    public LessonDto getById(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return lessonService.getById(id, principal);
    }

    @PostMapping
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<LessonDto> create(
            @Valid @RequestBody CreateLessonRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED).body(lessonService.create(req, principal));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('TEACHER')")
    public LessonDto update(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateLessonRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return lessonService.update(id, req, principal);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('TEACHER')")
    public Map<String, Boolean> delete(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        lessonService.delete(id, principal);
        return Map.of("deleted", true);
    }
}
