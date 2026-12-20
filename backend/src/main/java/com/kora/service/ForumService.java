package com.kora.service;

import com.kora.dto.ForumDtos.AuthorDto;
import com.kora.dto.ForumDtos.CourseRefDto;
import com.kora.dto.ForumDtos.CreateReplyRequest;
import com.kora.dto.ForumDtos.CreateThreadRequest;
import com.kora.dto.ForumDtos.LikeToggleResponse;
import com.kora.dto.ForumDtos.PagedResponse;
import com.kora.dto.ForumDtos.ReplyDto;
import com.kora.dto.ForumDtos.ThreadDto;
import com.kora.exception.ApiException;
import com.kora.model.Course;
import com.kora.model.ForumThread;
import com.kora.model.Reply;
import com.kora.model.ReplyLike;
import com.kora.model.ThreadLike;
import com.kora.model.User;
import com.kora.repository.CourseRepository;
import com.kora.repository.ForumThreadRepository;
import com.kora.repository.ReplyLikeRepository;
import com.kora.repository.ReplyRepository;
import com.kora.repository.ThreadLikeRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class ForumService {
    private final ForumThreadRepository threadRepository;
    private final ReplyRepository replyRepository;
    private final ThreadLikeRepository threadLikeRepository;
    private final ReplyLikeRepository replyLikeRepository;
    private final CourseRepository courseRepository;
    private final UserRepository userRepository;

    public ForumService(
            ForumThreadRepository threadRepository,
            ReplyRepository replyRepository,
            ThreadLikeRepository threadLikeRepository,
            ReplyLikeRepository replyLikeRepository,
            CourseRepository courseRepository,
            UserRepository userRepository) {
        this.threadRepository = threadRepository;
        this.replyRepository = replyRepository;
        this.threadLikeRepository = threadLikeRepository;
        this.replyLikeRepository = replyLikeRepository;
        this.courseRepository = courseRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public PagedResponse<ThreadDto> listThreads(UUID courseId, String q, int page, int pageSize, UserPrincipal principal) {
        int safePage = Math.max(1, page);
        int safeSize = Math.max(1, Math.min(50, pageSize));
        String query = (q == null || q.isBlank()) ? null : q.trim();

        Page<ForumThread> result = threadRepository.searchThreads(courseId, query, PageRequest.of(safePage - 1, safeSize));
        UUID viewerId = principal != null ? principal.getId() : null;

        List<ThreadDto> items = result.getContent().stream()
                .map(t -> toThreadDto(t, viewerId))
                .toList();

        return new PagedResponse<>(
                items,
                safePage,
                safeSize,
                result.getTotalElements(),
                result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public ThreadDto getThread(UUID threadId, UserPrincipal principal) {
        ForumThread thread = threadRepository.findByIdWithAuthorAndCourse(threadId)
                .orElseThrow(() -> ApiException.notFound("Thread not found"));
        UUID viewerId = principal != null ? principal.getId() : null;
        return toThreadDto(thread, viewerId);
    }

    @Transactional
    public ThreadDto createThread(CreateThreadRequest req, UserPrincipal principal) {
        User author = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));

        Course course = null;
        if (req.courseId() != null) {
            course = courseRepository.findById(req.courseId())
                    .orElseThrow(() -> ApiException.notFound("Course not found"));
        }

        ForumThread thread = new ForumThread();
        thread.setTitle(req.title().trim());
        thread.setBody(req.body().trim());
        thread.setAuthor(author);
        thread.setCourse(course);
        thread = threadRepository.save(thread);

        return toThreadDto(thread, author.getId());
    }

    @Transactional
    public void deleteThread(UUID threadId, UserPrincipal principal) {
        ForumThread thread = threadRepository.findByIdWithAuthorAndCourse(threadId)
                .orElseThrow(() -> ApiException.notFound("Thread not found"));

        boolean isAuthor = thread.getAuthor().getId().equals(principal.getId());
        boolean isCourseTeacher = thread.getCourse() != null
                && thread.getCourse().getCreatedBy() != null
                && thread.getCourse().getCreatedBy().getId().equals(principal.getId());

        if (!isAuthor && !isCourseTeacher) {
            throw ApiException.forbidden("Only the thread author or course instructor can delete this thread");
        }

        threadRepository.delete(thread);
    }

    @Transactional
    public LikeToggleResponse likeThread(UUID threadId, UserPrincipal principal) {
        ForumThread thread = threadRepository.findById(threadId)
                .orElseThrow(() -> ApiException.notFound("Thread not found"));
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));

        if (!threadLikeRepository.existsByUserIdAndThreadId(user.getId(), threadId)) {
            ThreadLike like = new ThreadLike();
            like.setUser(user);
            like.setThread(thread);
            threadLikeRepository.save(like);
        }

        return new LikeToggleResponse(threadLikeRepository.countByThreadId(threadId), true);
    }

    @Transactional
    public LikeToggleResponse unlikeThread(UUID threadId, UserPrincipal principal) {
        if (!threadRepository.existsById(threadId)) {
            throw ApiException.notFound("Thread not found");
        }
        threadLikeRepository.findByUserIdAndThreadId(principal.getId(), threadId)
                .ifPresent(threadLikeRepository::delete);

        return new LikeToggleResponse(threadLikeRepository.countByThreadId(threadId), false);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ReplyDto> listReplies(UUID threadId, int page, int pageSize, UserPrincipal principal) {
        if (!threadRepository.existsById(threadId)) {
            throw ApiException.notFound("Thread not found");
        }
        int safePage = Math.max(1, page);
        int safeSize = Math.max(1, Math.min(100, pageSize));
        UUID viewerId = principal != null ? principal.getId() : null;

        Page<Reply> result = replyRepository.findByThreadIdWithAuthor(threadId, PageRequest.of(safePage - 1, safeSize));
        List<ReplyDto> items = result.getContent().stream()
                .map(r -> toReplyDto(r, viewerId))
                .toList();

        return new PagedResponse<>(
                items,
                safePage,
                safeSize,
                result.getTotalElements(),
                result.getTotalPages());
    }

    @Transactional
    public ReplyDto createReply(UUID threadId, CreateReplyRequest req, UserPrincipal principal) {
        ForumThread thread = threadRepository.findById(threadId)
                .orElseThrow(() -> ApiException.notFound("Thread not found"));
        User author = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));

        Reply parent = null;
        if (req.parentReplyId() != null) {
            parent = replyRepository.findByIdWithThread(req.parentReplyId())
                    .orElseThrow(() -> ApiException.notFound("Parent reply not found"));
            if (!parent.getThread().getId().equals(threadId)) {
                throw ApiException.badRequest("Parent reply does not belong to this thread");
            }
        }

        Reply reply = new Reply();
        reply.setThread(thread);
        reply.setAuthor(author);
        reply.setParentReply(parent);
        reply.setBody(req.body().trim());
        reply = replyRepository.save(reply);

        // Bump thread updated_at so active discussions float to the top
        thread.setUpdatedAt(Instant.now());
        threadRepository.save(thread);

        return toReplyDto(reply, author.getId());
    }

    @Transactional
    public LikeToggleResponse likeReply(UUID replyId, UserPrincipal principal) {
        Reply reply = replyRepository.findById(replyId)
                .orElseThrow(() -> ApiException.notFound("Reply not found"));
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));

        if (!replyLikeRepository.existsByUserIdAndReplyId(user.getId(), replyId)) {
            ReplyLike like = new ReplyLike();
            like.setUser(user);
            like.setReply(reply);
            replyLikeRepository.save(like);
        }

        return new LikeToggleResponse(replyLikeRepository.countByReplyId(replyId), true);
    }

    @Transactional
    public LikeToggleResponse unlikeReply(UUID replyId, UserPrincipal principal) {
        if (!replyRepository.existsById(replyId)) {
            throw ApiException.notFound("Reply not found");
        }
        replyLikeRepository.findByUserIdAndReplyId(principal.getId(), replyId)
                .ifPresent(replyLikeRepository::delete);

        return new LikeToggleResponse(replyLikeRepository.countByReplyId(replyId), false);
    }

    private ThreadDto toThreadDto(ForumThread t, UUID viewerId) {
        long replyCount = replyRepository.countByThreadId(t.getId());
        long likesCount = threadLikeRepository.countByThreadId(t.getId());
        boolean isLiked = viewerId != null && threadLikeRepository.existsByUserIdAndThreadId(viewerId, t.getId());
        Instant lastActivity = replyRepository.findLastActivityByThreadId(t.getId()).orElse(t.getUpdatedAt());

        AuthorDto author = new AuthorDto(
                t.getAuthor().getId(),
                t.getAuthor().getName(),
                t.getAuthor().getImage(),
                t.getAuthor().getRole() != null ? t.getAuthor().getRole().name() : null);

        CourseRefDto courseRef = t.getCourse() != null
                ? new CourseRefDto(t.getCourse().getId(), t.getCourse().getTitle())
                : null;

        return new ThreadDto(
                t.getId(),
                t.getTitle(),
                t.getBody(),
                author,
                courseRef,
                replyCount,
                likesCount,
                isLiked,
                lastActivity,
                t.getCreatedAt(),
                t.getUpdatedAt());
    }

    private ReplyDto toReplyDto(Reply r, UUID viewerId) {
        long likesCount = replyLikeRepository.countByReplyId(r.getId());
        boolean isLiked = viewerId != null && replyLikeRepository.existsByUserIdAndReplyId(viewerId, r.getId());

        AuthorDto author = new AuthorDto(
                r.getAuthor().getId(),
                r.getAuthor().getName(),
                r.getAuthor().getImage(),
                r.getAuthor().getRole() != null ? r.getAuthor().getRole().name() : null);

        return new ReplyDto(
                r.getId(),
                r.getThread().getId(),
                r.getParentReply() != null ? r.getParentReply().getId() : null,
                r.getBody(),
                author,
                likesCount,
                isLiked,
                r.getCreatedAt(),
                r.getUpdatedAt());
    }
}
