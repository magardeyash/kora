package com.kora.seed;

import com.kora.model.Achievement;
import com.kora.model.Course;
import com.kora.model.Enrollment;
import com.kora.model.LearningSession;
import com.kora.model.Lesson;
import com.kora.model.Progress;
import com.kora.model.Role;
import com.kora.model.User;
import com.kora.repository.AchievementRepository;
import com.kora.repository.CourseRepository;
import com.kora.repository.EnrollmentRepository;
import com.kora.repository.LearningSessionRepository;
import com.kora.repository.LessonRepository;
import com.kora.repository.ProgressRepository;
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
import java.util.List;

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
    private final PasswordEncoder passwordEncoder;

    public DevDataSeeder(
            UserRepository userRepository,
            CourseRepository courseRepository,
            LessonRepository lessonRepository,
            EnrollmentRepository enrollmentRepository,
            ProgressRepository progressRepository,
            LearningSessionRepository learningSessionRepository,
            AchievementRepository achievementRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.progressRepository = progressRepository;
        this.learningSessionRepository = learningSessionRepository;
        this.achievementRepository = achievementRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.existsByEmailIgnoreCase("sarah.johnson@kora.study")) {
            log.info("DevDataSeeder: seed data already present, skipping.");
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
