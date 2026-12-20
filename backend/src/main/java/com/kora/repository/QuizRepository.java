package com.kora.repository;

import com.kora.model.Quiz;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface QuizRepository extends JpaRepository<Quiz, UUID> {
    @Query("SELECT q FROM Quiz q JOIN FETCH q.createdBy WHERE q.isPublic = true ORDER BY q.createdAt DESC")
    List<Quiz> findAllPublicWithCreator();

    @Query("SELECT q FROM Quiz q JOIN FETCH q.createdBy WHERE q.createdBy.id = :userId ORDER BY q.createdAt DESC")
    List<Quiz> findByCreatedByIdWithCreator(@Param("userId") UUID userId);

    @Query("SELECT q FROM Quiz q JOIN FETCH q.createdBy WHERE q.id = :id")
    Optional<Quiz> findByIdWithCreator(@Param("id") UUID id);

    boolean existsByTitleIgnoreCase(String title);
}
