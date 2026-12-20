package com.kora.repository;

import com.kora.model.LearningSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface LearningSessionRepository extends JpaRepository<LearningSession, UUID> {
    List<LearningSession> findByUserIdAndSessionDateBetweenOrderBySessionDateAsc(
            UUID userId, LocalDate startDate, LocalDate endDate);

    @Query("SELECT COALESCE(SUM(s.duration), 0) FROM LearningSession s WHERE s.user.id = :userId")
    long sumDurationByUserId(@Param("userId") UUID userId);
}
