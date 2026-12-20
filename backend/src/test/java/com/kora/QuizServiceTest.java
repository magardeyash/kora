package com.kora;

import com.kora.dto.QuizDtos.QuizDetailDto;
import com.kora.dto.QuizDtos.QuizLeaderboardEntryDto;
import com.kora.dto.QuizDtos.SubmitQuizAttemptRequest;
import com.kora.dto.QuizDtos.SubmitQuizAttemptResponse;
import com.kora.exception.ApiException;
import com.kora.model.Quiz;
import com.kora.model.QuizAttempt;
import com.kora.model.QuizQuestion;
import com.kora.model.Role;
import com.kora.model.User;
import com.kora.repository.ProgressRepository;
import com.kora.repository.QuizAttemptRepository;
import com.kora.repository.QuizQuestionRepository;
import com.kora.repository.QuizRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import com.kora.service.GamificationService;
import com.kora.service.GamificationService.AwardResult;
import com.kora.service.QuizService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class QuizServiceTest {

    @Mock private QuizRepository quizRepository;
    @Mock private QuizQuestionRepository questionRepository;
    @Mock private QuizAttemptRepository attemptRepository;
    @Mock private UserRepository userRepository;
    @Mock private ProgressRepository progressRepository;
    @Mock private GamificationService gamificationService;

    private QuizService quizService;
    private User owner;
    private User student;
    private UserPrincipal ownerPrincipal;
    private UserPrincipal studentPrincipal;
    private Quiz quiz;
    private QuizQuestion q1;
    private QuizQuestion q2;

    @BeforeEach
    void setUp() {
        quizService = new QuizService(
                quizRepository, questionRepository, attemptRepository,
                userRepository, progressRepository, gamificationService);

        owner = new User();
        owner.setId(UUID.randomUUID());
        owner.setName("Owner Teacher");
        owner.setRole(Role.TEACHER);
        ownerPrincipal = UserPrincipal.from(owner);

        student = new User();
        student.setId(UUID.randomUUID());
        student.setName("Student Learner");
        student.setRole(Role.STUDENT);
        studentPrincipal = UserPrincipal.from(student);

        quiz = new Quiz();
        quiz.setId(UUID.randomUUID());
        quiz.setCreatedBy(owner);
        quiz.setTitle("Caching Quiz");
        quiz.setTopic("Web");
        quiz.setDifficulty("medium");
        quiz.setPublic(true);

        q1 = new QuizQuestion();
        q1.setId(UUID.randomUUID());
        q1.setQuiz(quiz);
        q1.setQuestion("Q1?");
        q1.setOptions(List.of("A", "B", "C", "D"));
        q1.setCorrectAnswer(1);
        q1.setExplanation("B is right");
        q1.setPoints(10);
        q1.setSortOrder(0);

        q2 = new QuizQuestion();
        q2.setId(UUID.randomUUID());
        q2.setQuiz(quiz);
        q2.setQuestion("Q2?");
        q2.setOptions(List.of("W", "X", "Y", "Z"));
        q2.setCorrectAnswer(2);
        q2.setExplanation("Y is right");
        q2.setPoints(10);
        q2.setSortOrder(1);

        lenient().when(attemptRepository.save(any(QuizAttempt.class))).thenAnswer(inv -> {
            QuizAttempt a = inv.getArgument(0);
            if (a.getId() == null) a.setId(UUID.randomUUID());
            if (a.getCreatedAt() == null) a.setCreatedAt(Instant.now());
            return a;
        });
    }

    @Test
    void hidesAnswersAndExplanationsBeforeAttemptForNonOwner() {
        when(quizRepository.findByIdWithCreator(quiz.getId())).thenReturn(Optional.of(quiz));
        when(attemptRepository.existsByUserIdAndQuizId(student.getId(), quiz.getId())).thenReturn(false);
        when(questionRepository.findByQuizIdOrderBySortOrderAsc(quiz.getId())).thenReturn(List.of(q1, q2));

        QuizDetailDto dto = quizService.getQuizById(quiz.getId(), studentPrincipal);

        assertThat(dto.answersRevealed()).isFalse();
        assertThat(dto.questions()).allSatisfy(q -> {
            assertThat(q.correctAnswer()).isNull();
            assertThat(q.explanation()).isNull();
        });
    }

    @Test
    void revealsAnswersAfterAttemptOrForOwner() {
        when(quizRepository.findByIdWithCreator(quiz.getId())).thenReturn(Optional.of(quiz));
        when(questionRepository.findByQuizIdOrderBySortOrderAsc(quiz.getId())).thenReturn(List.of(q1, q2));
        when(attemptRepository.existsByUserIdAndQuizId(owner.getId(), quiz.getId())).thenReturn(false);
        when(attemptRepository.existsByUserIdAndQuizId(student.getId(), quiz.getId())).thenReturn(true);

        QuizDetailDto ownerView = quizService.getQuizById(quiz.getId(), ownerPrincipal);
        QuizDetailDto attemptedView = quizService.getQuizById(quiz.getId(), studentPrincipal);

        assertThat(ownerView.answersRevealed()).isTrue();
        assertThat(ownerView.questions().get(0).correctAnswer()).isEqualTo(1);
        assertThat(attemptedView.answersRevealed()).isTrue();
        assertThat(attemptedView.questions().get(1).explanation()).isEqualTo("Y is right");
    }

    @Test
    void gradesServerSideAndAwardsPerfectScoreBonus() {
        when(quizRepository.findByIdWithCreator(quiz.getId())).thenReturn(Optional.of(quiz));
        when(userRepository.findById(student.getId())).thenReturn(Optional.of(student));
        when(questionRepository.findByQuizIdOrderBySortOrderAsc(quiz.getId())).thenReturn(List.of(q1, q2));
        when(progressRepository.countByUserIdAndPercent(student.getId(), 100)).thenReturn(1L);
        when(attemptRepository.countByUserId(student.getId())).thenReturn(1L);
        when(gamificationService.awardPoints(eq(student), eq(100), eq(true), any(LocalDate.class), eq(1L), eq(1L), eq(true)))
                .thenReturn(new AwardResult(100, 100, 2, List.of()));

        SubmitQuizAttemptRequest req = new SubmitQuizAttemptRequest(
                Map.of(q1.getId().toString(), 1, q2.getId().toString(), 2),
                75);

        SubmitQuizAttemptResponse resp = quizService.submitAttempt(quiz.getId(), req, studentPrincipal);

        // 30 base + 20 score + 50 perfect bonus = 100
        assertThat(resp.attempt().score()).isEqualTo(20);
        assertThat(resp.attempt().totalPoints()).isEqualTo(20);
        assertThat(resp.attempt().isPerfect()).isTrue();
        assertThat(resp.pointsEarned()).isEqualTo(100);
        verify(gamificationService).awardPoints(eq(student), eq(100), eq(true), any(LocalDate.class), eq(1L), eq(1L), eq(true));
    }

    @Test
    void gradesPartialScoreWithoutPerfectBonus() {
        when(quizRepository.findByIdWithCreator(quiz.getId())).thenReturn(Optional.of(quiz));
        when(userRepository.findById(student.getId())).thenReturn(Optional.of(student));
        when(questionRepository.findByQuizIdOrderBySortOrderAsc(quiz.getId())).thenReturn(List.of(q1, q2));
        when(progressRepository.countByUserIdAndPercent(student.getId(), 100)).thenReturn(0L);
        when(attemptRepository.countByUserId(student.getId())).thenReturn(2L);
        when(gamificationService.awardPoints(any(), any(Integer.class), eq(true), any(), eq(0L), eq(2L), eq(false)))
                .thenReturn(new AwardResult(40, 40, 1, List.of()));

        SubmitQuizAttemptResponse resp = quizService.submitAttempt(
                quiz.getId(),
                new SubmitQuizAttemptRequest(Map.of(q1.getId().toString(), 1, q2.getId().toString(), 0), 90),
                studentPrincipal);

        ArgumentCaptor<Integer> pointsCaptor = ArgumentCaptor.forClass(Integer.class);
        verify(gamificationService).awardPoints(eq(student), pointsCaptor.capture(), eq(true), any(), eq(0L), eq(2L), eq(false));
        assertThat(pointsCaptor.getValue()).isEqualTo(40); // 30 + 10
        assertThat(resp.attempt().isPerfect()).isFalse();
    }

    @Test
    void nonOwnerCannotDeleteQuiz() {
        when(quizRepository.findByIdWithCreator(quiz.getId())).thenReturn(Optional.of(quiz));

        assertThatThrownBy(() -> quizService.deleteQuiz(quiz.getId(), studentPrincipal))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("creator");
    }

    @Test
    void leaderboardKeepsBestAttemptPerUser() {
        when(quizRepository.existsById(quiz.getId())).thenReturn(true);
        QuizAttempt best = new QuizAttempt();
        best.setUser(student);
        best.setQuiz(quiz);
        best.setScore(20);
        best.setTotalPoints(20);
        best.setTimeSpent(60);
        best.setCreatedAt(Instant.now());

        QuizAttempt worse = new QuizAttempt();
        worse.setUser(student);
        worse.setQuiz(quiz);
        worse.setScore(10);
        worse.setTotalPoints(20);
        worse.setTimeSpent(120);
        worse.setCreatedAt(Instant.now());

        when(attemptRepository.findByQuizIdWithUserForLeaderboard(quiz.getId())).thenReturn(List.of(best, worse));

        List<QuizLeaderboardEntryDto> board = quizService.getLeaderboard(quiz.getId());
        assertThat(board).hasSize(1);
        assertThat(board.get(0).bestScore()).isEqualTo(20);
        assertThat(board.get(0).rank()).isEqualTo(1);
    }
}
