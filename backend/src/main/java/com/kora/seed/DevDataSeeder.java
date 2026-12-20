package com.kora.seed;

import com.kora.model.Achievement;
import com.kora.model.Announcement;
import com.kora.model.AnnouncementLike;
import com.kora.model.Course;
import com.kora.model.Enrollment;
import com.kora.model.ForumThread;
import com.kora.model.LearningSession;
import com.kora.model.Lesson;
import com.kora.model.Progress;
import com.kora.model.Quiz;
import com.kora.model.QuizAttempt;
import com.kora.model.QuizQuestion;
import com.kora.model.Reply;
import com.kora.model.ReplyLike;
import com.kora.model.Role;
import com.kora.model.ThreadLike;
import com.kora.model.User;
import com.kora.repository.AchievementRepository;
import com.kora.repository.AnnouncementLikeRepository;
import com.kora.repository.AnnouncementRepository;
import com.kora.repository.CourseRepository;
import com.kora.repository.EnrollmentRepository;
import com.kora.repository.ForumThreadRepository;
import com.kora.repository.LearningSessionRepository;
import com.kora.repository.LessonRepository;
import com.kora.repository.ProgressRepository;
import com.kora.repository.QuizAttemptRepository;
import com.kora.repository.QuizQuestionRepository;
import com.kora.repository.QuizRepository;
import com.kora.repository.ReplyLikeRepository;
import com.kora.repository.ReplyRepository;
import com.kora.repository.ThreadLikeRepository;
import com.kora.repository.UserRepository;
import com.kora.service.GamificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
@Profile("dev")
public class DevDataSeeder implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final ProgressRepository progressRepository;
    private final LearningSessionRepository learningSessionRepository;
    private final AchievementRepository achievementRepository;
    private final QuizRepository quizRepository;
    private final QuizQuestionRepository quizQuestionRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final ForumThreadRepository forumThreadRepository;
    private final ReplyRepository replyRepository;
    private final ThreadLikeRepository threadLikeRepository;
    private final ReplyLikeRepository replyLikeRepository;
    private final AnnouncementRepository announcementRepository;
    private final AnnouncementLikeRepository announcementLikeRepository;
    private final PasswordEncoder passwordEncoder;

    public DevDataSeeder(
            UserRepository userRepository,
            CourseRepository courseRepository,
            LessonRepository lessonRepository,
            EnrollmentRepository enrollmentRepository,
            ProgressRepository progressRepository,
            LearningSessionRepository learningSessionRepository,
            AchievementRepository achievementRepository,
            QuizRepository quizRepository,
            QuizQuestionRepository quizQuestionRepository,
            QuizAttemptRepository quizAttemptRepository,
            ForumThreadRepository forumThreadRepository,
            ReplyRepository replyRepository,
            ThreadLikeRepository threadLikeRepository,
            ReplyLikeRepository replyLikeRepository,
            AnnouncementRepository announcementRepository,
            AnnouncementLikeRepository announcementLikeRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.progressRepository = progressRepository;
        this.learningSessionRepository = learningSessionRepository;
        this.achievementRepository = achievementRepository;
        this.quizRepository = quizRepository;
        this.quizQuestionRepository = quizQuestionRepository;
        this.quizAttemptRepository = quizAttemptRepository;
        this.forumThreadRepository = forumThreadRepository;
        this.replyRepository = replyRepository;
        this.threadLikeRepository = threadLikeRepository;
        this.replyLikeRepository = replyLikeRepository;
        this.announcementRepository = announcementRepository;
        this.announcementLikeRepository = announcementLikeRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.existsByEmailIgnoreCase("sarah.johnson@kora.study")) {
            log.info("DevDataSeeder: core seed data already present.");
            seedCommunityAndQuizzesIfMissing();
            return;
        }

        String hash = passwordEncoder.encode("password123");
        LocalDate today = LocalDate.now(ZoneOffset.UTC);

        User sarah = saveUser("Sarah Johnson", "sarah.johnson@kora.study", Role.TEACHER, hash, 420, 4, 3, today);
        User mike = saveUser("Mike Chen", "mike.chen@kora.study", Role.TEACHER, hash, 310, 3, 2, today.minusDays(1));
        User emma = saveUser("Emma Davis", "emma.davis@kora.study", Role.TEACHER, hash, 280, 2, 1, today.minusDays(2));

        User alex = saveUser("Alex Smith", "alex.smith@learner.kora.study", Role.STUDENT, hash, 650, 7, 7, today);
        User maria = saveUser("Maria Garcia", "maria.garcia@learner.kora.study", Role.STUDENT, hash, 400, 4, 5, today);
        User james = saveUser("James Wilson", "james.wilson@learner.kora.study", Role.STUDENT, hash, 220, 2, 3, today.minusDays(1));
        User lisa = saveUser("Lisa Brown", "lisa.brown@learner.kora.study", Role.STUDENT, hash, 150, 1, 2, today);
        User david = saveUser("David Lee", "david.lee@learner.kora.study", Role.STUDENT, hash, 90, 1, 1, today.minusDays(2));

        Course c1 = saveCourse("Foundations of Low-Bandwidth Web Engineering",
                "Learn practical performance patterns, caching, HTTP compression, and resilient UI architecture for real-world networks.",
                BigDecimal.ZERO, "Web Development", "beginner", sarah);
        Course c2 = saveCourse("Java & Spring Boot Backend Mastery",
                "Design clean REST APIs with Spring Boot 3, Spring Security JWT, JPA/Hibernate, Flyway migrations, and PostgreSQL.",
                BigDecimal.valueOf(999), "Backend", "intermediate", mike);
        Course c3 = saveCourse("React 19 & TypeScript Patterns",
                "Build accessible, type-safe interfaces with Server Components, hooks, optimistic updates, and state management.",
                BigDecimal.valueOf(1499), "Frontend", "intermediate", sarah);
        Course c4 = saveCourse("SQL & Database Indexing Deep Dive",
                "Master query planning, B-tree and partial indexes, transactions, isolation levels, and schema normalization.",
                BigDecimal.valueOf(1999), "Databases", "advanced", mike);
        Course c5 = saveCourse("Python for Data & Active Recall Systems",
                "Use Python effectively for data cleaning, spaced-repetition scheduling, scripting, and clean testing habits.",
                BigDecimal.valueOf(2499), "Python", "beginner", emma);

        List<Lesson> c1Lessons = List.of(
                saveLesson(c1, "Understanding Real-World Latency", "Why RTT, packet loss, and cold connections matter more than peak bandwidth.",
                        List.of("text", "youtube"), "# Latency First\n\nOn 3G and congested networks, every extra round trip costs hundreds of milliseconds. Inline critical CSS, minimize redirects, and keep payloads small.",
                        List.of("https://web.dev/learn/performance"), "https://www.youtube.com/watch?v=0fONene3OIA", 0),
                saveLesson(c1, "HTTP Caching & Compression", "Cache-Control, ETags, Brotli, and stale-while-revalidate explained clearly.",
                        List.of("text", "link"), "# Caching Fundamentals\n\nThe fastest request is the one you never make. Use immutable hashed filenames for static assets and short revalidation windows for APIs.",
                        List.of("https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching"), null, 1),
                saveLesson(c1, "Designing Offline-First UI States", "Optimistic updates, queues, and clear sync indicators for intermittent connectivity.",
                        List.of("text"), "# Offline UX\n\nAlways distinguish between saved locally, queued to sync, and confirmed by the server. Never trap users in infinite spinners.",
                        List.of(), null, 2)
        );

        List<Lesson> c2Lessons = List.of(
                saveLesson(c2, "Clean Layered Architecture", "Separating controllers, services, repositories, and immutable Java record DTOs.",
                        List.of("text"), "# Layered Design\n\nControllers handle HTTP. Services enforce business rules and ownership checks. Repositories talk to PostgreSQL.",
                        List.of("https://spring.io/guides"), null, 0),
                saveLesson(c2, "Schema Ownership with Flyway", "Why ddl-auto=validate paired with versioned SQL migrations prevents schema drift.",
                        List.of("text", "link"), "# Flyway Best Practices\n\nNever edit a migration that has already been applied to a shared database. Always write forward-only migrations.",
                        List.of("https://documentation.red-gate.com/fd"), null, 1),
                saveLesson(c2, "Stateless JWT Security", "Building a database-backed JWT filter so role changes apply immediately.",
                        List.of("text", "youtube"), "# JWT & Fresh Roles\n\nKeep JWTs short-lived and resolve the current user role from the database inside the authentication filter.",
                        List.of(), "https://www.youtube.com/watch?v=KxqlJblhzfI", 2)
        );

        List<Lesson> c3Lessons = List.of(
                saveLesson(c3, "TypeScript Strict Mode Essentials", "Narrowing, discriminated unions, and avoiding unsafe type assertions.",
                        List.of("text"), "# Strict TypeScript\n\nTreat API boundaries with runtime validation (Zod) and let TypeScript infer types inside components.",
                        List.of(), null, 0),
                saveLesson(c3, "Custom Hooks & Synchronization", "Writing clean effect hooks without race conditions or stale closures.",
                        List.of("text", "link"), "# Hooks Patterns\n\nKeep hooks focused on one concern and always clean up event listeners and timers on unmount.",
                        List.of("https://react.dev/learn/reusing-logic-with-custom-hooks"), null, 1),
                saveLesson(c3, "Accessible Forms with RHF & Zod", "Keyboard navigation, aria attributes, and crisp inline validation errors.",
                        List.of("text"), "# Accessible Forms\n\nAssociate every input with a label and report validation errors inline right beside the field.",
                        List.of(), null, 2)
        );

        List<Lesson> c4Lessons = List.of(
                saveLesson(c4, "Reading EXPLAIN ANALYZE", "Spot sequential scans, buffer hits, and expensive sort operations.",
                        List.of("text"), "# Query Plans\n\nStart at the innermost node of EXPLAIN ANALYZE and compare estimated vs actual row counts.",
                        List.of(), null, 0),
                saveLesson(c4, "Composite Index Column Order", "Equality columns first, range columns second, and covering indexes.",
                        List.of("text"), "# B-Tree Indexes\n\nA composite index on (user_id, session_date) accelerates both user-only and user+date range queries.",
                        List.of(), null, 1),
                saveLesson(c4, "Transactions & Isolation", "Preventing lost updates and double-award bugs with atomic updates.",
                        List.of("text"), "# Transactions\n\nAlways wrap multi-row point, streak, and achievement updates inside a single database transaction.",
                        List.of(), null, 2)
        );

        List<Lesson> c5Lessons = List.of(
                saveLesson(c5, "Python Data Structures Review", "Lists, dicts, sets, comprehensions, and when to prefer generators.",
                        List.of("text"), "# Clean Python\n\nChoose sets for membership tests and dicts for O(1) lookups when aggregating study logs.",
                        List.of(), null, 0),
                saveLesson(c5, "Active Recall & Spaced Repetition", "How retrieval practice beats passive rereading for long-term retention.",
                        List.of("text", "youtube"), "# Active Recall\n\nExplaining a concept in your own words reveals gaps immediately and strengthens memory consolidation.",
                        List.of(), "https://www.youtube.com/watch?v=Z-zNHHpXoMM", 1)
        );

        // 10 enrollments
        saveEnrollment(alex, c1, "completed");
        saveEnrollment(alex, c2, "active");
        saveEnrollment(alex, c3, "active");
        saveEnrollment(maria, c1, "active");
        saveEnrollment(maria, c2, "active");
        saveEnrollment(james, c1, "active");
        saveEnrollment(james, c4, "active");
        saveEnrollment(lisa, c3, "active");
        saveEnrollment(lisa, c5, "active");
        saveEnrollment(david, c1, "active");

        // 9 progress rows
        saveProgress(alex, c1Lessons.get(0), 100, 50, 920);
        saveProgress(alex, c1Lessons.get(1), 100, 50, 1140);
        saveProgress(alex, c1Lessons.get(2), 100, 50, 780);
        saveProgress(alex, c2Lessons.get(0), 100, 50, 1500);
        saveProgress(alex, c2Lessons.get(1), 65, 0, 840);
        saveProgress(maria, c1Lessons.get(0), 100, 50, 980);
        saveProgress(maria, c1Lessons.get(1), 50, 0, 620);
        saveProgress(james, c1Lessons.get(0), 100, 50, 810);
        saveProgress(lisa, c3Lessons.get(0), 40, 0, 540);

        // Learning sessions across last 7 days
        int[] alexDurations = {1800, 2400, 1200, 3000, 2100, 1500, 2700};
        for (int i = 0; i < 7; i++) {
            LocalDate d = today.minusDays(6 - i);
            saveSession(alex, i < 3 ? c1Lessons.get(i) : c2Lessons.get(0), i < 3 ? c1 : c2, alexDurations[i], d);
        }
        saveSession(maria, c1Lessons.get(0), c1, 1600, today.minusDays(2));
        saveSession(maria, c1Lessons.get(1), c1, 1200, today);
        saveSession(james, c1Lessons.get(0), c1, 900, today.minusDays(1));
        saveSession(lisa, c3Lessons.get(0), c3, 750, today);

        // Achievements
        saveAchievement(alex, "first_lesson", "First Steps", "Complete your first lesson on Kora.", 100);
        saveAchievement(alex, "week_streak", "Consistent Learner", "Maintain a 7-day learning streak.", 200);
        saveAchievement(maria, "first_lesson", "First Steps", "Complete your first lesson on Kora.", 100);
        saveAchievement(james, "first_lesson", "First Steps", "Complete your first lesson on Kora.", 100);

        log.info("DevDataSeeder: seeded 3 teachers, 5 students, 5 courses, 14 lessons, 10 enrollments, 9 progress rows.");
        seedCommunityAndQuizzesIfMissing();
    }

    private void seedCommunityAndQuizzesIfMissing() {
        User sarah = userRepository.findByEmailIgnoreCase("sarah.johnson@kora.study").orElse(null);
        User mike = userRepository.findByEmailIgnoreCase("mike.chen@kora.study").orElse(null);
        User emma = userRepository.findByEmailIgnoreCase("emma.davis@kora.study").orElse(null);
        User alex = userRepository.findByEmailIgnoreCase("alex.smith@learner.kora.study").orElse(null);
        User maria = userRepository.findByEmailIgnoreCase("maria.garcia@learner.kora.study").orElse(null);
        User james = userRepository.findByEmailIgnoreCase("james.wilson@learner.kora.study").orElse(null);
        if (sarah == null || mike == null || emma == null || alex == null || maria == null || james == null) {
            return;
        }

        List<Course> courses = courseRepository.findAllPublishedWithCreator();
        Course webCourse = courses.stream().filter(c -> c.getTitle().contains("Low-Bandwidth")).findFirst().orElse(null);
        Course springCourse = courses.stream().filter(c -> c.getTitle().contains("Spring Boot")).findFirst().orElse(null);
        Course reactCourse = courses.stream().filter(c -> c.getTitle().contains("React 19")).findFirst().orElse(null);

        if (quizRepository.count() == 0) {
            Quiz q1 = saveQuiz(sarah, "Low-Bandwidth Web Checkup",
                    "Test your grasp of caching headers, round-trip latency, and resilient offline states.",
                    "Web Performance", "medium", true);
            List<QuizQuestion> q1Questions = List.of(
                    saveQuestion(q1, "Which network factor most hurts perceived load time on congested mobile links?",
                            List.of("Monitor refresh rate", "Round-trip latency", "CPU core count", "Disk write speed"),
                            1, "Extra round trips stall page rendering far more than peak throughput on high-latency links.", 10, 0),
                    saveQuestion(q1, "Which Cache-Control pattern fits content-hashed static bundles?",
                            List.of("no-store", "public, max-age=31536000, immutable", "private, max-age=0", "must-revalidate"),
                            1, "Hashed filenames change whenever content changes, so browsers can cache them safely for a year.", 10, 1),
                    saveQuestion(q1, "What should an offline-first UI show when a user saves progress without connectivity?",
                            List.of("Infinite spinner", "Silent failure", "Queued locally state", "Fake server confirmation"),
                            2, "Be transparent about whether data is saved locally, queued to sync, or confirmed by the server.", 10, 2),
                    saveQuestion(q1, "Why does idempotency matter when replaying queued offline writes?",
                            List.of("It compresses images", "It prevents duplicate rewards or records", "It replaces TLS", "It skips authentication"),
                            1, "Network retries can send the same write twice; idempotency keys keep replays safe.", 10, 3),
                    saveQuestion(q1, "Which HTTP status code signals that a cached response is still valid without resending the body?",
                            List.of("201 Created", "304 Not Modified", "404 Not Found", "502 Bad Gateway"),
                            1, "304 lets the client reuse its cached body, saving bandwidth on flaky connections.", 10, 4)
            );
            saveAttempt(alex, q1, q1Questions, List.of(1, 1, 2, 1, 1), 145);
            saveAttempt(maria, q1, q1Questions, List.of(1, 1, 2, 0, 1), 210);
            saveAttempt(james, q1, q1Questions, List.of(1, 0, 2, 1, 2), 260);

            Quiz q2 = saveQuiz(mike, "Spring Boot & SQL Fundamentals",
                    "Quick practice quiz covering Flyway migrations, stateless JWT auth, and indexing.",
                    "Backend Engineering", "easy", true);
            List<QuizQuestion> q2Questions = List.of(
                    saveQuestion(q2, "Which Hibernate DDL mode pairs best with Flyway migrations in production?",
                            List.of("create-drop", "update", "validate", "none"),
                            2, "Using validate catches drift between JPA entities and Flyway SQL without mutating schema.", 5, 0),
                    saveQuestion(q2, "Where should ownership checks live in a layered Spring Boot API?",
                            List.of("Frontend buttons only", "Service layer", "CSS stylesheets", "Browser localStorage"),
                            1, "Always enforce ownership and visibility rules inside server-side services.", 5, 1),
                    saveQuestion(q2, "Why put equality columns before range columns in a composite B-tree index?",
                            List.of("It narrows the scanned slice earlier", "It reduces UUID length", "It encrypts the table", "It removes foreign keys"),
                            0, "Leading equality columns pinpoint a contiguous range in the index tree.", 5, 2),
                    saveQuestion(q2, "Why store password hashes with BCrypt instead of plain SHA-256?",
                            List.of("SHA-256 fails on UTF-8", "BCrypt is intentionally slow and salted", "BCrypt is reversible", "BCrypt skips encoding"),
                            1, "Adaptive cost and per-password salts slow down offline brute-force attempts.", 5, 3),
                    saveQuestion(q2, "Which Java feature keeps DTO definitions concise without Lombok?",
                            List.of("Records", "Finalizers", "Applets", "Reflection proxies"),
                            0, "Java records provide immutable carriers with generated accessors, equals, and hashCode.", 5, 4)
            );
            saveAttempt(alex, q2, q2Questions, List.of(2, 1, 0, 1, 0), 95);
            saveAttempt(maria, q2, q2Questions, List.of(2, 1, 1, 1, 0), 130);
        }

        if (forumThreadRepository.count() == 0) {
            ForumThread t1 = saveThread(alex, webCourse,
                    "Best strategy for batching progress updates on flaky 3G?",
                    "When I switch lessons on the train, requests sometimes drop. Should I debounce heartbeats every 30 seconds or rely on visibilitychange + sendBeacon?");
            Reply t1r1 = saveReply(sarah, t1, null,
                    "Combine both: a 30-second heartbeat while active, plus sendBeacon on unload and a local Dexie queue so nothing is lost during tunnels.");
            Reply t1r1Child = saveReply(maria, t1, t1r1,
                    "Adding an idempotency key per queued batch stopped double-counting my study timer too!");
            saveReply(james, t1, null,
                    "Testing with browser offline throttling made it much easier to verify the retry flow.");
            saveThreadLike(maria, t1);
            saveThreadLike(sarah, t1);
            saveReplyLike(alex, t1r1);
            saveReplyLike(sarah, t1r1Child);

            ForumThread t2 = saveThread(maria, springCourse,
                    "Flyway validate error after renaming a boolean column",
                    "I renamed a column on my local DB and Hibernate validate complained on startup. Is writing a new V2 migration the right move?");
            Reply t2r1 = saveReply(mike, t2, null,
                    "Yes — leave V1 untouched once applied and add a forward-only V2 migration script so every environment stays consistent.");
            saveReply(alex, t2, t2r1,
                    "Also double-check @Column(name = ...) matches the exact snake_case identifier.");
            saveThreadLike(alex, t2);
            saveReplyLike(maria, t2r1);

            ForumThread t3 = saveThread(james, reactCourse,
                    "When to prefer server components over client hooks in Next 16?",
                    "Trying to keep our initial JS bundle light for slower Android phones. Which parts of a dashboard should stay server-rendered?");
            saveReply(sarah, t3, null,
                    "Keep static chrome, initial headings, and public catalog listings on the server; isolate interactive charts, forms, and timers into client components.");
            saveThreadLike(lisaOrFallback(alex), t3);

            ForumThread t4 = saveThread(alex, null,
                    "Weekly study check-in: what are you building this week?",
                    "Drop your learning goal below! I am wrapping up the SQL indexing deep dive and trying for a 10-day streak.");
            saveReply(emma, t4, null,
                    "Love the momentum — active recall for 10 minutes after each lesson makes a huge difference.");
            saveThreadLike(maria, t4);
            saveThreadLike(james, t4);
            saveThreadLike(emma, t4);
        }

        if (announcementRepository.count() == 0) {
            Announcement a1 = saveAnnouncement(sarah, null, true,
                    "Welcome to Kora — Offline Mode Tips",
                    "You can study lessons even on spotty networks. Save progress normally and keep an eye on the online indicator in the sidebar.");
            Announcement a2 = saveAnnouncement(mike, springCourse, false,
                    "Spring Boot Cohort Q&A Session This Friday",
                    "We will walk through JWT filters, Flyway migrations, and writing crisp MockMvc tests. Bring your toughest backend questions.");
            Announcement a3 = saveAnnouncement(sarah, webCourse, false,
                    "New Checklist Added to Lesson 3",
                    "Lesson 3 now includes a concise offline UX checklist covering optimistic states, retry caps, and logout cache cleanup.");
            Announcement a4 = saveAnnouncement(emma, null, true,
                    "Two New Public Practice Quizzes Live",
                    "Sharpen your web performance and backend fundamentals with the new community quizzes. Score 100% to earn the perfectionist bonus!");

            saveAnnouncementLike(alex, a1);
            saveAnnouncementLike(maria, a1);
            saveAnnouncementLike(alex, a2);
            saveAnnouncementLike(maria, a3);
            saveAnnouncementLike(james, a4);
            saveAnnouncementLike(alex, a4);
        }

        log.info("DevDataSeeder: ensured Phase 3 quizzes, forum threads, and announcements are seeded.");
    }

    private User lisaOrFallback(User fallback) {
        return userRepository.findByEmailIgnoreCase("lisa.brown@learner.kora.study").orElse(fallback);
    }

    private Quiz saveQuiz(User creator, String title, String description, String topic, String difficulty, boolean isPublic) {
        Quiz q = new Quiz();
        q.setCreatedBy(creator);
        q.setTitle(title);
        q.setDescription(description);
        q.setTopic(topic);
        q.setDifficulty(difficulty);
        q.setPublic(isPublic);
        return quizRepository.save(q);
    }

    private QuizQuestion saveQuestion(Quiz quiz, String prompt, List<String> options,
                                      int correctIndex, String explanation, int points, int sortOrder) {
        QuizQuestion qq = new QuizQuestion();
        qq.setQuiz(quiz);
        qq.setQuestion(prompt);
        qq.setOptions(options);
        qq.setCorrectAnswer(correctIndex);
        qq.setExplanation(explanation);
        qq.setPoints(points);
        qq.setSortOrder(sortOrder);
        return quizQuestionRepository.save(qq);
    }

    private void saveAttempt(User user, Quiz quiz, List<QuizQuestion> questions, List<Integer> choices, int timeSpent) {
        Map<String, Integer> answers = new HashMap<>();
        int score = 0;
        int totalPoints = 0;
        for (int i = 0; i < questions.size(); i++) {
            QuizQuestion qq = questions.get(i);
            totalPoints += qq.getPoints();
            int choice = choices.get(i);
            answers.put(qq.getId().toString(), choice);
            if (choice == qq.getCorrectAnswer()) {
                score += qq.getPoints();
            }
        }
        QuizAttempt a = new QuizAttempt();
        a.setUser(user);
        a.setQuiz(quiz);
        a.setScore(score);
        a.setTotalPoints(totalPoints);
        a.setAnswers(answers);
        a.setTimeSpent(timeSpent);
        a.setCompleted(true);
        quizAttemptRepository.save(a);
    }

    private ForumThread saveThread(User author, Course course, String title, String body) {
        ForumThread t = new ForumThread();
        t.setAuthor(author);
        t.setCourse(course);
        t.setTitle(title);
        t.setBody(body);
        return forumThreadRepository.save(t);
    }

    private Reply saveReply(User author, ForumThread thread, Reply parent, String body) {
        Reply r = new Reply();
        r.setAuthor(author);
        r.setThread(thread);
        r.setParentReply(parent);
        r.setBody(body);
        return replyRepository.save(r);
    }

    private void saveThreadLike(User user, ForumThread thread) {
        ThreadLike tl = new ThreadLike();
        tl.setUser(user);
        tl.setThread(thread);
        threadLikeRepository.save(tl);
    }

    private void saveReplyLike(User user, Reply reply) {
        ReplyLike rl = new ReplyLike();
        rl.setUser(user);
        rl.setReply(reply);
        replyLikeRepository.save(rl);
    }

    private Announcement saveAnnouncement(User author, Course course, boolean isPublic, String title, String content) {
        Announcement a = new Announcement();
        a.setAuthor(author);
        a.setCourse(course);
        a.setPublic(isPublic);
        a.setTitle(title);
        a.setContent(content);
        return announcementRepository.save(a);
    }

    private void saveAnnouncementLike(User user, Announcement announcement) {
        AnnouncementLike al = new AnnouncementLike();
        al.setUser(user);
        al.setAnnouncement(announcement);
        announcementLikeRepository.save(al);
    }

    private User saveUser(String name, String email, Role role, String passwordHash,
                          int totalPoints, int currentStreak, int longestStreak, LocalDate lastActivity) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setRole(role);
        u.setPasswordHash(passwordHash);
        u.setTotalPoints(totalPoints);
        u.setLevel(GamificationService.calculateLevel(totalPoints));
        u.setCurrentStreak(currentStreak);
        u.setLongestStreak(longestStreak);
        u.setLastActivityDate(lastActivity);
        return userRepository.save(u);
    }

    private Course saveCourse(String title, String description, BigDecimal price,
                              String category, String level, User creator) {
        Course c = new Course();
        c.setTitle(title);
        c.setDescription(description);
        c.setPrice(price);
        c.setStatus("published");
        c.setCategory(category);
        c.setLevel(level);
        c.setCreatedBy(creator);
        return courseRepository.save(c);
    }

    private Lesson saveLesson(Course course, String title, String description,
                              List<String> contentTypes, String textContent,
                              List<String> externalLinks, String youtubeUrl, int sortOrder) {
        Lesson l = new Lesson();
        l.setCourse(course);
        l.setTitle(title);
        l.setDescription(description);
        l.setContentTypes(contentTypes);
        l.setTextContent(textContent);
        l.setExternalLinks(externalLinks);
        if (youtubeUrl != null) {
            l.setVideoType("youtube");
            l.setYoutubeUrl(youtubeUrl);
        }
        l.setSortOrder(sortOrder);
        return lessonRepository.save(l);
    }

    private void saveEnrollment(User user, Course course, String status) {
        Enrollment e = new Enrollment();
        e.setUser(user);
        e.setCourse(course);
        e.setStatus(status);
        enrollmentRepository.save(e);
    }

    private void saveProgress(User user, Lesson lesson, int percent, int pointsEarned, int timeSpent) {
        Progress p = new Progress();
        p.setUser(user);
        p.setLesson(lesson);
        p.setPercent(percent);
        p.setPointsEarned(pointsEarned);
        p.setTimeSpent(timeSpent);
        if (percent == 100) {
            p.setCompletedAt(Instant.now());
        }
        progressRepository.save(p);
    }

    private void saveSession(User user, Lesson lesson, Course course, int duration, LocalDate date) {
        Instant end = date.atTime(14, 0).toInstant(ZoneOffset.UTC);
        LearningSession s = new LearningSession();
        s.setUser(user);
        s.setLesson(lesson);
        s.setCourse(course);
        s.setStartTime(end.minusSeconds(duration));
        s.setEndTime(end);
        s.setDuration(duration);
        s.setSessionDate(date);
        learningSessionRepository.save(s);
    }

    private void saveAchievement(User user, String type, String title, String description, int points) {
        if (achievementRepository.existsByUserIdAndType(user.getId(), type)) return;
        Achievement a = new Achievement();
        a.setUser(user);
        a.setType(type);
        a.setTitle(title);
        a.setDescription(description);
        a.setPoints(points);
        achievementRepository.save(a);
    }
}
