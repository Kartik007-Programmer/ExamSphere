package com.examsphere.ai.DTO;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record GenerateQuestionsRequest(
        @NotBlank String topic,
        @NotNull @Min(1) Integer count,
        @NotBlank String difficulty  // EASY, MEDIUM, HARD
) {}