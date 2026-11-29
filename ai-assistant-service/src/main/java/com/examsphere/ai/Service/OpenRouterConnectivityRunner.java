package com.examsphere.ai.Service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("openrouter-test")
public class OpenRouterConnectivityRunner
        implements ApplicationRunner {

    private static final Logger log =
            LoggerFactory.getLogger(
                    OpenRouterConnectivityRunner.class
            );

    private final ChatClient chatClient;

    public OpenRouterConnectivityRunner(
            ChatClient chatClient) {

        this.chatClient = chatClient;
    }

    @Override
    public void run(ApplicationArguments args) {

        log.info("Testing OpenRouter connection...");

        try {

            String response = chatClient.prompt()

                    .system("""
                        You are a helpful AI assistant
                        for ExamSphere.
                        Keep your responses concise.
                        """)

                    .user("""
                        Reply with exactly this sentence:
                        ExamSphere AI Assistant is connected
                        successfully to OpenRouter.
                        """)

                    .call()

                    .content();

            log.info("OpenRouter connection successful!");

            log.info("AI Response: {}", response);

        } catch (Exception ex) {

            log.error(
                    "OpenRouter connection failed: {}",
                    ex.getMessage()
            );

            throw ex;
        }
    }
}
