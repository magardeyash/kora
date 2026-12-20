package com.kora.controller;

import com.kora.dto.AnnouncementDtos.AnnouncementDto;
import com.kora.dto.AnnouncementDtos.AnnouncementLikeResponse;
import com.kora.dto.AnnouncementDtos.CreateAnnouncementRequest;
import com.kora.dto.AnnouncementDtos.UpdateAnnouncementRequest;
import com.kora.security.UserPrincipal;
import com.kora.service.AnnouncementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/announcements")
public class AnnouncementController {
    private final AnnouncementService service;

    public AnnouncementController(AnnouncementService service) {
        this.service = service;
    }

    @GetMapping
    public List<AnnouncementDto> findAll(@AuthenticationPrincipal UserPrincipal principal) {
        return service.listAnnouncements(principal);
    }

    @PostMapping
    public ResponseEntity<AnnouncementDto> publish(
            @Valid @RequestBody CreateAnnouncementRequest payload,
            @AuthenticationPrincipal UserPrincipal principal) {
        AnnouncementDto created = service.createAnnouncement(payload, principal);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public AnnouncementDto revise(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateAnnouncementRequest payload,
            @AuthenticationPrincipal UserPrincipal principal) {
        return service.updateAnnouncement(id, payload, principal);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> remove(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        service.deleteAnnouncement(id, principal);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/like")
    public AnnouncementLikeResponse addLike(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return service.likeAnnouncement(id, principal);
    }

    @DeleteMapping("/{id}/like")
    public AnnouncementLikeResponse removeLike(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return service.unlikeAnnouncement(id, principal);
    }
}
