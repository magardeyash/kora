package com.kora.controller;

import com.kora.dto.CourseDtos.CourseDto;
import com.kora.dto.CourseDtos.CreateCourseRequest;
import com.kora.dto.CourseDtos.UpdateCourseRequest;
import com.kora.security.UserPrincipal;
import com.kora.service.CourseService;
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
@RequestMapping("/api/courses")
public class CourseController {
    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    @GetMapping("/public")
    public List<CourseDto> listPublic(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String priceType,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String level) {
        return courseService.listPublic(q, priceType, sort, category, level);
    }

    @GetMapping
    public List<CourseDto> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "false") boolean teacher) {
        return courseService.listForUser(principal, teacher);
    }

    @GetMapping("/{id}")
    public CourseDto getById(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return courseService.getById(id, principal);
    }

    @PostMapping
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<CourseDto> create(
            @Valid @RequestBody CreateCourseRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED).body(courseService.create(req, principal));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('TEACHER')")
    public CourseDto update(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateCourseRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return courseService.update(id, req, principal);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('TEACHER')")
    public Map<String, Boolean> delete(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        courseService.delete(id, principal);
        return Map.of("deleted", true);
    }
}
