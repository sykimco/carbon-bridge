package com.carbonbridge.auth.business;

import java.time.Clock;
import java.util.HashMap;
import java.util.Map;

import org.springframework.stereotype.Component;

/** 로그인 없이 부를 수 있는 조회라서 주소마다 1분에 30번으로 제한한다.*/
@Component
public class BusinessCheckRateLimiter {
    static final int LIMIT_PER_MINUTE = 30;

    private final Clock clock;
    private final Map<String, Integer> counts = new HashMap<>();
    private long currentMinute;

    public BusinessCheckRateLimiter() {
        this(Clock.systemUTC());
    }

    BusinessCheckRateLimiter(Clock clock) {
        this.clock = clock;
    }

    public synchronized void acquire(String address) {
        long minute = clock.millis() / 60_000;
        if (minute != currentMinute) {
            currentMinute = minute;
            counts.clear();
        }
        if (counts.merge(address, 1, Integer::sum) > LIMIT_PER_MINUTE) {
            throw new BusinessCheckException(BusinessCheckFailure.TOO_MANY_BUSINESS_CHECKS);
        }
    }
}
