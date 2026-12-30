package com.carbonbridge.report.ai;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import com.carbonbridge.report.ai.dto.AiPredictionRequest;
import com.carbonbridge.report.ai.dto.AiPredictionResponse;
import com.carbonbridge.report.ai.dto.OllamaEvidence;

@Component
public class AiReviewClient {
    private final RestClient client;
    private final RestClient ollamaClient;
    private final RestClient healthClient;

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
        SimpleClientHttpRequestFactory ollamaFactory = new SimpleClientHttpRequestFactory();
        ollamaFactory.setConnectTimeout(Duration.ofSeconds(1));
        ollamaFactory.setReadTimeout(Duration.ofSeconds(95));
        this.ollamaClient = client.mutate().requestFactory(ollamaFactory).build();
        SimpleClientHttpRequestFactory healthFactory = new SimpleClientHttpRequestFactory();
        healthFactory.setConnectTimeout(Duration.ofSeconds(1));
        healthFactory.setReadTimeout(Duration.ofSeconds(10));
        this.healthClient = client.mutate().requestFactory(healthFactory).build();
    }

    /** AI 서버가 모델까지 쓸 수 있으면 200, 아니면 503을 준다. */
    public boolean isReady() {
        try {
            healthClient.get().uri("/health").retrieve().toBodilessEntity();
            return true;
        } catch (RestClientException exception) {
            return false;
        }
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

    public OllamaEvidence.Verdict investigate(OllamaEvidence evidence) {
        OllamaEvidence.Verdict response = ollamaClient.post().uri("/ollama/investigate")
                .body(evidence).retrieve().body(OllamaEvidence.Verdict.class);
        if (response == null) {
            throw new IllegalStateException("스팸 분석 응답이 없습니다.");
        }
        return response;
    }
}
