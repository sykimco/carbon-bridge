package com.carbonbridge.report.ai;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import com.carbonbridge.report.ai.dto.AiPredictionRequest;
import com.carbonbridge.report.ai.dto.AiPredictionResponse;

@Component
public class AiReviewClient {
    private final RestClient client;

    public AiReviewClient(
            @Value("${ai.review.base-url}") String baseUrl,
            @Value("${ai.review.api-key}") String apiKey,
            @Value("${ai.review.enabled}") boolean enabled) {
        if (enabled && apiKey.isBlank()) {
            throw new IllegalStateException(
                    "AI_REVIEW_ENABLED=true이면 AI_REVIEW_API_KEY가 필요합니다.");
        }

        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(1));
        requestFactory.setReadTimeout(Duration.ofSeconds(3));

        this.client = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .defaultHeader("X-AI-Review-Key", apiKey)
                .build();
    }

    public AiPredictionResponse predict(AiPredictionRequest request) {
        AiPredictionResponse response = client.post()
                .uri("/predict")
                .body(request)
                .retrieve()
                .body(AiPredictionResponse.class);

        if (response == null) {
            throw new IllegalStateException("AI 서버가 빈 응답을 보냈습니다.");
        }

        return response;
    }
}