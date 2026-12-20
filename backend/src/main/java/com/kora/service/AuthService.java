package com.kora.service;

import com.kora.dto.AuthDtos.AuthResponse;
import com.kora.dto.AuthDtos.LoginRequest;
import com.kora.dto.AuthDtos.OAuthSyncRequest;
import com.kora.dto.AuthDtos.RegisterRequest;
import com.kora.dto.UserDto;
import com.kora.exception.ApiException;
import com.kora.model.Account;
import com.kora.model.User;
import com.kora.repository.AccountRepository;
import com.kora.repository.UserRepository;
import com.kora.security.JwtTokenProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final String internalApiSecret;

    public AuthService(
            UserRepository userRepository,
            AccountRepository accountRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider,
            @Value("${kora.internal-api-secret:}") String internalApiSecret) {
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.internalApiSecret = internalApiSecret;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists");
        }

        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(email);
        user.setRole(null); // Assigned during onboarding
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user = userRepository.save(user);

        String token = jwtTokenProvider.generateToken(user);
        return new AuthResponse(token, UserDto.from(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password"));

        if (user.getPasswordHash() == null || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password");
        }

        String token = jwtTokenProvider.generateToken(user);
        return new AuthResponse(token, UserDto.from(user));
    }

    @Transactional
    public AuthResponse oauthSync(String providedSecret, OAuthSyncRequest req) {
        if (internalApiSecret == null || internalApiSecret.isBlank() || providedSecret == null) {
            throw ApiException.unauthorized("Invalid internal secret");
        }
        boolean matches = MessageDigest.isEqual(
                internalApiSecret.getBytes(StandardCharsets.UTF_8),
                providedSecret.getBytes(StandardCharsets.UTF_8));
        if (!matches) {
            throw ApiException.unauthorized("Invalid internal secret");
        }

        String provider = req.provider().trim().toLowerCase();
        String providerAccountId = req.providerAccountId().trim();
        String email = req.email().trim().toLowerCase();

        Optional<Account> existingAccount = accountRepository.findByProviderAndProviderAccountId(provider, providerAccountId);
        User user;
        if (existingAccount.isPresent()) {
            user = existingAccount.get().getUser();
            if (req.image() != null && !req.image().isBlank()) {
                user.setImage(req.image());
            }
            user = userRepository.save(user);
        } else {
            user = userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
                User created = new User();
                created.setName(req.name().trim());
                created.setEmail(email);
                created.setImage(req.image());
                created.setEmailVerified(Instant.now());
                created.setRole(null);
                return userRepository.save(created);
            });
            Account account = new Account();
            account.setUser(user);
            account.setProvider(provider);
            account.setProviderAccountId(providerAccountId);
            accountRepository.save(account);
        }

        String token = jwtTokenProvider.generateToken(user);
        return new AuthResponse(token, UserDto.from(user));
    }

    @Transactional(readOnly = true)
    public UserDto me(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("User not found"));
        return UserDto.from(user);
    }
}
