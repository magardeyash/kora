package com.kora.ai;

import com.kora.dto.AiDtos.ChatMessage;
import com.kora.dto.AiDtos.RevisionFeedback;
import com.kora.dto.QuizDtos.CreateQuizQuestionRequest;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Deterministic local AI engine. Always available when external providers are unconfigured or fail.
 * Responses using this engine always report provider = "local".
 */
@Component
public class LocalAiEngine {
    private record BankQuestion(String question, List<String> options, int correctAnswer, String explanation) {}

    private static final List<BankQuestion> JAVA_BANK = List.of(
            new BankQuestion(
                    "Which Java keyword prevents a class from being subclassed?",
                    List.of("static", "final", "abstract", "sealed-open"),
                    1,
                    "Declaring a class final stops any other class from extending it."
            ),
            new BankQuestion(
                    "What is the primary benefit of Java records introduced in Java 16?",
                    List.of("Mutable global state", "Concise immutable data carriers", "Multiple class inheritance", "Manual garbage collection"),
                    1,
                    "Records automatically generate constructors, accessors, equals, hashCode, and toString for immutable data."
            ),
            new BankQuestion(
                    "Which collection guarantees unique elements without preserving insertion order by default?",
                    List.of("ArrayList", "HashSet", "LinkedList", "Vector"),
                    1,
                    "HashSet stores unique elements backed by a hash table without guaranteed iteration order."
            ),
            new BankQuestion(
                    "What does the JVM garbage collector primarily manage?",
                    List.of("CPU clock speed", "Heap memory allocation and reclamation", "Disk partitions", "Network sockets"),
                    1,
                    "The GC automatically frees unreachable objects allocated on the JVM heap."
            ),
            new BankQuestion(
                    "Which interface must a class implement to be used in a try-with-resources statement?",
                    List.of("Serializable", "Cloneable", "AutoCloseable", "Comparable"),
                    2,
                    "try-with-resources automatically calls close() on objects implementing AutoCloseable."
            )
    );

    private static final List<BankQuestion> SPRING_BANK = List.of(
            new BankQuestion(
                    "Which annotation marks a Spring service bean in the business logic layer?",
                    List.of("@Entity", "@Service", "@Table", "@Id"),
                    1,
                    "@Service is a specialization of @Component indicating the business service layer."
            ),
            new BankQuestion(
                    "Why is constructor injection preferred over field injection in Spring Boot?",
                    List.of("It disables transactions", "It supports immutability and easier unit testing", "It skips dependency resolution", "It requires XML config"),
                    1,
                    "Constructor injection makes dependencies explicit, final, and straightforward to pass in unit tests."
            ),
            new BankQuestion(
                    "What does spring.jpa.hibernate.ddl-auto=validate do at startup?",
                    List.of("Drops all tables", "Creates new tables automatically", "Verifies entities match the existing schema", "Disables Flyway"),
                    2,
                    "validate ensures the JPA entity mappings match the database schema managed by Flyway."
            ),
            new BankQuestion(
                    "Which annotation handles exceptions across all Spring MVC controllers?",
                    List.of("@RestControllerAdvice", "@RequestMapping", "@PathVariable", "@Bean"),
                    0,
                    "@RestControllerAdvice centralizes exception handling and returns structured JSON responses."
            ),
            new BankQuestion(
                    "In Spring Security stateless JWT APIs, which SessionCreationPolicy is used?",
                    List.of("ALWAYS", "IF_REQUIRED", "STATELESS", "NEVER_CACHE"),
                    2,
                    "STATELESS prevents Spring Security from creating HTTP sessions for JWT-authenticated requests."
            )
    );

    private static final List<BankQuestion> JS_REACT_BANK = List.of(
            new BankQuestion(
                    "Which React hook runs side effects after rendering?",
                    List.of("useMemo", "useEffect", "useId", "useRef"),
                    1,
                    "useEffect synchronizes React components with external systems after commit."
            ),
            new BankQuestion(
                    "Why should list items in React have stable key props?",
                    List.of("To enable CSS grid", "To help React reconcile changes accurately", "To compress network payloads", "To bypass TypeScript"),
                    1,
                    "Stable keys allow React to match elements across renders without unnecessary remounts."
            ),
            new BankQuestion(
                    "What does Array.prototype.map return?",
                    List.of("The mutated original array", "A new array of the same length", "A boolean value", "An object dictionary"),
                    1,
                    "map creates a new array populated with the results of calling a callback on every element."
            ),
            new BankQuestion(
                    "What does Promise.all do if one promise rejects?",
                    List.of("Ignores the error silently", "Rejects immediately with that reason", "Retries three times", "Returns null"),
                    1,
                    "Promise.all fails fast when any input promise rejects."
            ),
            new BankQuestion(
                    "Which directive marks a file as a Client Component in Next.js App Router?",
                    List.of("\"use server\"", "\"use client\"", "\"use browser\"", "\"use effect\""),
                    1,
                    "\"use client\" at the top of a module declares the client boundary in Next.js."
            )
    );

    private static final List<BankQuestion> PYTHON_BANK = List.of(
            new BankQuestion(
                    "Which Python data structure is immutable?",
                    List.of("list", "dict", "set", "tuple"),
                    3,
                    "Tuples cannot be modified after creation, unlike lists, sets, or dicts."
            ),
            new BankQuestion(
                    "What does a list comprehension provide in Python?",
                    List.of("A concise way to build lists", "A threading lock", "A database migration tool", "A binary compiler"),
                    0,
                    "List comprehensions offer compact syntax for transforming and filtering iterables into a list."
            ),
            new BankQuestion(
                    "What keyword defines a generator function that yields values lazily?",
                    List.of("return", "yield", "async", "emit"),
                    1,
                    "yield pauses the function and produces one value at a time."
            ),
            new BankQuestion(
                    "What is the time complexity of average dictionary key lookup in Python?",
                    List.of("O(1)", "O(n)", "O(n log n)", "O(n^2)"),
                    0,
                    "Python dicts are hash tables with average-case constant-time key lookups."
            ),
            new BankQuestion(
                    "Which statement ensures a file handle is closed automatically?",
                    List.of("for f in open():", "with open(...) as f:", "try open(...):", "using open(...):"),
                    1,
                    "The with context manager guarantees cleanup even when an exception occurs."
            )
    );

    private static final List<BankQuestion> SQL_BANK = List.of(
            new BankQuestion(
                    "Which SQL constraint guarantees no duplicate values across a column or column pair?",
                    List.of("INDEX", "UNIQUE", "DEFAULT", "CHECK"),
                    1,
                    "UNIQUE enforces uniqueness at the database level."
            ),
            new BankQuestion(
                    "What is the difference between INNER JOIN and LEFT JOIN?",
                    List.of("INNER keeps unmatched left rows", "LEFT keeps all left rows even without a match", "They are identical", "LEFT sorts rows automatically"),
                    1,
                    "LEFT JOIN preserves every row from the left table and fills unmatched right columns with NULL."
            ),
            new BankQuestion(
                    "Which clause filters grouped rows after GROUP BY?",
                    List.of("WHERE", "HAVING", "ORDER BY", "LIMIT"),
                    1,
                    "HAVING filters aggregated groups, whereas WHERE filters individual rows before grouping."
            ),
            new BankQuestion(
                    "Why add an index to a foreign key column?",
                    List.of("To disable joins", "To speed up joins and cascading lookups", "To encrypt data", "To remove null values"),
                    1,
                    "Indexing foreign keys avoids full table scans during joins, deletes, and lookups."
            ),
            new BankQuestion(
                    "Which SQL command modifies existing rows in a table?",
                    List.of("INSERT", "ALTER", "UPDATE", "CREATE"),
                    2,
                    "UPDATE changes values in existing rows matching an optional WHERE predicate."
            )
    );

    public String tutor(List<ChatMessage> messages, String mode) {
        String latest = "";
        for (int i = messages.size() - 1; i >= 0; i--) {
            if ("user".equalsIgnoreCase(messages.get(i).role())) {
                latest = messages.get(i).content().trim();
                break;
            }
        }
        String topic = latest.isBlank() ? "this topic" : truncate(latest, 140);
        String safeMode = (mode == null || mode.isBlank()) ? "general" : mode.trim().toLowerCase(Locale.ROOT);

        return switch (safeMode) {
            case "concept" -> """
                    ### Concept Breakdown
                    Let's unpack **%s** step by step:

                    1. **Core idea:** State what problem this concept solves in one plain sentence before memorizing syntax.
                    2. **How it works:** Trace the inputs, state changes, and outputs on a tiny concrete example.
                    3. **Common pitfall:** Watch for edge cases (nulls, empty inputs, boundaries, or off-by-one errors).
                    4. **Quick check:** Try explaining this back in 2-3 sentences without looking at your notes.

                    *(Generated by Kora's offline local tutor — configure Gemini or Groq on the backend for live AI replies.)*
                    """.formatted(topic).strip();
            case "practice" -> """
                    ### Practice Plan
                    For **%s**, work through these three escalating prompts:

                    - **Warm-up:** Write a minimal example that works on the happy path.
                    - **Constraint:** Modify your solution to handle an empty, invalid, or duplicate input.
                    - **Explain:** In one short paragraph, justify your approach and one trade-off you accepted.

                    Reply with your attempt and I will help you refine the structure.

                    *(Generated by Kora's offline local tutor — configure Gemini or Groq on the backend for live AI replies.)*
                    """.formatted(topic).strip();
            case "debate" -> """
                    ### Critical Debate
                    Examining **%s** from two angles:

                    - **Argument for:** Where does this approach give the cleanest simplicity, speed, or safety?
                    - **Counter-argument:** At what scale or constraint does it break down or become costly?
                    - **Your turn:** Pick one side and defend it with a concrete scenario or trade-off.

                    *(Generated by Kora's offline local tutor — configure Gemini or Groq on the backend for live AI replies.)*
                    """.formatted(topic).strip();
            default -> """
                    ### Study Guide
                    Here is a focused way to tackle **%s**:

                    1. **Define the goal:** Identify the exact outcome you want to understand or build.
                    2. **Break it down:** Split the problem into 2-3 smaller parts you can verify independently.
                    3. **Practice actively:** Close your notes and recall the key steps, then verify what you missed.

                    Switch to **Concept**, **Practice**, or **Debate** mode above for a different study angle.

                    *(Generated by Kora's offline local tutor — configure Gemini or Groq on the backend for live AI replies.)*
                    """.formatted(topic).strip();
        };
    }

    public List<CreateQuizQuestionRequest> generateQuiz(String topic, String difficulty, int questionCount) {
        int count = Math.max(3, Math.min(20, questionCount));
        String cleanTopic = (topic == null || topic.isBlank()) ? "Software Engineering" : topic.trim();
        String lower = cleanTopic.toLowerCase(Locale.ROOT);
        int points = pointsForDifficulty(difficulty);

        List<BankQuestion> bank = selectBank(lower);
        List<CreateQuizQuestionRequest> out = new ArrayList<>(count);

        for (int i = 0; i < count; i++) {
            if (i < bank.size()) {
                BankQuestion q = bank.get(i);
                out.add(new CreateQuizQuestionRequest(q.question(), q.options(), q.correctAnswer(), q.explanation(), points));
            } else {
                int variant = i - bank.size() + 1;
                out.add(buildTemplateQuestion(cleanTopic, variant, points));
            }
        }
        return out;
    }

    public RevisionFeedback analyzeRevision(String topic, String explanation) {
        String cleanTopic = (topic == null || topic.isBlank()) ? "the topic" : topic.trim();
        String cleanExplanation = explanation == null ? "" : explanation.trim();
        String lower = cleanExplanation.toLowerCase(Locale.ROOT);

        List<String> expectedKeywords = keywordsForTopic(cleanTopic.toLowerCase(Locale.ROOT));
        List<String> correct = new ArrayList<>();
        List<String> missing = new ArrayList<>();

        for (String kw : expectedKeywords) {
            if (lower.contains(kw.toLowerCase(Locale.ROOT))) {
                correct.add(kw);
            } else {
                missing.add(kw);
            }
        }

        int wordCount = cleanExplanation.isBlank() ? 0 : cleanExplanation.split("\\s+").length;
        int keywordScore = expectedKeywords.isEmpty()
                ? 50
                : (int) Math.round((correct.size() * 70.0) / expectedKeywords.size());
        int depthBonus = Math.min(30, wordCount / 3);
        int score = Math.max(10, Math.min(100, keywordScore + depthBonus));

        List<String> incorrect = new ArrayList<>();
        if (wordCount < 12) {
            incorrect.add("Explanation is very brief — include a concrete example or cause-and-effect step.");
        }

        List<String> suggestions = new ArrayList<>();
        if (!missing.isEmpty()) {
            suggestions.add("Try weaving in: " + String.join(", ", missing.subList(0, Math.min(3, missing.size()))) + ".");
        }
        suggestions.add("Add one real-world example showing how " + cleanTopic + " behaves under an edge case.");
        suggestions.add("Compare " + cleanTopic + " with a closely related alternative and state the trade-off.");

        String encouragement = score >= 80
                ? "Strong recall! Your explanation covers the core ideas clearly."
                : score >= 50
                ? "Solid foundation. Filling in the missing concepts will lock this into long-term memory."
                : "Great start putting it into your own words. Review the missing concepts and try one more pass.";

        return new RevisionFeedback(score, correct, missing, incorrect, suggestions, encouragement);
    }

    private List<BankQuestion> selectBank(String lowerTopic) {
        if (lowerTopic.contains("spring")) return SPRING_BANK;
        if (lowerTopic.contains("java") && !lowerTopic.contains("javascript")) return JAVA_BANK;
        if (lowerTopic.contains("javascript") || lowerTopic.contains("react") || lowerTopic.contains("next")) return JS_REACT_BANK;
        if (lowerTopic.contains("python")) return PYTHON_BANK;
        if (lowerTopic.contains("sql") || lowerTopic.contains("postgres") || lowerTopic.contains("database")) return SQL_BANK;
        // Blend generic core engineering questions when topic is custom
        List<BankQuestion> blended = new ArrayList<>();
        blended.add(JAVA_BANK.get(1));
        blended.add(SPRING_BANK.get(1));
        blended.add(SQL_BANK.get(0));
        return blended;
    }

    private CreateQuizQuestionRequest buildTemplateQuestion(String topic, int variant, int points) {
        int slot = variant % 4;
        return switch (slot) {
            case 1 -> new CreateQuizQuestionRequest(
                    "When studying " + topic + " (Check #" + variant + "), which habit best improves long-term retention?",
                    List.of(
                            "Passive re-reading only",
                            "Active recall followed by checking mistakes",
                            "Skipping practice examples",
                            "Memorizing without context"
                    ),
                    1,
                    "Active recall forces retrieval from memory and highlights gaps faster than passive review.",
                    points
            );
            case 2 -> new CreateQuizQuestionRequest(
                    "What is the best first step when debugging an issue involving " + topic + " (Check #" + variant + ")?",
                    List.of(
                            "Change multiple files at once",
                            "Reproduce the issue with a minimal test case",
                            "Ignore error messages",
                            "Restart without reading logs"
                    ),
                    1,
                    "A minimal reproducible example isolates the root cause quickly and safely.",
                    points
            );
            case 3 -> new CreateQuizQuestionRequest(
                    "Which trade-off matters most when applying " + topic + " in production (Check #" + variant + ")?",
                    List.of(
                            "Clarity, correctness, and maintainability",
                            "Writing the fewest readable comments",
                            "Avoiding automated tests",
                            "Ignoring edge cases"
                    ),
                    0,
                    "Clear, correct, and maintainable implementations reduce defects and simplify future changes.",
                    points
            );
            default -> new CreateQuizQuestionRequest(
                    "How can you verify mastery of " + topic + " (Check #" + variant + ")?",
                    List.of(
                            "Copy an example verbatim",
                            "Explain it in your own words and build a small variation",
                            "Bookmark articles without reading",
                            "Only watch summaries at 2x speed"
                    ),
                    1,
                    "Teaching a concept in your own words and adapting it proves genuine understanding.",
                    points
            );
        };
    }

    private List<String> keywordsForTopic(String lowerTopic) {
        Set<String> keywords = new LinkedHashSet<>();
        if (lowerTopic.contains("spring")) {
            keywords.addAll(List.of("dependency", "controller", "service", "repository", "security", "transaction"));
        } else if (lowerTopic.contains("java") && !lowerTopic.contains("javascript")) {
            keywords.addAll(List.of("class", "object", "interface", "collection", "exception", "thread"));
        } else if (lowerTopic.contains("react") || lowerTopic.contains("javascript") || lowerTopic.contains("next")) {
            keywords.addAll(List.of("component", "state", "props", "effect", "render", "async"));
        } else if (lowerTopic.contains("sql") || lowerTopic.contains("database") || lowerTopic.contains("postgres")) {
            keywords.addAll(List.of("table", "index", "join", "constraint", "query", "transaction"));
        } else if (lowerTopic.contains("python")) {
            keywords.addAll(List.of("list", "dict", "function", "loop", "tuple", "module"));
        } else {
            keywords.addAll(List.of("example", "because", "input", "output", "trade-off"));
            for (String token : lowerTopic.split("[^a-z0-9]+")) {
                if (token.length() >= 4) {
                    keywords.add(token);
                }
                if (keywords.size() >= 6) break;
            }
        }
        return new ArrayList<>(keywords);
    }

    public static int pointsForDifficulty(String difficulty) {
        if (difficulty == null) return 10;
        return switch (difficulty.trim().toLowerCase(Locale.ROOT)) {
            case "easy" -> 5;
            case "hard" -> 15;
            default -> 10;
        };
    }

    private static String truncate(String text, int maxLen) {
        if (text.length() <= maxLen) return text;
        return text.substring(0, maxLen - 3) + "...";
    }
}
