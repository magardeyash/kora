package com.kora.ai;

public interface AiProviderClient {
    /** Provider identifier returned to API clients (e.g. "gemini", "groq", "local"). */
    String name();

    /** True when credentials are configured and non-placeholder. */
    boolean isAvailable();

    /**
     * Generates a completion for the given system and user prompts.
     *
     * @param fast true when a low-latency model is preferred (e.g. tutor chat).
     */
    String generate(String systemPrompt, String userPrompt, boolean fast);
}
