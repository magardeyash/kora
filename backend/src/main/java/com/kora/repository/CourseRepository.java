package com.kora.repository;

import com.kora.model.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface CourseRepository extends JpaRepository<Course, UUID>, JpaSpecificationExecutor<Course> {
    @Query("SELECT c FROM Course c JOIN FETCH c.createdBy WHERE c.createdBy.id = :teacherId ORDER BY c.createdAt DESC")
    List<Course> findByCreatedByIdWithCreator(@Param("teacherId") UUID teacherId);

    @Query("SELECT c FROM Course c JOIN FETCH c.createdBy WHERE c.status = 'published' ORDER BY c.createdAt DESC")
    List<Course> findAllPublishedWithCreator();

    @Query("SELECT c FROM Course c JOIN FETCH c.createdBy WHERE c.id = :id")
    java.util.Optional<Course> findByIdWithCreator(@Param("id") UUID id);
}
