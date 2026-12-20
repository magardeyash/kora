/** @type {import('next').NextConfig} */
const backendUrl = (process.env.BACKEND_URL || "http://localhost:8080").replace(/\/$/, "");

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/student", destination: "/student-dashboard", permanent: true },
      { source: "/teacher", destination: "/teacher-dashboard", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "geolocation=(), microphone=(), camera=()" },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/api/health", destination: `${backendUrl}/api/health` },
        { source: "/api/auth/login", destination: `${backendUrl}/api/auth/login` },
        { source: "/api/auth/register", destination: `${backendUrl}/api/auth/register` },
        { source: "/api/auth/oauth-sync", destination: `${backendUrl}/api/auth/oauth-sync` },
        { source: "/api/auth/me", destination: `${backendUrl}/api/auth/me` },
        { source: "/api/user/:path*", destination: `${backendUrl}/api/user/:path*` },
        { source: "/api/courses/:path*", destination: `${backendUrl}/api/courses/:path*` },
        { source: "/api/courses", destination: `${backendUrl}/api/courses` },
        { source: "/api/lessons/:path*", destination: `${backendUrl}/api/lessons/:path*` },
        { source: "/api/lessons", destination: `${backendUrl}/api/lessons` },
        { source: "/api/enrollments/:path*", destination: `${backendUrl}/api/enrollments/:path*` },
        { source: "/api/enrollments", destination: `${backendUrl}/api/enrollments` },
        { source: "/api/progress/:path*", destination: `${backendUrl}/api/progress/:path*` },
        { source: "/api/progress", destination: `${backendUrl}/api/progress` },
        { source: "/api/learning-time/:path*", destination: `${backendUrl}/api/learning-time/:path*` },
        { source: "/api/learning-time", destination: `${backendUrl}/api/learning-time` },
        { source: "/api/dashboard/:path*", destination: `${backendUrl}/api/dashboard/:path*` },
        { source: "/api/teacher/:path*", destination: `${backendUrl}/api/teacher/:path*` },
        { source: "/api/gamification/:path*", destination: `${backendUrl}/api/gamification/:path*` },
        { source: "/api/forum/:path*", destination: `${backendUrl}/api/forum/:path*` },
        { source: "/api/announcements/:path*", destination: `${backendUrl}/api/announcements/:path*` },
        { source: "/api/announcements", destination: `${backendUrl}/api/announcements` },
        { source: "/api/quiz/:path*", destination: `${backendUrl}/api/quiz/:path*` },
        { source: "/api/quiz", destination: `${backendUrl}/api/quiz` },
        { source: "/api/ai-tutor/:path*", destination: `${backendUrl}/api/ai-tutor/:path*` },
        { source: "/api/ai-tutor", destination: `${backendUrl}/api/ai-tutor` },
        { source: "/api/revision/:path*", destination: `${backendUrl}/api/revision/:path*` },
      ],
    };
  },
};

export default nextConfig;
