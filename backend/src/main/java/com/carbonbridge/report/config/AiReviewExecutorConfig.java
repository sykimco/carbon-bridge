package com.carbonbridge.report.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

@Configuration
public class AiReviewExecutorConfig {

    /** AI 분석은 2건씩만 보내고 나머지는 백엔드 대기열에서 기다린다. */
    @Bean
    ThreadPoolTaskExecutor aiReviewExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(2);
        executor.setQueueCapacity(500);
        executor.setThreadNamePrefix("ai-review-");
        return executor;
    }
}