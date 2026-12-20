package com.kora.repository;

import com.kora.model.Announcement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AnnouncementRepository extends JpaRepository<Announcement, UUID> {
    @Query("SELECT a FROM Announcement a JOIN FETCH a.author LEFT JOIN FETCH a.course WHERE a.id = :id")
    Optional<Announcement> findByIdWithAuthorAndCourse(@Param("id") UUID id);

    @Query("SELECT a FROM Announcement a JOIN FETCH a.author LEFT JOIN FETCH a.course WHERE a.isPublic = true ORDER BY a.createdAt DESC")
    List<Announcement> findAllPublicWithAuthorAndCourse();

    @Query("SELECT a FROM Announcement a JOIN FETCH a.author LEFT JOIN FETCH a.course WHERE a.author.id = :authorId ORDER BY a.createdAt DESC")
    List<Announcement> findByAuthorIdWithAuthorAndCourse(@Param("authorId") UUID authorId);

    @Query("SELECT a FROM Announcement a JOIN FETCH a.author LEFT JOIN FETCH a.course WHERE a.isPublic = true OR (a.course IS NOT NULL AND a.course.id IN :courseIds) ORDER BY a.createdAt DESC")
    List<Announcement> findPublicOrInCoursesWithAuthorAndCourse(@Param("courseIds") Collection<UUID> courseIds);

    boolean existsByTitleIgnoreCase(String title);
}
