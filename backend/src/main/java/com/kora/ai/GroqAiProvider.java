package com.kora.ai;

import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Tier 2 AI provider: Groq via Spring AI OpenAI-compatible ChatModel.
 * Model names are read from AI_CHAT_MODEL and GROQ_FAST_MODEL.
 */
@Component
public class GroqAiProvider implements AiProviderClient {
    private static final String DEFAULT_CHAT_MODEL = "llama-3.3-70b-versatile";
    private static final String DEFAULT_FAST_MODEL = "llama-3.1-8b-instant";

    private final String apiKey;
    private final String chatModelName;
    private final String fastModelName;
    private final ObjectProvider<ChatModel> chatModelProvider;

    public GroqAiProvider(
            @Value("${kora.ai.groq.api-key:}") String apiKey,
            @Value("${kora.ai.groq.chat-model:}") String chatModelName,
            @Value("${kora.ai.groq.fast-model:}") String fastModelName,
            ObjectProvider<ChatModel> chatModelProvider) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.chatModelName = (chatModelName == null || chatModelName.isBlank())
                ? DEFAULT_CHAT_MODEL : chatModelName.trim();
        this.fastModelName = (fastModelName == null || fastModelName.isBlank())
                ? DEFAULT_FAST_MODEL : fastModelName.trim();
        this.chatModelProvider = chatModelProvider;
    }

    @Override
    public String name() {
        return "groq";
    }

    @Override
    public boolean isAvailable() {
        return AiJsonUtils.isConfiguredKey(apiKey) && chatModelProvider.getIfAvailable() != null;
    }

    @Override
    public String generate(String systemPrompt, String userPrompt, boolean fast) {
        ChatModel chatModel = chatModelProvider.getIfAvailable();
        if (!isAvailable() || chatModel == null) {
            throw new IllegalStateException("Groq ChatModel is not configured");
        }
        String selectedModel = fast ? fastModelName : chatModelName;
        OpenAiChatOptions options = OpenAiChatOptions.builder()
                .model(selectedModel)
                .temperature(fast ? 0.6 : 0.4)
                .build();

        Prompt prompt = new Prompt(
                List.of(new SystemMessage(systemPrompt), new UserMessage(userPrompt)),
                options
        );
        var response = chatModel.call(prompt);
        if (response == null || response.getResult() == null || response.getResult().getOutput() == null) {
            throw new IllegalStateException("Groq returned empty content");
        }
        return response.getResult().getOutput().getText();
    }
}
