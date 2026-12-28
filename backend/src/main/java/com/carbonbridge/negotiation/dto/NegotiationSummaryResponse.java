package com.carbonbridge.negotiation.dto;

import com.carbonbridge.listing.entity.TradePost;
import com.carbonbridge.negotiation.entity.NegotiationProposal;
import com.carbonbridge.negotiation.entity.NegotiationRoom;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record NegotiationSummaryResponse(
        Long id,
        Long listingId,
        String listingTitle,
        Short vintageYear,
        String counterpartyCompanyName,
        boolean requester,
        boolean sellerIsMe,
        BigDecimal myUnitPrice,
        BigDecimal counterpartyUnitPrice,
        String status,
        String rejectionReason,
        LocalDateTime updatedAt) {
    public static NegotiationSummaryResponse from(
            NegotiationRoom room,
            Long myCompanyId,
            List<NegotiationProposal> latestProposals) {
        boolean requester = room.getRequesterCompany().getId().equals(myCompanyId);
        // 요청받은 기업이 매물 등록 기업이므로, 요청한 쪽은 매물 구분의 반대 입장이다.
        boolean sellListing = room.getPost().getSide() == TradePost.Side.SELL;
        BigDecimal myUnitPrice = null;
        BigDecimal counterpartyUnitPrice = null;

        for (NegotiationProposal proposal : latestProposals) {
            if (proposal.getProposerCompany().getId().equals(myCompanyId)) {
                myUnitPrice = proposal.getUnitPrice();
            } else {
                counterpartyUnitPrice = proposal.getUnitPrice();
            }
        }

        return new NegotiationSummaryResponse(
                room.getId(),
                room.getPost().getId(),
                room.getPost().getTitle(),
                room.getPost().getVintageYear(),
                requester
                        ? room.getRecipientCompany().getCompanyName()
                        : room.getRequesterCompany().getCompanyName(),
                requester,
                sellListing != requester,
                myUnitPrice,
                counterpartyUnitPrice,
                room.getStatus().name(),
                room.getRejectionReason(),
                room.getUpdatedAt());
    }
}
