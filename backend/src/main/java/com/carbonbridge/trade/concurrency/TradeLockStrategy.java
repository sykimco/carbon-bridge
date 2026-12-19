package com.carbonbridge.trade.concurrency;

import com.carbonbridge.listing.entity.TradePost;
import com.carbonbridge.negotiation.entity.NegotiationConsent;
import com.carbonbridge.negotiation.entity.NegotiationRoom;

import java.util.Optional;

/**
 * 합의 처리에 필요한 조회를 한곳에 모은다.
 * 운영은 비관적 락 구현을 쓰고, 동시성 대조 실험에서만 락 없는 구현으로 교체한다.
 */
public interface TradeLockStrategy {

    Optional<TradePost> loadPost(Long postId);

    Optional<NegotiationRoom> loadRoom(Long roomId);

    Optional<NegotiationConsent> loadConsent(Long roomId, Long companyId);
}
