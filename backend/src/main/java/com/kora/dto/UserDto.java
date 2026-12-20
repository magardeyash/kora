package com.kora.dto;

import com.kora.model.Role;
import com.kora.model.User;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record UserDto(
        UUID id,
        String name,
        String email,
        String image,
        Role role,
        int totalPoints,
        int level,
        int currentStreak,
        int longestStreak,
        LocalDate lastActivityDate,
        Instant createdAt) {

    public static UserDto from(User u) {
        return new UserDto(
                u.getId(),
                u.getName(),
                u.getEmail(),
                u.getImage(),
                u.getRole(),
                u.getTotalPoints(),
                u.getLevel(),
                u.getCurrentStreak(),
                u.getLongestStreak(),
                u.getLastActivityDate(),
                u.getCreatedAt());
    }
}
