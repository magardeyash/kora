package com.kora.controller;

import com.kora.dto.LearningDtos.GamificationActionRequest;
import com.kora.dto.LearningDtos.GamificationStatsResponse;
import com.kora.dto.LearningDtos.LeaderboardEntryDto;
import com.kora.security.UserPrincipal;
import com.kora.service.GamificationService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/gamification")
public class GamificationController {
    private final GamificationService gamificationService;

    public GamificationController(GamificationService gamificationService) {
        this.gamificationService = gamificationService;
    }

    @GetMapping("/stats")
    public GamificationStatsResponse stats(@AuthenticationPrincipal UserPrincipal principal) {
        return gamificationService.getStats(principal);
    }

    @PostMapping("/stats")
    public GamificationStatsResponse action(
            @Valid @RequestBody GamificationActionRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return gamificationService.performAction(principal, req.action());
    }

    @GetMapping("/leaderboard")
    public List<LeaderboardEntryDto> leaderboard(@RequestParam(defaultValue = "20") int limit) {
        return gamificationService.getLeaderboard(limit);
    }
}
