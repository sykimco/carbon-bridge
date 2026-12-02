package com.carbonbridge.negotiation.dto;

public record NegotiationEventMessage(
        String type,
        Long roomId,
        Long postId,
        Long actorCompanyId,
        Long proposalId) {
}