package com.kora.repository;

import com.kora.model.RevisionStreak;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface RevisionStreakRepository extends JpaRepository<RevisionStreak, UUID> {
    Optional<RevisionStreak> findByUserId(UUID userId);
}
