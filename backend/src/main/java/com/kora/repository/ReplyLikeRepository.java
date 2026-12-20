package com.kora.repository;

import com.kora.model.ReplyLike;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ReplyLikeRepository extends JpaRepository<ReplyLike, UUID> {
    long countByReplyId(UUID replyId);
    boolean existsByUserIdAndReplyId(UUID userId, UUID replyId);
    Optional<ReplyLike> findByUserIdAndReplyId(UUID userId, UUID replyId);
}
