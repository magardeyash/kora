package com.kora.controller;

import com.kora.dto.LearningDtos.StudentDashboardStatsResponse;
import com.kora.dto.LearningDtos.TeacherDashboardStatsResponse;
import com.kora.security.UserPrincipal;
import com.kora.service.DashboardService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class DashboardController {
    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/dashboard/stats")
    public StudentDashboardStatsResponse studentStats(@AuthenticationPrincipal UserPrincipal principal) {
        return dashboardService.getStudentStats(principal);
    }

    @GetMapping("/dashboard/teacher-analytics")
    public TeacherDashboardStatsResponse teacherAnalytics(@AuthenticationPrincipal UserPrincipal principal) {
        return dashboardService.getTeacherAnalytics(principal);
    }

    @GetMapping("/teacher/stats")
    public TeacherDashboardStatsResponse teacherStats(@AuthenticationPrincipal UserPrincipal principal) {
        return dashboardService.getTeacherAnalytics(principal);
    }
}
