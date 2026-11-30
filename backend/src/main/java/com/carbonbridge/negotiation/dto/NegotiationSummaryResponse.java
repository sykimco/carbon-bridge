package com.carbonbridge.negotiation.dto;

import com.carbonbridge.negotiation.entity.NegotiationRoom;
import java.time.LocalDateTime;

public record NegotiationSummaryResponse(
        Long id,
        Long listingId,
        String listingTitle,
        Short vintageYear,
        String counterpartyCompanyName,
        boolean requester,
        String status,
        String rejectionReason,
        LocalDateTime updatedAt) {
    public static NegotiationSummaryResponse from(
            NegotiationRoom room,
            Long myCompanyId) {
        boolean requester = room.getRequesterCompany().getId().equals(myCompanyId);

        return new NegotiationSummaryResponse(
                room.getId(),
                room.getPost().getId(),
                room.getPost().getTitle(),
                room.getPost().getVintageYear(),
                requester
                        ? room.getRecipientCompany().getCompanyName()
                        : room.getRequesterCompany().getCompanyName(),
                requester,
                room.getStatus().name(),
                room.getRejectionReason(),
                room.getUpdatedAt());
    }
}
