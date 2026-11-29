package com.examsphere.ai.Service;

import com.examsphere.ai.DTO.GenerateQuestionsRequest;
import com.examsphere.ai.DTO.GeneratedQuestion;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AiQuestionService {

    private final ChatClient chatClient;

    public AiQuestionService(ChatClient chatClient) {
        this.chatClient = chatClient;
    }

    public List<GeneratedQuestion> generateQuestions(GenerateQuestionsRequest request) {
        String prompt = """
            Generate exactly %d multiple-choice questions about "%s" at %s difficulty.

            Return ONLY a JSON object with this exact structure, no markdown, no explanation:
            {
              "questions": [
                {
                  "questionText": "the question",
                  "optionA": "first option",
                  "optionB": "second option",
                  "optionC": "third option",
                  "optionD": "fourth option",
                  "correctOption": "A",
                  "topic": "%s",
                  "difficulty": "%s"
                }
              ]
            }

            Rules:
            - correctOption must be exactly "A", "B", "C", or "D"
            - difficulty must be exactly "EASY", "MEDIUM", or "HARD"
            - Each question must have 4 distinct options
            """.formatted(request.count(), request.topic(), request.difficulty(),
                request.topic(), request.difficulty());

        return chatClient.prompt()
                .user(prompt)
                .call()
                .entity(new org.springframework.core.ParameterizedTypeReference<GeneratedQuestionsWrapper>() {})
                .questions();
    }

    // Internal wrapper for JSON deserialization
    record GeneratedQuestionsWrapper(List<GeneratedQuestion> questions) {}
}