package com.kora.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 120) String name,
            @NotBlank @Email @Size(max = 255) String email,
            @NotBlank @Size(min = 6, max = 128) String password) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password) {}

    public record OAuthSyncRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Email @Size(max = 255) String email,
            String image,
            @NotBlank @Size(max = 50) String provider,
            @NotBlank @Size(max = 255) String providerAccountId) {}

    public record AuthResponse(String token, UserDto user) {}

    public record UpdateProfileRequest(
            @NotBlank @Size(min = 2, max = 120) String name) {}

    public record UpdateRoleRequest(
            @NotBlank @Pattern(regexp = "STUDENT|TEACHER", message = "Role must be STUDENT or TEACHER") String role) {}

    public record UserStatsDto(
            int totalPoints,
            int level,
            int currentStreak,
            int longestStreak,
            long enrollmentsCount,
            long coursesCreatedCount) {}
}
