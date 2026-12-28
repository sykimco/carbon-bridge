package com.carbonbridge.auth.business;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class BusinessCheckRateLimiterTest {
    @Test
    void limitsEachAddressAndResetsEveryMinute() {
        var clock = new MutableClock();
        var limiter = new BusinessCheckRateLimiter(clock);
        for (int i = 0; i < BusinessCheckRateLimiter.LIMIT_PER_MINUTE; i++) {
            limiter.acquire("a");
        }

        assertThrows(BusinessCheckException.class, () -> limiter.acquire("a"));
        assertDoesNotThrow(() -> limiter.acquire("b"));

        clock.millis += 60_000;
        assertDoesNotThrow(() -> limiter.acquire("a"));
    }

    private static class MutableClock extends Clock {
        private long millis = 60_000;

        @Override
        public Instant instant() {
            return Instant.ofEpochMilli(millis);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }
}
