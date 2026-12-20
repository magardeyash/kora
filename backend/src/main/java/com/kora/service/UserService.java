package com.kora.service;

import com.kora.dto.AuthDtos.AuthResponse;
import com.kora.dto.AuthDtos.UpdateProfileRequest;
import com.kora.dto.AuthDtos.UpdateRoleRequest;
import com.kora.dto.AuthDtos.UserStatsDto;
import com.kora.dto.UserDto;
import com.kora.exception.ApiException;
import com.kora.model.Role;
import com.kora.model.User;
import com.kora.repository.CourseRepository;
import com.kora.repository.EnrollmentRepository;
import com.kora.repository.UserRepository;
import com.kora.security.JwtTokenProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class UserService {
    private final UserRepository userRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final CourseRepository courseRepository;
    private final JwtTokenProvider jwtTokenProvider;

    public UserService(
            UserRepository userRepository,
            EnrollmentRepository enrollmentRepository,
            CourseRepository courseRepository,
            JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.courseRepository = courseRepository;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Transactional(readOnly = true)
    public UserDto getProfile(UUID userId) {
        return UserDto.from(findUser(userId));
    }

    @Transactional
    public UserDto updateProfile(UUID userId, UpdateProfileRequest req) {
        User user = findUser(userId);
        user.setName(req.name().trim());
        user = userRepository.save(user);
        return UserDto.from(user);
    }

    @Transactional
    public AuthResponse updateRole(UUID userId, UpdateRoleRequest req) {
        User user = findUser(userId);
        if (user.getRole() != null) {
            throw ApiException.conflict("Role has already been assigned and cannot be changed");
        }
        Role parsedRole;
        try {
            parsedRole = Role.valueOf(req.role().trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Role must be STUDENT or TEACHER");
        }
        user.setRole(parsedRole);
        user = userRepository.save(user);
        String freshToken = jwtTokenProvider.generateToken(user);
        return new AuthResponse(freshToken, UserDto.from(user));
    }

    @Transactional(readOnly = true)
    public UserStatsDto getStats(UUID userId) {
        User user = findUser(userId);
        long enrollmentsCount = enrollmentRepository.countByUserId(userId);
        long coursesCreatedCount = courseRepository.findByCreatedByIdWithCreator(userId).size();
        return new UserStatsDto(
                user.getTotalPoints(),
                user.getLevel(),
                user.getCurrentStreak(),
                user.getLongestStreak(),
                enrollmentsCount,
                coursesCreatedCount);
    }

    private User findUser(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> ApiException.notFound("User not found"));
    }
}
