package com.kora.controller;

import com.kora.dto.AuthDtos.AuthResponse;
import com.kora.dto.AuthDtos.LoginRequest;
import com.kora.dto.AuthDtos.OAuthSyncRequest;
import com.kora.dto.AuthDtos.RegisterRequest;
import com.kora.dto.UserDto;
import com.kora.exception.ApiException;
import com.kora.security.UserPrincipal;
import com.kora.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(req));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }

    @PostMapping("/oauth-sync")
    public AuthResponse oauthSync(
            @RequestHeader(value = "X-Internal-Secret", required = false) String internalSecret,
            @Valid @RequestBody OAuthSyncRequest req) {
        return authService.oauthSync(internalSecret, req);
    }

    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            throw ApiException.unauthorized("Authentication required");
        }
        return authService.me(principal.getId());
    }
}
