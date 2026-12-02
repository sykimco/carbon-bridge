package com.carbonbridge.negotiation.event;

import java.util.List;

public record NegotiationEvent(
        String type,
        Long roomId,
        Long postId,
        Long actorCompanyId,
        Long proposalId,
        List<String> recipientLoginIds) {
    public NegotiationEvent {
        recipientLoginIds = List.copyOf(recipientLoginIds);
    }
}