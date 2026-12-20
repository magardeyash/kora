package com.kora.repository;

import com.kora.model.QuizAttempt;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, UUID> {
    boolean existsByUserIdAndQuizId(UUID userId, UUID quizId);
    long countByUserId(UUID userId);

    @Query("SELECT a FROM QuizAttempt a JOIN FETCH a.quiz WHERE a.user.id = :userId AND a.quiz.id = :quizId ORDER BY a.createdAt DESC")
    List<QuizAttempt> findByUserIdAndQuizIdOrderByCreatedAtDesc(
            @Param("userId") UUID userId, @Param("quizId") UUID quizId, Pageable pageable);

    @Query("SELECT a FROM QuizAttempt a JOIN FETCH a.quiz q JOIN FETCH q.createdBy WHERE a.user.id = :userId ORDER BY a.createdAt DESC")
    List<QuizAttempt> findByUserIdWithQuizOrderByCreatedAtDesc(@Param("userId") UUID userId, Pageable pageable);

    @Query("SELECT a FROM QuizAttempt a JOIN FETCH a.user WHERE a.quiz.id = :quizId ORDER BY a.score DESC, a.timeSpent ASC, a.createdAt ASC")
    List<QuizAttempt> findByQuizIdWithUserForLeaderboard(@Param("quizId") UUID quizId);
}
