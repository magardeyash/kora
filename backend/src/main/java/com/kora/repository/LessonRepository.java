package com.kora.repository;

import com.kora.model.Lesson;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LessonRepository extends JpaRepository<Lesson, UUID> {
    List<Lesson> findByCourseIdOrderBySortOrderAscCreatedAtAsc(UUID courseId);

    List<Lesson> findByCourseIdIn(Collection<UUID> courseIds);

    long countByCourseId(UUID courseId);

    @Query("SELECT l FROM Lesson l JOIN FETCH l.course c JOIN FETCH c.createdBy WHERE l.id = :id")
    Optional<Lesson> findByIdWithCourseAndCreator(@Param("id") UUID id);
}
