package com.kora;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kora.controller.AuthController;
import com.kora.controller.CourseController;
import com.kora.controller.LessonController;
import com.kora.controller.UserController;
import com.kora.exception.GlobalExceptionHandler;
import com.kora.model.Course;
import com.kora.model.Role;
import com.kora.model.User;
import com.kora.repository.AccountRepository;
import com.kora.repository.CourseRepository;
import com.kora.repository.EnrollmentRepository;
import com.kora.repository.LessonRepository;
import com.kora.repository.UserRepository;
import com.kora.security.JwtAuthenticationFilter;
import com.kora.security.JwtTokenProvider;
import com.kora.security.RestAccessDeniedHandler;
import com.kora.security.RestAuthenticationEntryPoint;
import com.kora.security.SecurityConfig;
import com.kora.service.AuthService;
import com.kora.service.CourseService;
import com.kora.service.LessonService;
import com.kora.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {AuthController.class, UserController.class, CourseController.class, LessonController.class})
@Import({
        SecurityConfig.class,
        JwtTokenProvider.class,
        JwtAuthenticationFilter.class,
        RestAuthenticationEntryPoint.class,
        RestAccessDeniedHandler.class,
        GlobalExceptionHandler.class,
        AuthService.class,
        UserService.class,
        CourseService.class,
        LessonService.class
})
class Phase1MockMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private AccountRepository accountRepository;

    @MockitoBean
    private CourseRepository courseRepository;

    @MockitoBean
    private LessonRepository lessonRepository;

    @MockitoBean
    private EnrollmentRepository enrollmentRepository;

    private User makeUser(String name, String email, Role role) {
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setName(name);
        u.setEmail(email);
        u.setRole(role);
        u.setPasswordHash(passwordEncoder.encode("password123"));
        u.setCreatedAt(Instant.now());
        u.setUpdatedAt(Instant.now());
        return u;
    }

    @Test
    void registerCreatesUserWithNullRoleAndReturnsToken() throws Exception {
        when(userRepository.existsByEmailIgnoreCase("new@kora.study")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(UUID.randomUUID());
            u.setCreatedAt(Instant.now());
            u.setUpdatedAt(Instant.now());
            return u;
        });

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "New Learner",
                                "email", "New@Kora.Study",
                                "password", "password123"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value("new@kora.study"))
                .andExpect(jsonPath("$.user.role").isEmpty())
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
    }

    @Test
    void registerRejectsDuplicateEmail() throws Exception {
        when(userRepository.existsByEmailIgnoreCase("dup@kora.study")).thenReturn(true);

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Dup User",
                                "email", "dup@kora.study",
                                "password", "password123"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").isNotEmpty());
    }

    @Test
    void loginSucceedsWithValidPasswordAndFailsWithWrongPassword() throws Exception {
        User user = makeUser("Alex", "alex@learner.kora.study", Role.STUDENT);
        when(userRepository.findByEmailIgnoreCase("alex@learner.kora.study")).thenReturn(Optional.of(user));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "alex@learner.kora.study",
                                "password", "password123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("STUDENT"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "alex@learner.kora.study",
                                "password", "wrongpass"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").isNotEmpty());
    }

    @Test
    void protectedEndpointReturnsJson401WhenUnauthenticated() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Authentication required"))
                .andExpect(jsonPath("$.timestamp").isNotEmpty());
    }

    @Test
    void roleLockAllowsFirstAssignmentAndBlocksSecond() throws Exception {
        User user = makeUser("Onboard User", "onboard@kora.study", null);
        String token = jwtTokenProvider.generateToken(user);
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        mockMvc.perform(put("/api/user/role")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "TEACHER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("TEACHER"));

        // Second attempt must fail with 409 because role is now locked
        mockMvc.perform(put("/api/user/role")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "STUDENT"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void studentCannotCreateCourseReturnsJson403() throws Exception {
        User student = makeUser("Student", "student@learner.kora.study", Role.STUDENT);
        String token = jwtTokenProvider.generateToken(student);
        when(userRepository.findById(student.getId())).thenReturn(Optional.of(student));

        mockMvc.perform(post("/api/courses")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Unauthorized Course",
                                "description", "Should fail"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.error").value("Access denied"))
                .andExpect(jsonPath("$.timestamp").isNotEmpty());
    }

    @Test
    void teacherCannotEditOrDeleteAnotherTeachersCourse() throws Exception {
        User owner = makeUser("Owner Teacher", "owner@kora.study", Role.TEACHER);
        User other = makeUser("Other Teacher", "other@kora.study", Role.TEACHER);
        String otherToken = jwtTokenProvider.generateToken(other);

        Course course = new Course();
        course.setId(UUID.randomUUID());
        course.setTitle("Owner Course");
        course.setDescription("Desc");
        course.setPrice(BigDecimal.ZERO);
        course.setStatus("published");
        course.setCategory("Systems");
        course.setLevel("beginner");
        course.setCreatedBy(owner);
        course.setCreatedAt(Instant.now());
        course.setUpdatedAt(Instant.now());

        when(userRepository.findById(other.getId())).thenReturn(Optional.of(other));
        when(courseRepository.findByIdWithCreator(course.getId())).thenReturn(Optional.of(course));

        mockMvc.perform(patch("/api/courses/" + course.getId())
                        .header("Authorization", "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("title", "Hijacked Title"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.error").value("You do not own this course"));

        mockMvc.perform(delete("/api/courses/" + course.getId())
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void publicCatalogReturnsPublishedCourses() throws Exception {
        User owner = makeUser("Sarah", "sarah.johnson@kora.study", Role.TEACHER);
        Course course = new Course();
        course.setId(UUID.randomUUID());
        course.setTitle("Distributed Systems Fundamentals");
        course.setDescription("Offline-first architecture");
        course.setPrice(BigDecimal.ZERO);
        course.setStatus("published");
        course.setCategory("Systems");
        course.setLevel("intermediate");
        course.setCreatedBy(owner);
        course.setCreatedAt(Instant.now());
        course.setUpdatedAt(Instant.now());

        when(courseRepository.findAllPublishedWithCreator()).thenReturn(List.of(course));
        when(lessonRepository.countByCourseId(course.getId())).thenReturn(4L);
        when(enrollmentRepository.countByCourseId(course.getId())).thenReturn(12L);

        mockMvc.perform(get("/api/courses/public?priceType=free&level=intermediate"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Distributed Systems Fundamentals"))
                .andExpect(jsonPath("$[0].counts.lessons").value(4))
                .andExpect(jsonPath("$[0].counts.enrollments").value(12))
                .andExpect(jsonPath("$[0].instructor.email").doesNotExist());
    }
}
