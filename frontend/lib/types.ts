export type UserRole = "STUDENT" | "TEACHER" | null;

export interface UserDto {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: UserRole;
  totalPoints: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  lastActivityDate?: string | null;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: UserDto;
}

export interface CourseInstructor {
  id: string;
  name: string;
  image?: string | null;
}

export interface CourseCounts {
  lessons: number;
  enrollments: number;
}

export interface CourseDto {
  id: string;
  title: string;
  description: string;
  price: number;
  status: "draft" | "published" | "archived";
  category: string;
  level: "beginner" | "intermediate" | "advanced";
  instructor: CourseInstructor;
  counts: CourseCounts;
  createdAt: string;
  updatedAt: string;
}

export interface LessonDto {
  id: string;
  courseId: string;
  title: string;
  description: string;
  contentTypes: string[];
  textContent?: string | null;
  externalLinks: string[];
  videoType?: "upload" | "youtube" | null;
  videoUrl?: string | null;
  videoPublicId?: string | null;
  youtubeUrl?: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface EnrollmentDto {
  id: string;
  userId: string;
  courseId: string;
  status: "active" | "completed" | "canceled";
  course: CourseDto;
  completedLessons: number;
  totalLessons: number;
  progressPercent: number;
  timeSpentSeconds: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProgressDto {
  id: string;
  userId: string;
  lessonId: string;
  courseId: string;
  percent: number;
  completedAt?: string | null;
  pointsEarned: number;
  timeSpent: number;
  createdAt: string;
  updatedAt: string;
}

export interface AchievementDto {
  id: string;
  type: string;
  title: string;
  description: string;
  points: number;
  createdAt: string;
}

export interface AchievementDefinitionDto {
  type: string;
  title: string;
  description: string;
  points: number;
  unlocked: boolean;
  unlockedAt?: string | null;
}

export interface ProgressResponse {
  progress: ProgressDto;
  pointsEarned: number;
  totalPoints: number;
  newLevel: number;
  newAchievements: AchievementDto[];
  courseCompleted: boolean;
}

export interface DailyLearningPoint {
  date: string;
  label: string;
  seconds: number;
  hours: number;
}

export interface LearningTimeStatsResponse {
  dailyData: DailyLearningPoint[];
  totalHours: number;
  avgHoursPerDay: number;
  totalSeconds: number;
}

export interface GamificationStatsResponse {
  totalPoints: number;
  level: number;
  levelFloor: number;
  pointsForNextLevel: number;
  progressToNextLevel: number;
  currentStreak: number;
  longestStreak: number;
  lastActivityDate?: string | null;
  unlockedAchievements: AchievementDto[];
  allAchievements: AchievementDefinitionDto[];
  newAchievements: AchievementDto[];
  pointsAwarded: number;
}

export interface LeaderboardEntryDto {
  rank: number;
  userId: string;
  name: string;
  image?: string | null;
  totalPoints: number;
  level: number;
  currentStreak: number;
}

export interface CourseProgressItemDto {
  courseId: string;
  title: string;
  category: string;
  level: string;
  instructorName: string;
  enrollmentStatus: string;
  totalLessons: number;
  completedLessons: number;
  progressPercent: number;
  timeSpentSeconds: number;
  lastUpdated: string;
}

export interface StudentDashboardStatsResponse {
  activeCourses: number;
  completedCourses: number;
  averageProgress: number;
  lessonsCompleted: number;
  learningHours: number;
  totalPoints: number;
  level: number;
  progressToNextLevel: number;
  currentStreak: number;
  longestStreak: number;
  courseProgresses: CourseProgressItemDto[];
  dailyData: DailyLearningPoint[];
}

export interface TeacherCourseAnalyticsDto {
  courseId: string;
  title: string;
  status: string;
  category: string;
  enrollments: number;
  lessons: number;
  averageProgress: number;
  completions: number;
  revenue: number;
}

export interface TeacherDashboardStatsResponse {
  totalCourses: number;
  publishedCourses: number;
  draftCourses: number;
  totalLessons: number;
  totalEnrollments: number;
  completedEnrollments: number;
  uniqueStudents: number;
  averageProgress: number;
  totalRevenue: number;
  courseAnalytics: TeacherCourseAnalyticsDto[];
}

export interface QuizAuthorSummary {
  id: string;
  name: string;
  image?: string | null;
}

export interface QuizSummaryDto {
  id: string;
  title: string;
  description: string;
  topic: string;
  difficulty: "easy" | "medium" | "hard";
  isPublic: boolean;
  questionCount: number;
  totalPoints: number;
  createdBy: QuizAuthorSummary;
  createdAt: string;
  updatedAt: string;
}

export interface QuizQuestionDto {
  id: string;
  question: string;
  options: string[];
  correctAnswer?: number | null;
  explanation?: string | null;
  points: number;
  sortOrder: number;
}

export interface QuizDetailDto {
  id: string;
  title: string;
  description: string;
  topic: string;
  difficulty: "easy" | "medium" | "hard";
  isPublic: boolean;
  answersRevealed: boolean;
  isOwner: boolean;
  hasAttempted: boolean;
  totalPoints: number;
  createdBy: QuizAuthorSummary;
  questions: QuizQuestionDto[];
  createdAt: string;
  updatedAt: string;
}

export interface QuizAttemptDto {
  id: string;
  quizId: string;
  quizTitle: string;
  quizTopic: string;
  difficulty: "easy" | "medium" | "hard";
  userId: string;
  score: number;
  totalPoints: number;
  percentage: number;
  isPerfect: boolean;
  answers: Record<string, number>;
  timeSpent: number;
  completed: boolean;
  createdAt: string;
}

export interface SubmitQuizAttemptResponse {
  attempt: QuizAttemptDto;
  pointsEarned: number;
  totalPoints: number;
  newLevel: number;
  newAchievements: AchievementDto[];
  questions: QuizQuestionDto[];
}

export interface QuizLeaderboardEntryDto {
  rank: number;
  userId: string;
  name: string;
  image?: string | null;
  bestScore: number;
  totalPoints: number;
  percentage: number;
  timeSpent: number;
  achievedAt: string;
}

export interface ForumAuthorDto {
  id: string;
  name: string;
  image?: string | null;
  role?: string | null;
}

export interface CourseRefDto {
  id: string;
  title: string;
}

export interface ThreadDto {
  id: string;
  title: string;
  body: string;
  author: ForumAuthorDto;
  course?: CourseRefDto | null;
  replyCount: number;
  likesCount: number;
  isLiked: boolean;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReplyDto {
  id: string;
  threadId: string;
  parentReplyId?: string | null;
  body: string;
  author: ForumAuthorDto;
  likesCount: number;
  isLiked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PagedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  pages: number;
}

export interface LikeToggleResponse {
  likesCount: number;
  isLiked: boolean;
}

export interface AnnouncementDto {
  id: string;
  title: string;
  content: string;
  author: QuizAuthorSummary;
  course?: CourseRefDto | null;
  isPublic: boolean;
  likesCount: number;
  isLiked: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AiTutorMode = "general" | "concept" | "practice" | "debate";

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
  provider?: string;
  createdAt: string;
}

export interface AiTutorResponse {
  message: string;
  provider: string;
}

export interface GenerateQuizResponse {
  success: boolean;
  quizId: string;
  provider: string;
  quiz: QuizDetailDto;
}

export interface RevisionFeedback {
  overallScore: number;
  correctConcepts: string[];
  missingConcepts: string[];
  incorrectConcepts: string[];
  suggestions: string[];
  encouragement: string;
}

export interface RevisionAnalyzeResponse {
  feedback: RevisionFeedback;
  provider: string;
}

export interface RevisionStreakDto {
  currentStreak: number;
  longestStreak: number;
  lastRevisionDate?: string | null;
}

export interface RevisionSessionDto {
  id: string;
  courseId?: string | null;
  courseTitle?: string | null;
  topic: string;
  explanation: string;
  score: number;
  feedback: Record<string, unknown>;
  duration: number;
  createdAt: string;
}

export interface RevisionSaveResponse {
  session: RevisionSessionDto;
  pointsEarned: number;
  totalPoints: number;
  newLevel: number;
  streak: RevisionStreakDto;
  newAchievements: AchievementDto[];
}

export interface RevisionHistoryResponse {
  sessions: RevisionSessionDto[];
  streak: RevisionStreakDto;
  totalSessions: number;
  averageScore: number;
}
