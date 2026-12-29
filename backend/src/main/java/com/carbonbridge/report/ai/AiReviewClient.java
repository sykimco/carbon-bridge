package com.carbonbridge.report.ai;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import com.carbonbridge.report.ai.dto.AiPredictionRequest;
import com.carbonbridge.report.ai.dto.AiPredictionResponse;
import com.carbonbridge.report.ai.dto.OllamaEvidence;

@Component
public class AiReviewClient {
    private final RestClient client;
    private final RestClient ollamaClient;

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

    public OllamaEvidence.Context context(OllamaEvidence evidence) {
        OllamaEvidence.Context response = client.post().uri("/ollama/context")
                .body(evidence).retrieve().body(OllamaEvidence.Context.class);
        if (response == null) {
            throw new IllegalStateException("대화 범위 응답이 없습니다.");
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
