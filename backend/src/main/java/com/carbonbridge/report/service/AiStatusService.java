package com.carbonbridge.report.service;

import com.carbonbridge.report.ai.AiReviewClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** 신고를 조사하는 AI가 지금 쓸 수 있는 상태인지 알려준다. */
@Service
public class AiStatusService {

    public enum State {
        OFF, READY, DOWN
    }

    public record AiStatus(State state, boolean automaticResolution) {}

    private final AiReviewClient client;
    private final boolean enabled;
    private final boolean automaticResolution;

    public AiStatusService(
            AiReviewClient client,
            @Value("${ai.review.enabled}") boolean enabled,
            @Value("${ai.review.ollama-enabled:false}") boolean ollamaEnabled,
            @Value("${moderation.auto-resolution.enabled:false}") boolean automaticResolution
    ) {
        this.client = client;
        this.enabled = enabled;
        // 자동 처리는 Ollama 조사 결과로만 한다.
        this.automaticResolution = enabled && ollamaEnabled && automaticResolution;
    }

    public AiStatus current() {
        State state = !enabled ? State.OFF : client.isReady() ? State.READY : State.DOWN;
        return new AiStatus(state, automaticResolution);
    }
}
