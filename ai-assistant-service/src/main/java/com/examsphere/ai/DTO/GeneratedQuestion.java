package com.examsphere.ai.DTO;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record GeneratedQuestion(
        String questionText,
        String optionA,
        String optionB,
        String optionC,
        String optionD,
        @NotBlank
        @Pattern(regexp = "[ABCD]")
        String correctOption,
        String topic,
        String difficulty
) {}