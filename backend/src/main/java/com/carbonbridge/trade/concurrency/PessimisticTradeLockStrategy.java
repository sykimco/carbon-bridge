package com.carbonbridge.trade.concurrency;

import com.carbonbridge.listing.entity.TradePost;
import com.carbonbridge.listing.repository.TradePostRepository;
import com.carbonbridge.negotiation.entity.NegotiationConsent;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.repository.NegotiationConsentRepository;
import com.carbonbridge.negotiation.repository.NegotiationRoomRepository;

import java.util.Optional;

/** 운영 기본 구현. 매물에서 협의방 순서로 행 잠금을 잡는다. */
public class PessimisticTradeLockStrategy implements TradeLockStrategy {

    private final TradePostRepository posts;
    private final NegotiationRoomRepository rooms;
    private final NegotiationConsentRepository consents;
    private final RaceWindow raceWindow;

    public PessimisticTradeLockStrategy(
            TradePostRepository posts,
            NegotiationRoomRepository rooms,
            NegotiationConsentRepository consents,
            RaceWindow raceWindow) {
        this.posts = posts;
        this.rooms = rooms;
        this.consents = consents;
        this.raceWindow = raceWindow;
    }

    @Override
    public Optional<TradePost> loadPost(Long postId) {
        return posts.findByIdForUpdate(postId);
    }

    @Override
    public Optional<NegotiationRoom> loadRoom(Long roomId) {
        return rooms.findByIdForUpdate(roomId);
    }

    @Override
    public Optional<NegotiationConsent> loadConsent(Long roomId, Long companyId) {
        Optional<NegotiationConsent> consent =
                consents.findByRoomAndCompanyForUpdate(roomId, companyId);
        raceWindow.widen();
        return consent;
    }
}
