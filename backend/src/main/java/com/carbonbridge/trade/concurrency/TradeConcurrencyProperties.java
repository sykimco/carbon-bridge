package com.carbonbridge.trade.concurrency;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 합의 처리에서 쓰는 잠금 방식을 고른다.
 * 운영 기본값은 PESSIMISTIC, raceWindowMs = 0 이며
 * 동시성 대조 실험에서만 바깥에서 값을 바꾼다.
 */
@ConfigurationProperties(prefix = "trade.concurrency")
public record TradeConcurrencyProperties(
        LockingMode locking,
        long raceWindowMs) {

    public TradeConcurrencyProperties {
        if (locking == null) {
            locking = LockingMode.PESSIMISTIC;
        }
        if (raceWindowMs < 0) {
            raceWindowMs = 0;
        }
    }

    public enum LockingMode {
        PESSIMISTIC, NONE
    }
}
