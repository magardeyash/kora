package com.kora.repository;

import com.kora.model.Achievement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface AchievementRepository extends JpaRepository<Achievement, UUID> {
    List<Achievement> findByUserIdOrderByCreatedAtDesc(UUID userId);
    boolean existsByUserIdAndType(UUID userId, String type);
}
