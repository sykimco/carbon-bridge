package com.carbonbridge.listing.service;

import com.carbonbridge.listing.entity.TradePost;
import com.carbonbridge.negotiation.entity.NegotiationRoom.Status;
import com.carbonbridge.negotiation.repository.NegotiationRoomRepository;
import org.springframework.stereotype.Component;

/** 기업의 직접 삭제와 관리자 삭제가 함께 쓴다. 매물 행을 잠근 트랜잭션 안에서 불러야 한다. */
@Component
public class ListingRemover {
    private final NegotiationRoomRepository rooms;

    public ListingRemover(NegotiationRoomRepository rooms) {
        this.rooms = rooms;
    }

    /** 매물이 사라지면 더 제안할 수 없으므로 남은 협의도 함께 끝낸다. */
    public void remove(TradePost post) {
        rooms.findByPost_IdOrderByIdAsc(post.getId()).stream()
                .filter(room -> room.getStatus() == Status.PENDING
                        || room.getStatus() == Status.ACTIVE)
                .forEach(room -> room.close());
        post.delete();
    }
}
