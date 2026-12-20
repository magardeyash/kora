package com.kora.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kora.dto.AiDtos.AiTutorResponse;
import com.kora.dto.AiDtos.ChatMessage;
import com.kora.dto.QuizDtos.CreateQuizQuestionRequest;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AiServiceTest {
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final LocalAiEngine localEngine = new LocalAiEngine();

    @Test
    void stripCodeFencesAndExtractJson() {
        String fenced = """
                ```json
                {"overallScore": 82, "correctConcepts": ["index"], "missingConcepts": [], "incorrectConcepts": [], "suggestions": [], "encouragement": "Nice!"}
                ```
                """;
        String obj = AiJsonUtils.extractJsonObject(fenced);
        assertTrue(obj.startsWith("{") && obj.endsWith("}"));

        String array = AiJsonUtils.extractJsonArray("Sure! Here you go:\n```json\n[1, 2, 3]\n```");
        assertEquals("[1, 2, 3]", array);

        assertThrows(IllegalArgumentException.class, () -> AiJsonUtils.extractJsonObject("no json here"));
    }

    @Test
    void rejectsPlaceholderApiKeys() {
        assertFalse(AiJsonUtils.isConfiguredKey(null));
        assertFalse(AiJsonUtils.isConfiguredKey(""));
        assertFalse(AiJsonUtils.isConfiguredKey("placeholder-disabled"));
        assertFalse(AiJsonUtils.isConfiguredKey("your-gemini-key"));
        assertTrue(AiJsonUtils.isConfiguredKey("gsk_real_looking_key_12345"));
    }

    @Test
    void fallsBackThroughChainToLocalWhenRemoteProvidersFail() {
        AiProviderClient failingGemini = new AiProviderClient() {
            @Override public String name() { return "gemini"; }
            @Override public boolean isAvailable() { return true; }
            @Override public String generate(String sys, String user, boolean fast) {
                throw new RuntimeException("Gemini timeout");
            }
        };
        AiProviderClient failingGroq = new AiProviderClient() {
            @Override public String name() { return "groq"; }
            @Override public boolean isAvailable() { return true; }
            @Override public String generate(String sys, String user, boolean fast) {
                throw new RuntimeException("Groq rate limit");
            }
        };

        AiService service = new AiService(List.of(failingGemini, failingGroq), localEngine, objectMapper);
        AiTutorResponse response = service.chat(List.of(new ChatMessage("user", "Explain indexes in SQL")), "concept");

        assertEquals("local", response.provider());
        assertTrue(response.message().contains("Explain indexes in SQL"));
    }

    @Test
    void retriesOnceOnInvalidJsonThenSucceeds() {
        AtomicInteger calls = new AtomicInteger(0);
        AiProviderClient flakyProvider = new AiProviderClient() {
            @Override public String name() { return "gemini"; }
            @Override public boolean isAvailable() { return true; }
            @Override public String generate(String sys, String user, boolean fast) {
                if (calls.incrementAndGet() == 1) {
                    return "Oops, not JSON at all!";
                }
                return """
                        ```json
                        [
                          {"question":"Q1?","options":["A","B","C","D"],"correctAnswer":0,"explanation":"E1","points":10},
                          {"question":"Q2?","options":["A","B","C","D"],"correctAnswer":1,"explanation":"E2","points":10},
                          {"question":"Q3?","options":["A","B","C","D"],"correctAnswer":2,"explanation":"E3","points":10}
                        ]
                        ```
                        """;
            }
        };

        AiService service = new AiService(List.of(flakyProvider), localEngine, objectMapper);
        var result = service.generateQuizQuestions("Java", "medium", 3);

        assertEquals(2, calls.get());
        assertEquals("gemini", result.provider());
        assertEquals(3, result.questions().size());
    }

    @Test
    void usesSecondProviderWhenFirstIsUnavailable() {
        AiProviderClient unavailable = new AiProviderClient() {
            @Override public String name() { return "gemini"; }
            @Override public boolean isAvailable() { return false; }
            @Override public String generate(String sys, String user, boolean fast) {
                throw new AssertionError("Should not be called");
            }
        };
        AiProviderClient groq = new AiProviderClient() {
            @Override public String name() { return "groq"; }
            @Override public boolean isAvailable() { return true; }
            @Override public String generate(String sys, String user, boolean fast) {
                return "{\"overallScore\":90,\"correctConcepts\":[\"join\"],\"missingConcepts\":[],\"incorrectConcepts\":[],\"suggestions\":[],\"encouragement\":\"Great\"}";
            }
        };

        AiService service = new AiService(List.of(unavailable, groq), localEngine, objectMapper);
        var result = service.analyzeRevision("SQL", "A join combines rows from two tables.");

        assertEquals("groq", result.provider());
        assertEquals(90, result.feedback().overallScore());
        assertEquals(List.of("join"), result.feedback().correctConcepts());
    }

    @Test
    void localQuizGeneratorRespectsCountAndDifficultyPoints() {
        List<CreateQuizQuestionRequest> easy = localEngine.generateQuiz("Spring Boot", "easy", 5);
        assertEquals(5, easy.size());
        easy.forEach(q -> {
            assertEquals(4, q.options().size());
            assertTrue(q.correctAnswer() >= 0 && q.correctAnswer() < 4);
            assertEquals(5, q.points());
        });

        List<CreateQuizQuestionRequest> hard = localEngine.generateQuiz("Custom Topic", "hard", 8);
        assertEquals(8, hard.size());
        hard.forEach(q -> assertEquals(15, q.points()));
    }

    @Test
    void localRevisionAnalyzerScoresKeywordCoverage() {
        var rich = localEngine.analyzeRevision(
                "SQL",
                "A table stores rows, an index speeds up a query, a join links tables, a constraint protects data, and a transaction keeps updates atomic.");
        var weak = localEngine.analyzeRevision("SQL", "Tables.");

        assertTrue(rich.overallScore() > weak.overallScore());
        assertTrue(rich.correctConcepts().contains("index"));
        assertFalse(weak.missingConcepts().isEmpty());
    }
}
