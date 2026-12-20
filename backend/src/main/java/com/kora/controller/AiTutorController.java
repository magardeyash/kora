package com.kora.controller;

import com.kora.ai.AiService;
import com.kora.dto.AiDtos.AiTutorRequest;
import com.kora.dto.AiDtos.AiTutorResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai-tutor")
public class AiTutorController {
    private final AiService aiService;

    public AiTutorController(AiService aiService) {
        this.aiService = aiService;
    }

    @PostMapping
    public AiTutorResponse chat(@Valid @RequestBody AiTutorRequest request) {
        return aiService.chat(request.messages(), request.mode());
    }
}
