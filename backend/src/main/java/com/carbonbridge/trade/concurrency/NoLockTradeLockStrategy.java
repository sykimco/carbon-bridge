package com.carbonbridge.trade.concurrency;

import com.carbonbridge.listing.entity.TradePost;
import com.carbonbridge.listing.repository.TradePostRepository;
import com.carbonbridge.negotiation.entity.NegotiationConsent;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.repository.NegotiationConsentRepository;
import com.carbonbridge.negotiation.repository.NegotiationRoomRepository;

import java.util.Optional;

/**
 * 동시성 대조군 전용 구현. 행 잠금 없이 일반 조회만 한다.
 * 잠금이 없을 때 어떤 일이 생기는지 측정하는 용도이며 운영에서는 쓰지 않는다.
 */
public class NoLockTradeLockStrategy implements TradeLockStrategy {

    private final TradePostRepository posts;
    private final NegotiationRoomRepository rooms;
    private final NegotiationConsentRepository consents;
    private final RaceWindow raceWindow;

    public NoLockTradeLockStrategy(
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
        return posts.findById(postId);
    }

    @Override
    public Optional<NegotiationRoom> loadRoom(Long roomId) {
        return rooms.findById(roomId);
    }

    @Override
    public Optional<NegotiationConsent> loadConsent(Long roomId, Long companyId) {
        Optional<NegotiationConsent> consent =
                consents.findByRoom_IdAndCompany_Id(roomId, companyId);
        raceWindow.widen();
        return consent;
    }
}
