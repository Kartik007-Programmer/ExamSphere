package com.examsphere.ai.Controller;

import com.examsphere.ai.DTO.GenerateQuestionsRequest;
import com.examsphere.ai.DTO.GenerateQuestionsResponse;
import com.examsphere.ai.Service.AiQuestionService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiQuestionService aiQuestionService;

    public AiController(AiQuestionService aiQuestionService) {
        this.aiQuestionService = aiQuestionService;
    }

    @GetMapping("/PING")
    public String ping() {
        return "<h1>AI Assistant Service is running...</h1>";
    }

    @PostMapping("/generate-questions")
    public GenerateQuestionsResponse generateQuestions(
            @Valid @RequestBody GenerateQuestionsRequest request) {
        return new GenerateQuestionsResponse(
                aiQuestionService.generateQuestions(request)
        );
    }
}