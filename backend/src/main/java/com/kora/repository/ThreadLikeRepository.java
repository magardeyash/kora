package com.kora.repository;

import com.kora.model.ThreadLike;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ThreadLikeRepository extends JpaRepository<ThreadLike, UUID> {
    long countByThreadId(UUID threadId);
    boolean existsByUserIdAndThreadId(UUID userId, UUID threadId);
    Optional<ThreadLike> findByUserIdAndThreadId(UUID userId, UUID threadId);
}
