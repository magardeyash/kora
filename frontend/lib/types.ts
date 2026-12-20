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
