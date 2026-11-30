package com.carbonbridge.negotiation.dto;

import com.carbonbridge.negotiation.entity.NegotiationRoom;

public record NegotiationRequestResponse(
        Long id,
        Long listingId,
        String status) {
    public static NegotiationRequestResponse from(NegotiationRoom room) {
        return new NegotiationRequestResponse(
                room.getId(),
                room.getPost().getId(),
                room.getStatus().name());
    }
}