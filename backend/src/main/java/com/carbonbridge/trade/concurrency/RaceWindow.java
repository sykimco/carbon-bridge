package com.carbonbridge.trade.concurrency;

import org.springframework.stereotype.Component;

/**
 * 상태 조회와 저장 사이의 간격을 넓혀 경합을 재현한다.
 * 운영 설정은 0ms이므로 아무 일도 하지 않는다.
 */
@Component
public class RaceWindow {

    private final long delayMs;

    public RaceWindow(TradeConcurrencyProperties properties) {
        this.delayMs = properties.raceWindowMs();
    }

    public void widen() {
        if (delayMs <= 0) {
            return;
        }
        try {
            Thread.sleep(delayMs);
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
        }
    }
}
