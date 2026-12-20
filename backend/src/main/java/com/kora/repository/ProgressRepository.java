package com.kora.repository;

import com.kora.model.Progress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProgressRepository extends JpaRepository<Progress, UUID> {
    Optional<Progress> findByUserIdAndLessonId(UUID userId, UUID lessonId);

    @Query("SELECT p FROM Progress p JOIN FETCH p.lesson l JOIN FETCH l.course WHERE p.user.id = :userId")
    List<Progress> findByUserIdWithLessonAndCourse(@Param("userId") UUID userId);

    @Query("SELECT p FROM Progress p JOIN FETCH p.lesson l WHERE p.user.id = :userId AND l.course.id = :courseId")
    List<Progress> findByUserIdAndCourseId(@Param("userId") UUID userId, @Param("courseId") UUID courseId);

    long countByUserIdAndPercent(UUID userId, int percent);

    @Query("SELECT COUNT(p) FROM Progress p WHERE p.user.id = :userId AND p.lesson.course.id = :courseId AND p.percent = 100")
    long countCompletedLessonsInCourse(@Param("userId") UUID userId, @Param("courseId") UUID courseId);

    @Query("SELECT COALESCE(SUM(p.timeSpent), 0) FROM Progress p WHERE p.user.id = :userId")
    long sumTimeSpentByUserId(@Param("userId") UUID userId);

    @Query("SELECT p FROM Progress p JOIN FETCH p.lesson l WHERE l.course.id IN :courseIds")
    List<Progress> findByCourseIdIn(@Param("courseIds") Collection<UUID> courseIds);
}
