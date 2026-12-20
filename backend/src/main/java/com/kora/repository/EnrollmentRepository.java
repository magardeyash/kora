package com.kora.repository;

import com.kora.model.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EnrollmentRepository extends JpaRepository<Enrollment, UUID> {
    Optional<Enrollment> findByUserIdAndCourseId(UUID userId, UUID courseId);
    boolean existsByUserIdAndCourseId(UUID userId, UUID courseId);
    long countByCourseId(UUID courseId);
    long countByUserId(UUID userId);
    List<Enrollment> findByUserIdOrderByCreatedAtDesc(UUID userId);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.course c JOIN FETCH c.createdBy WHERE e.user.id = :userId ORDER BY e.createdAt DESC")
    List<Enrollment> findByUserIdWithCourseAndCreator(@Param("userId") UUID userId);

    @Query("SELECT e FROM Enrollment e JOIN FETCH e.user u JOIN FETCH e.course c WHERE c.id IN :courseIds")
    List<Enrollment> findByCourseIdInWithUserAndCourse(@Param("courseIds") Collection<UUID> courseIds);
}
