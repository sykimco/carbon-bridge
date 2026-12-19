package com.carbonbridge.trade.concurrency;

import com.carbonbridge.listing.repository.TradePostRepository;
import com.carbonbridge.negotiation.repository.NegotiationConsentRepository;
import com.carbonbridge.negotiation.repository.NegotiationRoomRepository;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(TradeConcurrencyProperties.class)
public class TradeLockConfig {

    @Bean
    public TradeLockStrategy tradeLockStrategy(
            TradeConcurrencyProperties properties,
            TradePostRepository posts,
            NegotiationRoomRepository rooms,
            NegotiationConsentRepository consents,
            RaceWindow raceWindow) {

        return switch (properties.locking()) {
            case PESSIMISTIC -> new PessimisticTradeLockStrategy(posts, rooms, consents, raceWindow);
            case NONE -> new NoLockTradeLockStrategy(posts, rooms, consents, raceWindow);
        };
    }
}
