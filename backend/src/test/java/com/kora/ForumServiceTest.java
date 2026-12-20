package com.kora;

import com.kora.dto.ForumDtos.CreateReplyRequest;
import com.kora.dto.ForumDtos.LikeToggleResponse;
import com.kora.exception.ApiException;
import com.kora.model.Course;
import com.kora.model.ForumThread;
import com.kora.model.Reply;
import com.kora.model.Role;
import com.kora.model.ThreadLike;
import com.kora.model.User;
import com.kora.repository.CourseRepository;
import com.kora.repository.ForumThreadRepository;
import com.kora.repository.ReplyLikeRepository;
import com.kora.repository.ReplyRepository;
import com.kora.repository.ThreadLikeRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import com.kora.service.ForumService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ForumServiceTest {

    @Mock private ForumThreadRepository threadRepository;
    @Mock private ReplyRepository replyRepository;
    @Mock private ThreadLikeRepository threadLikeRepository;
    @Mock private ReplyLikeRepository replyLikeRepository;
    @Mock private CourseRepository courseRepository;
    @Mock private UserRepository userRepository;

    private ForumService forumService;
    private User author;
    private User courseTeacher;
    private User outsider;
    private Course course;
    private ForumThread thread;

    @BeforeEach
    void setUp() {
        forumService = new ForumService(
                threadRepository, replyRepository, threadLikeRepository,
                replyLikeRepository, courseRepository, userRepository);

        courseTeacher = new User();
        courseTeacher.setId(UUID.randomUUID());
        courseTeacher.setRole(Role.TEACHER);
        courseTeacher.setName("Course Teacher");

        author = new User();
        author.setId(UUID.randomUUID());
        author.setRole(Role.STUDENT);
        author.setName("Thread Author");

        outsider = new User();
        outsider.setId(UUID.randomUUID());
        outsider.setRole(Role.STUDENT);
        outsider.setName("Outsider");

        course = new Course();
        course.setId(UUID.randomUUID());
        course.setCreatedBy(courseTeacher);
        course.setTitle("Backend 101");

        thread = new ForumThread();
        thread.setId(UUID.randomUUID());
        thread.setAuthor(author);
        thread.setCourse(course);
        thread.setTitle("Question");
        thread.setBody("Body");
    }

    @Test
    void authorAndCourseTeacherCanDeleteThreadButOutsiderCannot() {
        when(threadRepository.findByIdWithAuthorAndCourse(thread.getId())).thenReturn(Optional.of(thread));

        assertThatThrownBy(() -> forumService.deleteThread(thread.getId(), UserPrincipal.from(outsider)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("author");

        forumService.deleteThread(thread.getId(), UserPrincipal.from(courseTeacher));
        verify(threadRepository).delete(thread);
    }

    @Test
    void rejectsNestedReplyFromDifferentThread() {
        ForumThread otherThread = new ForumThread();
        otherThread.setId(UUID.randomUUID());

        Reply foreignParent = new Reply();
        foreignParent.setId(UUID.randomUUID());
        foreignParent.setThread(otherThread);

        when(threadRepository.findById(thread.getId())).thenReturn(Optional.of(thread));
        when(userRepository.findById(author.getId())).thenReturn(Optional.of(author));
        when(replyRepository.findByIdWithThread(foreignParent.getId())).thenReturn(Optional.of(foreignParent));

        assertThatThrownBy(() -> forumService.createReply(
                thread.getId(),
                new CreateReplyRequest("Nested attempt", foreignParent.getId()),
                UserPrincipal.from(author)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("belong");
    }

    @Test
    void togglesThreadLikeIdempotently() {
        when(threadRepository.findById(thread.getId())).thenReturn(Optional.of(thread));
        when(userRepository.findById(outsider.getId())).thenReturn(Optional.of(outsider));
        when(threadLikeRepository.existsByUserIdAndThreadId(outsider.getId(), thread.getId())).thenReturn(false);
        when(threadLikeRepository.countByThreadId(thread.getId())).thenReturn(1L);

        LikeToggleResponse res = forumService.likeThread(thread.getId(), UserPrincipal.from(outsider));
        assertThat(res.isLiked()).isTrue();
        assertThat(res.likesCount()).isEqualTo(1L);
        verify(threadLikeRepository).save(any(ThreadLike.class));
    }
}
