package com.kora.service;

import com.kora.dto.QuizDtos.CreateQuizQuestionRequest;
import com.kora.dto.QuizDtos.CreateQuizRequest;
import com.kora.dto.QuizDtos.QuizAttemptDto;
import com.kora.dto.QuizDtos.QuizDetailDto;
import com.kora.dto.QuizDtos.QuizLeaderboardEntryDto;
import com.kora.dto.QuizDtos.QuizQuestionDto;
import com.kora.dto.QuizDtos.QuizSummaryDto;
import com.kora.dto.QuizDtos.SubmitQuizAttemptRequest;
import com.kora.dto.QuizDtos.SubmitQuizAttemptResponse;
import com.kora.dto.QuizDtos.AuthorSummary;
import com.kora.exception.ApiException;
import com.kora.model.Quiz;
import com.kora.model.QuizAttempt;
import com.kora.model.QuizQuestion;
import com.kora.model.User;
import com.kora.repository.ProgressRepository;
import com.kora.repository.QuizAttemptRepository;
import com.kora.repository.QuizQuestionRepository;
import com.kora.repository.QuizRepository;
import com.kora.repository.UserRepository;
import com.kora.security.UserPrincipal;
import com.kora.service.GamificationService.AwardResult;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class QuizService {
    private static final Set<String> ALLOWED_DIFFICULTIES = Set.of("easy", "medium", "hard");

    private final QuizRepository quizRepository;
    private final QuizQuestionRepository questionRepository;
    private final QuizAttemptRepository attemptRepository;
    private final UserRepository userRepository;
    private final ProgressRepository progressRepository;
    private final GamificationService gamificationService;

    public QuizService(
            QuizRepository quizRepository,
            QuizQuestionRepository questionRepository,
            QuizAttemptRepository attemptRepository,
            UserRepository userRepository,
            ProgressRepository progressRepository,
            GamificationService gamificationService) {
        this.quizRepository = quizRepository;
        this.questionRepository = questionRepository;
        this.attemptRepository = attemptRepository;
        this.userRepository = userRepository;
        this.progressRepository = progressRepository;
        this.gamificationService = gamificationService;
    }

    @Transactional(readOnly = true)
    public List<QuizSummaryDto> getPublicQuizzes() {
        return quizRepository.findAllPublicWithCreator().stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<QuizSummaryDto> getMyQuizzes(UserPrincipal principal) {
        return quizRepository.findByCreatedByIdWithCreator(principal.getId()).stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public QuizDetailDto getQuizById(UUID quizId, UserPrincipal principal) {
        Quiz quiz = quizRepository.findByIdWithCreator(quizId)
                .orElseThrow(() -> ApiException.notFound("Quiz not found"));

        boolean isOwner = principal != null && quiz.getCreatedBy().getId().equals(principal.getId());
        if (!quiz.isPublic() && !isOwner) {
            throw ApiException.forbidden("You do not have access to this quiz");
        }

        boolean hasAttempted = principal != null && attemptRepository.existsByUserIdAndQuizId(principal.getId(), quizId);
        boolean revealAnswers = isOwner || hasAttempted;

        List<QuizQuestion> questions = questionRepository.findByQuizIdOrderBySortOrderAsc(quizId);
        int totalPoints = questions.stream().mapToInt(QuizQuestion::getPoints).sum();
        List<QuizQuestionDto> questionDtos = questions.stream()
                .map(q -> QuizQuestionDto.from(q, revealAnswers))
                .toList();

        return new QuizDetailDto(
                quiz.getId(),
                quiz.getTitle(),
                quiz.getDescription(),
                quiz.getTopic(),
                quiz.getDifficulty(),
                quiz.isPublic(),
                revealAnswers,
                isOwner,
                hasAttempted,
                totalPoints,
                new AuthorSummary(quiz.getCreatedBy().getId(), quiz.getCreatedBy().getName(), quiz.getCreatedBy().getImage()),
                questionDtos,
                quiz.getCreatedAt(),
                quiz.getUpdatedAt());
    }

    @Transactional
    public QuizDetailDto createQuiz(CreateQuizRequest req, UserPrincipal principal) {
        User creator = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));

        String difficulty = req.difficulty().trim().toLowerCase();
        if (!ALLOWED_DIFFICULTIES.contains(difficulty)) {
            throw ApiException.badRequest("Difficulty must be one of: easy, medium, hard");
        }

        Quiz quiz = new Quiz();
        quiz.setCreatedBy(creator);
        quiz.setTitle(req.title().trim());
        quiz.setDescription(req.description() == null ? "" : req.description().trim());
        quiz.setTopic(req.topic().trim());
        quiz.setDifficulty(difficulty);
        quiz.setPublic(req.isPublic() == null || req.isPublic());
        quiz = quizRepository.save(quiz);

        List<QuizQuestion> savedQuestions = new ArrayList<>(req.questions().size());
        int defaultPoints = defaultPointsForDifficulty(difficulty);

        for (int i = 0; i < req.questions().size(); i++) {
            CreateQuizQuestionRequest qReq = req.questions().get(i);
            List<String> cleanedOptions = qReq.options().stream().map(String::trim).toList();
            if (cleanedOptions.size() < 2) {
                throw ApiException.badRequest("Question " + (i + 1) + " must have at least 2 options");
            }
            if (qReq.correctAnswer() < 0 || qReq.correctAnswer() >= cleanedOptions.size()) {
                throw ApiException.badRequest("Question " + (i + 1) + " correctAnswer index is out of bounds");
            }

            QuizQuestion qq = new QuizQuestion();
            qq.setQuiz(quiz);
            qq.setQuestion(qReq.question().trim());
            qq.setOptions(cleanedOptions);
            qq.setCorrectAnswer(qReq.correctAnswer());
            qq.setExplanation(qReq.explanation() == null ? "" : qReq.explanation().trim());
            qq.setPoints(qReq.points() == null ? defaultPoints : qReq.points());
            qq.setSortOrder(i);
            savedQuestions.add(questionRepository.save(qq));
        }

        int totalPoints = savedQuestions.stream().mapToInt(QuizQuestion::getPoints).sum();
        List<QuizQuestionDto> dtos = savedQuestions.stream()
                .map(q -> QuizQuestionDto.from(q, true))
                .toList();

        return new QuizDetailDto(
                quiz.getId(),
                quiz.getTitle(),
                quiz.getDescription(),
                quiz.getTopic(),
                quiz.getDifficulty(),
                quiz.isPublic(),
                true,
                true,
                false,
                totalPoints,
                new AuthorSummary(creator.getId(), creator.getName(), creator.getImage()),
                dtos,
                quiz.getCreatedAt(),
                quiz.getUpdatedAt());
    }

    @Transactional
    public void deleteQuiz(UUID quizId, UserPrincipal principal) {
        Quiz quiz = quizRepository.findByIdWithCreator(quizId)
                .orElseThrow(() -> ApiException.notFound("Quiz not found"));
        if (!quiz.getCreatedBy().getId().equals(principal.getId())) {
            throw ApiException.forbidden("Only the quiz creator can delete this quiz");
        }
        quizRepository.delete(quiz);
    }

    @Transactional
    public SubmitQuizAttemptResponse submitAttempt(UUID quizId, SubmitQuizAttemptRequest req, UserPrincipal principal) {
        Quiz quiz = quizRepository.findByIdWithCreator(quizId)
                .orElseThrow(() -> ApiException.notFound("Quiz not found"));

        boolean isOwner = quiz.getCreatedBy().getId().equals(principal.getId());
        if (!quiz.isPublic() && !isOwner) {
            throw ApiException.forbidden("You do not have access to this quiz");
        }

        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));

        List<QuizQuestion> questions = questionRepository.findByQuizIdOrderBySortOrderAsc(quizId);
        if (questions.isEmpty()) {
            throw ApiException.badRequest("This quiz has no questions");
        }

        Map<String, Integer> submitted = req.answers() == null ? Map.of() : req.answers();
        Map<String, Integer> sanitizedAnswers = new HashMap<>();
        int score = 0;
        int totalPoints = 0;

        for (QuizQuestion q : questions) {
            totalPoints += q.getPoints();
            String key = q.getId().toString();
            Integer chosen = submitted.get(key);
            if (chosen != null) {
                sanitizedAnswers.put(key, chosen);
                if (chosen == q.getCorrectAnswer()) {
                    score += q.getPoints();
                }
            }
        }

        QuizAttempt attempt = new QuizAttempt();
        attempt.setUser(user);
        attempt.setQuiz(quiz);
        attempt.setScore(score);
        attempt.setTotalPoints(totalPoints);
        attempt.setAnswers(sanitizedAnswers);
        attempt.setTimeSpent(req.timeSpent() == null ? 0 : Math.max(0, req.timeSpent()));
        attempt.setCompleted(true);
        attempt = attemptRepository.save(attempt);

        boolean isPerfect = totalPoints > 0 && score == totalPoints;
        int basePoints = GamificationService.QUIZ_POINTS + score + (isPerfect ? GamificationService.PERFECT_QUIZ_BONUS : 0);
        long completedLessons = progressRepository.countByUserIdAndPercent(user.getId(), 100);
        long quizAttemptsCount = attemptRepository.countByUserId(user.getId());

        AwardResult award = gamificationService.awardPoints(
                user,
                basePoints,
                true,
                LocalDate.now(ZoneOffset.UTC),
                completedLessons,
                quizAttemptsCount,
                isPerfect);

        List<QuizQuestionDto> revealedQuestions = questions.stream()
                .map(q -> QuizQuestionDto.from(q, true))
                .toList();

        return new SubmitQuizAttemptResponse(
                QuizAttemptDto.from(attempt),
                award.pointsAwarded(),
                award.totalPoints(),
                award.newLevel(),
                award.newAchievements(),
                revealedQuestions);
    }

    @Transactional(readOnly = true)
    public List<QuizAttemptDto> getMyAttemptsForQuiz(UUID quizId, UserPrincipal principal) {
        if (!quizRepository.existsById(quizId)) {
            throw ApiException.notFound("Quiz not found");
        }
        return attemptRepository.findByUserIdAndQuizIdOrderByCreatedAtDesc(
                        principal.getId(), quizId, PageRequest.of(0, 10))
                .stream()
                .map(QuizAttemptDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<QuizAttemptDto> getMyAttempts(UserPrincipal principal) {
        return attemptRepository.findByUserIdWithQuizOrderByCreatedAtDesc(
                        principal.getId(), PageRequest.of(0, 50))
                .stream()
                .map(QuizAttemptDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<QuizLeaderboardEntryDto> getLeaderboard(UUID quizId) {
        if (!quizRepository.existsById(quizId)) {
            throw ApiException.notFound("Quiz not found");
        }
        List<QuizAttempt> attempts = attemptRepository.findByQuizIdWithUserForLeaderboard(quizId);
        // Query is already ordered by score DESC, timeSpent ASC, createdAt ASC -> first per user is best
        Map<UUID, QuizAttempt> bestByUser = new LinkedHashMap<>();
        for (QuizAttempt a : attempts) {
            bestByUser.putIfAbsent(a.getUser().getId(), a);
            if (bestByUser.size() >= 20) break;
        }

        List<QuizLeaderboardEntryDto> entries = new ArrayList<>(bestByUser.size());
        int rank = 1;
        for (QuizAttempt a : bestByUser.values()) {
            double pct = a.getTotalPoints() == 0
                    ? 0.0
                    : Math.round((a.getScore() * 1000.0) / a.getTotalPoints()) / 10.0;
            User u = a.getUser();
            entries.add(new QuizLeaderboardEntryDto(
                    rank++,
                    u.getId(),
                    u.getName(),
                    u.getImage(),
                    a.getScore(),
                    a.getTotalPoints(),
                    pct,
                    a.getTimeSpent(),
                    a.getCreatedAt()));
        }
        return entries;
    }

    private QuizSummaryDto toSummary(Quiz quiz) {
        List<QuizQuestion> qs = questionRepository.findByQuizIdOrderBySortOrderAsc(quiz.getId());
        int totalPoints = qs.stream().mapToInt(QuizQuestion::getPoints).sum();
        return QuizSummaryDto.from(quiz, qs.size(), totalPoints);
    }

    public static int defaultPointsForDifficulty(String difficulty) {
        return switch (difficulty) {
            case "easy" -> 5;
            case "hard" -> 15;
            default -> 10;
        };
    }
}
