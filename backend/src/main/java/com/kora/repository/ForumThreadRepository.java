package com.kora.repository;

import com.kora.model.ForumThread;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ForumThreadRepository extends JpaRepository<ForumThread, UUID> {
    @Query("SELECT t FROM ForumThread t JOIN FETCH t.author LEFT JOIN FETCH t.course c LEFT JOIN FETCH c.createdBy WHERE t.id = :id")
    Optional<ForumThread> findByIdWithAuthorAndCourse(@Param("id") UUID id);

    @Query(value = "SELECT t FROM ForumThread t JOIN FETCH t.author LEFT JOIN FETCH t.course WHERE " +
            "(:courseId IS NULL OR t.course.id = :courseId) AND " +
            "(:q IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :q, '%')) OR LOWER(t.body) LIKE LOWER(CONCAT('%', :q, '%'))) " +
            "ORDER BY t.updatedAt DESC",
            countQuery = "SELECT COUNT(t) FROM ForumThread t WHERE " +
                    "(:courseId IS NULL OR t.course.id = :courseId) AND " +
                    "(:q IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :q, '%')) OR LOWER(t.body) LIKE LOWER(CONCAT('%', :q, '%')))")
    Page<ForumThread> searchThreads(@Param("courseId") UUID courseId, @Param("q") String q, Pageable pageable);

    boolean existsByTitleIgnoreCase(String title);

    @Query("SELECT t FROM ForumThread t WHERE t.course.id IN :courseIds")
    List<ForumThread> findByCourseIdIn(@Param("courseIds") List<UUID> courseIds);
}
