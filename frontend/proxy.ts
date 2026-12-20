import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const AUTH_PAGES = ["/login", "/signup"];

const STUDENT_PREFIXES = [
  "/student-dashboard",
  "/student",
  "/course-player",
];

const TEACHER_PREFIXES = [
  "/teacher-dashboard",
  "/teacher",
  "/create-course",
  "/manage-course",
  "/teacher-course-preview",
];

const SHARED_AUTH_PREFIXES = [
  "/ai-tutor",
  "/quiz",
  "/announcements",
  "/community-forum",
];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  // Inject Bearer token on proxied /api/* calls when missing
  if (pathname.startsWith("/api/")) {
    const requestHeaders = new Headers(request.headers);
    if (
      token?.accessToken &&
      !requestHeaders.has("authorization") &&
      !pathname.startsWith("/api/auth/session") &&
      !pathname.startsWith("/api/auth/providers") &&
      !pathname.startsWith("/api/auth/csrf") &&
      !pathname.startsWith("/api/auth/callback") &&
      !pathname.startsWith("/api/auth/signin") &&
      !pathname.startsWith("/api/auth/signout")
    ) {
      requestHeaders.set("authorization", `Bearer ${token.accessToken}`);
      return NextResponse.next({ request: { headers: requestHeaders } });
    }
    return NextResponse.next();
  }

  const isAuthPage = AUTH_PAGES.includes(pathname);
  const isOnboarding = pathname === "/onboarding";
  const isStudentRoute = matchesPrefix(pathname, STUDENT_PREFIXES);
  const isTeacherRoute = matchesPrefix(pathname, TEACHER_PREFIXES);
  const isSharedAuthRoute = matchesPrefix(pathname, SHARED_AUTH_PREFIXES);

  // Redirect signed-in users away from /login and /signup
  if (isAuthPage && token) {
    if (!token.role) {
      return NextResponse.redirect(new URL("/onboarding", request.url));
    }
    const dest = token.role === "TEACHER" ? "/teacher-dashboard" : "/student-dashboard";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  // Protected routes require authentication
  if ((isOnboarding || isStudentRoute || isTeacherRoute || isSharedAuthRoute) && !token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (token) {
    // Users without a role must finish onboarding
    if (!token.role && (isStudentRoute || isTeacherRoute || isSharedAuthRoute)) {
      return NextResponse.redirect(new URL("/onboarding", request.url));
    }

    // Users with a role cannot revisit onboarding
    if (token.role && isOnboarding) {
      const dest = token.role === "TEACHER" ? "/teacher-dashboard" : "/student-dashboard";
      return NextResponse.redirect(new URL(dest, request.url));
    }

    // Enforce role separation
    if (isStudentRoute && token.role === "TEACHER") {
      return NextResponse.redirect(new URL("/teacher-dashboard", request.url));
    }
    if (isTeacherRoute && token.role === "STUDENT") {
      return NextResponse.redirect(new URL("/student-dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/:path*",
    "/login",
    "/signup",
    "/onboarding",
    "/student-dashboard/:path*",
    "/student/:path*",
    "/course-player/:path*",
    "/teacher-dashboard/:path*",
    "/teacher/:path*",
    "/create-course/:path*",
    "/manage-course/:path*",
    "/teacher-course-preview/:path*",
    "/ai-tutor/:path*",
    "/quiz/:path*",
    "/announcements/:path*",
    "/community-forum/:path*",
  ],
};
