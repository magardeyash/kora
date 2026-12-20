package com.kora.config;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

@Component
@Profile("prod")
public class ProdStartupValidator {
    private final String datasourceUrl;
    private final String jwtSecret;
    private final String internalApiSecret;

    public ProdStartupValidator(
            @Value("${spring.datasource.url:}") String datasourceUrl,
            @Value("${kora.jwt.secret:}") String jwtSecret,
            @Value("${kora.internal-api-secret:}") String internalApiSecret) {
        this.datasourceUrl = datasourceUrl;
        this.jwtSecret = jwtSecret;
        this.internalApiSecret = internalApiSecret;
    }

    @PostConstruct
    public void validate() {
        if (datasourceUrl == null || datasourceUrl.isBlank()) {
            throw new IllegalStateException("SPRING_DATASOURCE_URL must be configured in prod");
        }
        if (jwtSecret == null || jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET must be at least 32 bytes in prod");
        }
        if (internalApiSecret == null || internalApiSecret.isBlank()) {
            throw new IllegalStateException("INTERNAL_API_SECRET must be configured in prod");
        }
    }
}
