package com.carbonbridge.report.service;

import java.time.Duration;
import java.util.Set;

import org.junit.jupiter.api.Test;

import static com.carbonbridge.report.service.ModerationPolicy.Restriction.*;
import static com.carbonbridge.report.service.ModerationPolicy.ViolationType.*;
import static org.junit.jupiter.api.Assertions.*;

class ModerationPolicyTest {

    private final ModerationPolicy policy = new ModerationPolicy();

    @Test
    void restrictsNegotiationFor24HoursAt40Points() {
        var decision = policy.decide(35, Set.of(REPEATED_MESSAGES));

        assertEquals(5, decision.incidentPoints());
        assertEquals(NEGOTIATION, decision.restriction());
        assertEquals(Duration.ofHours(24), decision.duration());
    }

    @Test
    void onlyAddsHighestPointsForOneIncident() {
        var decision = policy.decide(0, Set.of(REPEATED_MESSAGES, INSULT));

        assertEquals(20, decision.incidentPoints());
        assertEquals(NONE, decision.restriction());
    }

    @Test
    void restrictsTradeAndChatImmediatelyForConfirmedFraud() {
        var decision = policy.decide(0, Set.of(TRADE_FRAUD));

        assertEquals(100, decision.incidentPoints());
        assertEquals(TRADE_AND_CHAT, decision.restriction());
        assertEquals(Duration.ofDays(7), decision.duration());
    }

    @Test
    void doesNotRestrictAgainWithoutANewConfirmedViolation() {
        var decision = policy.decide(40, Set.of());

        assertEquals(0, decision.incidentPoints());
        assertEquals(NONE, decision.restriction());
    }

    @Test
    void initiallyAllowsAutomaticConfirmationOnlyForRepeatedMessages() {
        assertTrue(policy.isAutomaticConfirmationEnabled(REPEATED_MESSAGES));
        assertFalse(policy.isAutomaticConfirmationEnabled(TRADE_FRAUD));
        assertFalse(policy.isAutomaticConfirmationEnabled(INSULT));
    }
}