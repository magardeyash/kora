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
