package com.carbonbridge.allowance.service;

import com.carbonbridge.allowance.client.AllowancePriceClient;
import com.carbonbridge.allowance.dto.AllowancePriceItem;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Component
@EnableScheduling
@ConditionalOnProperty(name = "allowance.price.enabled", havingValue = "true")
public class AllowancePriceScheduler {
    private static final Logger log = LoggerFactory.getLogger(AllowancePriceScheduler.class);
    private static final ZoneId KOREA = ZoneId.of("Asia/Seoul");
    private static final int HISTORY_DAYS = 400;

    private final AllowancePriceClient client;
    private final AllowancePriceService service;

    public AllowancePriceScheduler(AllowancePriceClient client, AllowancePriceService service) {
        this.client = client;
        this.service = service;
    }

    /** 서버를 켜면 바로 받고, 이후 1시간마다 다시 받는다. */
    @Scheduled(fixedDelay = 1, timeUnit = TimeUnit.HOURS)
    public void refresh() {
        LocalDate today = LocalDate.now(KOREA);
        try {
            List<AllowancePriceItem> items = client.fetch(today.minusDays(HISTORY_DAYS), today);
            service.replace(items);
            log.info("배출권 시세 {}건을 받았습니다.", items.size());
        } catch (RuntimeException exception) {
            // 실패해도 마지막으로 받은 시세를 계속 보여준다.
            log.warn("배출권 시세 갱신 실패: {}", exception.getMessage());
        }
    }
}