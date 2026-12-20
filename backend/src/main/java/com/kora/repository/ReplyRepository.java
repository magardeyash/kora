package com.kora.repository;

import com.kora.model.Reply;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface ReplyRepository extends JpaRepository<Reply, UUID> {
    long countByThreadId(UUID threadId);

    @Query("SELECT MAX(r.createdAt) FROM Reply r WHERE r.thread.id = :threadId")
    Optional<Instant> findLastActivityByThreadId(@Param("threadId") UUID threadId);

    @Query(value = "SELECT r FROM Reply r JOIN FETCH r.author LEFT JOIN FETCH r.parentReply WHERE r.thread.id = :threadId ORDER BY r.createdAt ASC",
            countQuery = "SELECT COUNT(r) FROM Reply r WHERE r.thread.id = :threadId")
    Page<Reply> findByThreadIdWithAuthor(@Param("threadId") UUID threadId, Pageable pageable);

    @Query("SELECT r FROM Reply r JOIN FETCH r.thread WHERE r.id = :id")
    Optional<Reply> findByIdWithThread(@Param("id") UUID id);
}
