-- Kora initial schema (19 tables)
-- Single source of truth: Hibernate runs with ddl-auto=validate.
-- Idiomatic PostgreSQL: snake_case, plural table names, UUID PKs, varchar + CHECK constraints.

CREATE TABLE users (
    id                 UUID PRIMARY KEY,
    name               VARCHAR(120) NOT NULL,
    email              VARCHAR(255) NOT NULL,
    email_verified     TIMESTAMPTZ,
    image              TEXT,
    role               VARCHAR(20),
    password_hash      VARCHAR(255),
    total_points       INTEGER NOT NULL DEFAULT 0,
    level              INTEGER NOT NULL DEFAULT 1,
    current_streak     INTEGER NOT NULL DEFAULT 0,
    longest_streak     INTEGER NOT NULL DEFAULT 0,
    last_activity_date DATE,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT ck_users_email_lowercase CHECK (email = LOWER(email)),
    CONSTRAINT ck_users_role CHECK (role IS NULL OR role IN ('STUDENT', 'TEACHER')),
    CONSTRAINT ck_users_total_points CHECK (total_points >= 0),
    CONSTRAINT ck_users_level CHECK (level >= 1),
    CONSTRAINT ck_users_streaks CHECK (current_streak >= 0 AND longest_streak >= 0)
);

CREATE TABLE accounts (
    id                  UUID PRIMARY KEY,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider            VARCHAR(50) NOT NULL,
    provider_account_id VARCHAR(255) NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_accounts_provider_account UNIQUE (provider, provider_account_id)
);
CREATE INDEX idx_accounts_user_id ON accounts(user_id);

CREATE TABLE courses (
    id            UUID PRIMARY KEY,
    title         VARCHAR(200) NOT NULL,
    description   TEXT NOT NULL DEFAULT '',
    price         NUMERIC(10, 2) NOT NULL DEFAULT 0,
    status        VARCHAR(20) NOT NULL DEFAULT 'draft',
    category      VARCHAR(80) NOT NULL DEFAULT 'General',
    level         VARCHAR(20) NOT NULL DEFAULT 'beginner',
    created_by_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_courses_price CHECK (price >= 0),
    CONSTRAINT ck_courses_status CHECK (status IN ('draft', 'published', 'archived')),
    CONSTRAINT ck_courses_level CHECK (level IN ('beginner', 'intermediate', 'advanced'))
);
CREATE INDEX idx_courses_created_by_id ON courses(created_by_id);
CREATE INDEX idx_courses_status ON courses(status);

CREATE TABLE lessons (
    id              UUID PRIMARY KEY,
    course_id       UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title           VARCHAR(200) NOT NULL,
    description     TEXT NOT NULL DEFAULT '',
    content_types   TEXT[] NOT NULL DEFAULT '{}',
    text_content    TEXT,
    external_links  TEXT[] NOT NULL DEFAULT '{}',
    video_type      VARCHAR(20),
    video_url       TEXT,
    video_public_id VARCHAR(255),
    youtube_url     TEXT,
    sort_order      INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_lessons_video_type CHECK (video_type IS NULL OR video_type IN ('upload', 'youtube')),
    CONSTRAINT ck_lessons_sort_order CHECK (sort_order >= 0)
);
CREATE INDEX idx_lessons_course_id ON lessons(course_id);
CREATE INDEX idx_lessons_course_sort ON lessons(course_id, sort_order);

CREATE TABLE enrollments (
    id         UUID PRIMARY KEY,
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id  UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    status     VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_enrollments_user_course UNIQUE (user_id, course_id),
    CONSTRAINT ck_enrollments_status CHECK (status IN ('active', 'completed', 'canceled'))
);
CREATE INDEX idx_enrollments_user_id ON enrollments(user_id);
CREATE INDEX idx_enrollments_course_id ON enrollments(course_id);

CREATE TABLE progress (
    id            UUID PRIMARY KEY,
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id     UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    percent       INTEGER NOT NULL DEFAULT 0,
    completed_at  TIMESTAMPTZ,
    points_earned INTEGER NOT NULL DEFAULT 0,
    time_spent    INTEGER NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_progress_user_lesson UNIQUE (user_id, lesson_id),
    CONSTRAINT ck_progress_percent CHECK (percent >= 0 AND percent <= 100),
    CONSTRAINT ck_progress_points_earned CHECK (points_earned >= 0),
    CONSTRAINT ck_progress_time_spent CHECK (time_spent >= 0)
);
CREATE INDEX idx_progress_user_id ON progress(user_id);
CREATE INDEX idx_progress_lesson_id ON progress(lesson_id);

CREATE TABLE learning_sessions (
    id           UUID PRIMARY KEY,
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id    UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    course_id    UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    start_time   TIMESTAMPTZ NOT NULL,
    end_time     TIMESTAMPTZ NOT NULL,
    duration     INTEGER NOT NULL,
    session_date DATE NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_learning_sessions_duration CHECK (duration >= 0)
);
CREATE INDEX idx_learning_sessions_user_date ON learning_sessions(user_id, session_date);
CREATE INDEX idx_learning_sessions_lesson_id ON learning_sessions(lesson_id);
CREATE INDEX idx_learning_sessions_course_id ON learning_sessions(course_id);

CREATE TABLE threads (
    id         UUID PRIMARY KEY,
    title      VARCHAR(200) NOT NULL,
    body       TEXT NOT NULL,
    author_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id  UUID REFERENCES courses(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_threads_author_id ON threads(author_id);
CREATE INDEX idx_threads_course_id ON threads(course_id);

CREATE TABLE replies (
    id              UUID PRIMARY KEY,
    body            TEXT NOT NULL,
    author_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    thread_id       UUID NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
    parent_reply_id UUID REFERENCES replies(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_replies_author_id ON replies(author_id);
CREATE INDEX idx_replies_thread_id ON replies(thread_id);
CREATE INDEX idx_replies_parent_reply_id ON replies(parent_reply_id);

CREATE TABLE thread_likes (
    id         UUID PRIMARY KEY,
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    thread_id  UUID NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_thread_likes_user_thread UNIQUE (user_id, thread_id)
);
CREATE INDEX idx_thread_likes_user_id ON thread_likes(user_id);
CREATE INDEX idx_thread_likes_thread_id ON thread_likes(thread_id);

CREATE TABLE reply_likes (
    id         UUID PRIMARY KEY,
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reply_id   UUID NOT NULL REFERENCES replies(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_reply_likes_user_reply UNIQUE (user_id, reply_id)
);
CREATE INDEX idx_reply_likes_user_id ON reply_likes(user_id);
CREATE INDEX idx_reply_likes_reply_id ON reply_likes(reply_id);

CREATE TABLE achievements (
    id          UUID PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(60) NOT NULL,
    title       VARCHAR(120) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    points      INTEGER NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_achievements_user_type UNIQUE (user_id, type)
);
CREATE INDEX idx_achievements_user_id ON achievements(user_id);

CREATE TABLE quizzes (
    id            UUID PRIMARY KEY,
    created_by_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title         VARCHAR(200) NOT NULL,
    description   TEXT NOT NULL DEFAULT '',
    topic         VARCHAR(120) NOT NULL,
    difficulty    VARCHAR(20) NOT NULL DEFAULT 'medium',
    is_public     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_quizzes_difficulty CHECK (difficulty IN ('easy', 'medium', 'hard'))
);
CREATE INDEX idx_quizzes_created_by_id ON quizzes(created_by_id);

CREATE TABLE quiz_questions (
    id             UUID PRIMARY KEY,
    quiz_id        UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    question       TEXT NOT NULL,
    options        TEXT[] NOT NULL,
    correct_answer INTEGER NOT NULL,
    explanation    TEXT NOT NULL DEFAULT '',
    points         INTEGER NOT NULL DEFAULT 10,
    sort_order     INTEGER NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_quiz_questions_correct_answer CHECK (correct_answer >= 0 AND correct_answer < ARRAY_LENGTH(options, 1)),
    CONSTRAINT ck_quiz_questions_points CHECK (points >= 0)
);
CREATE INDEX idx_quiz_questions_quiz_id ON quiz_questions(quiz_id);

CREATE TABLE quiz_attempts (
    id           UUID PRIMARY KEY,
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quiz_id      UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    score        INTEGER NOT NULL DEFAULT 0,
    total_points INTEGER NOT NULL DEFAULT 0,
    answers      JSONB NOT NULL DEFAULT '{}'::jsonb,
    time_spent   INTEGER NOT NULL DEFAULT 0,
    completed    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_quiz_attempts_score CHECK (score >= 0),
    CONSTRAINT ck_quiz_attempts_total_points CHECK (total_points >= 0),
    CONSTRAINT ck_quiz_attempts_time_spent CHECK (time_spent >= 0)
);
CREATE INDEX idx_quiz_attempts_user_id ON quiz_attempts(user_id);
CREATE INDEX idx_quiz_attempts_quiz_id ON quiz_attempts(quiz_id);

CREATE TABLE announcements (
    id         UUID PRIMARY KEY,
    title      VARCHAR(200) NOT NULL,
    content    TEXT NOT NULL,
    author_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id  UUID REFERENCES courses(id) ON DELETE CASCADE,
    is_public  BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_announcements_author_id ON announcements(author_id);
CREATE INDEX idx_announcements_course_id ON announcements(course_id);

CREATE TABLE announcement_likes (
    id              UUID PRIMARY KEY,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    announcement_id UUID NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_announcement_likes_user_announcement UNIQUE (user_id, announcement_id)
);
CREATE INDEX idx_announcement_likes_user_id ON announcement_likes(user_id);
CREATE INDEX idx_announcement_likes_announcement_id ON announcement_likes(announcement_id);

CREATE TABLE revision_sessions (
    id          UUID PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id   UUID REFERENCES courses(id) ON DELETE SET NULL,
    topic       VARCHAR(200) NOT NULL,
    explanation TEXT NOT NULL,
    score       INTEGER NOT NULL,
    feedback    JSONB NOT NULL DEFAULT '{}'::jsonb,
    duration    INTEGER NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_revision_sessions_score CHECK (score >= 0 AND score <= 100),
    CONSTRAINT ck_revision_sessions_duration CHECK (duration >= 0)
);
CREATE INDEX idx_revision_sessions_user_id ON revision_sessions(user_id);
CREATE INDEX idx_revision_sessions_course_id ON revision_sessions(course_id);

CREATE TABLE revision_streaks (
    id                 UUID PRIMARY KEY,
    user_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    current_streak     INTEGER NOT NULL DEFAULT 0,
    longest_streak     INTEGER NOT NULL DEFAULT 0,
    last_revision_date DATE,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_revision_streaks_user_id UNIQUE (user_id),
    CONSTRAINT ck_revision_streaks_values CHECK (current_streak >= 0 AND longest_streak >= 0)
);
