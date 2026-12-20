package com.kora.repository;

import com.kora.model.RevisionSession;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface RevisionSessionRepository extends JpaRepository<RevisionSession, UUID> {
    @Query("SELECT r FROM RevisionSession r LEFT JOIN FETCH r.course WHERE r.user.id = :userId ORDER BY r.createdAt DESC")
    List<RevisionSession> findRecentByUserId(@Param("userId") UUID userId, Pageable pageable);
}
