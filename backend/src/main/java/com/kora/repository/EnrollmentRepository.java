package com.kora.repository;

import com.kora.model.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EnrollmentRepository extends JpaRepository<Enrollment, UUID> {
    Optional<Enrollment> findByUserIdAndCourseId(UUID userId, UUID courseId);
    boolean existsByUserIdAndCourseId(UUID userId, UUID courseId);
    long countByCourseId(UUID courseId);
    long countByUserId(UUID userId);
    List<Enrollment> findByUserIdOrderByCreatedAtDesc(UUID userId);
}
