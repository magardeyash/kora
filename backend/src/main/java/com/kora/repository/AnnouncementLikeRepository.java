package com.kora.repository;

import com.kora.model.AnnouncementLike;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface AnnouncementLikeRepository extends JpaRepository<AnnouncementLike, UUID> {
    long countByAnnouncementId(UUID announcementId);
    boolean existsByUserIdAndAnnouncementId(UUID userId, UUID announcementId);
    Optional<AnnouncementLike> findByUserIdAndAnnouncementId(UUID userId, UUID announcementId);
}
