package com.kora.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Utilities for stripping markdown code fences and extracting JSON payloads from LLM output.
 */
public final class AiJsonUtils {
    private AiJsonUtils() {}

    public static String stripCodeFences(String raw) {
        if (raw == null) return "";
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline >= 0) {
                trimmed = trimmed.substring(firstNewline + 1);
            } else {
                trimmed = trimmed.replaceFirst("^```[a-zA-Z]*", "");
            }
            int closing = trimmed.lastIndexOf("```");
            if (closing >= 0) {
                trimmed = trimmed.substring(0, closing);
            }
        }
        return trimmed.trim();
    }

    public static String extractJsonObject(String raw) {
        String cleaned = stripCodeFences(raw);
        int start = cleaned.indexOf('{');
        int end = cleaned.lastIndexOf('}');
        if (start >= 0 && end > start) {
            return cleaned.substring(start, end + 1);
        }
        throw new IllegalArgumentException("No JSON object found in AI response");
    }

    public static String extractJsonArray(String raw) {
        String cleaned = stripCodeFences(raw);
        int start = cleaned.indexOf('[');
        int end = cleaned.lastIndexOf(']');
        if (start >= 0 && end > start) {
            return cleaned.substring(start, end + 1);
        }
        throw new IllegalArgumentException("No JSON array found in AI response");
    }

    public static JsonNode parseObject(ObjectMapper mapper, String raw) {
        try {
            return mapper.readTree(extractJsonObject(raw));
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid JSON object from AI provider: " + e.getMessage(), e);
        }
    }

    public static JsonNode parseArray(ObjectMapper mapper, String raw) {
        try {
            return mapper.readTree(extractJsonArray(raw));
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid JSON array from AI provider: " + e.getMessage(), e);
        }
    }

    public static boolean isConfiguredKey(String key) {
        if (key == null || key.isBlank()) return false;
        String lower = key.trim().toLowerCase();
        return !lower.startsWith("placeholder")
                && !lower.contains("your-")
                && !lower.contains("your_")
                && !lower.equals("changeme")
                && !lower.equals("disabled");
    }
}
