package com.kora.controller;

import com.kora.dto.AuthDtos.AuthResponse;
import com.kora.dto.AuthDtos.UpdateProfileRequest;
import com.kora.dto.AuthDtos.UpdateRoleRequest;
import com.kora.dto.AuthDtos.UserStatsDto;
import com.kora.dto.UserDto;
import com.kora.security.UserPrincipal;
import com.kora.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/user")
public class UserController {
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/profile")
    public UserDto getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        return userService.getProfile(principal.getId());
    }

    @PutMapping("/profile")
    public UserDto updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest req) {
        return userService.updateProfile(principal.getId(), req);
    }

    @PutMapping("/role")
    public AuthResponse updateRole(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody UpdateRoleRequest req) {
        return userService.updateRole(principal.getId(), req);
    }

    @GetMapping("/stats")
    public UserStatsDto getStats(@AuthenticationPrincipal UserPrincipal principal) {
        return userService.getStats(principal.getId());
    }
}
