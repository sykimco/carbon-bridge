package com.carbonbridge.auth.business;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class BusinessVerifierTest {
    private static final BusinessInfo INFO =
            new BusinessInfo(BusinessNumber.parse("123-45-67890"), "김대표", "20150302");

    @Test
    void acceptsActiveBusinessWithMatchingInfo() {
        assertDoesNotThrow(() -> verifier(BusinessState.ACTIVE, true).verify(INFO));
    }

    @Test
    void rejectsBusinessesThatAreNotActive() {
        assertFails(BusinessState.SUSPENDED, true, BusinessCheckFailure.BUSINESS_SUSPENDED);
        assertFails(BusinessState.CLOSED, true, BusinessCheckFailure.BUSINESS_CLOSED);
    }

    @Test
    void reportsMissingNumberBeforeMismatchedInfo() {
        assertFails(BusinessState.NOT_REGISTERED, false, BusinessCheckFailure.BUSINESS_NOT_REGISTERED);
        assertFails(BusinessState.ACTIVE, false, BusinessCheckFailure.BUSINESS_INFO_MISMATCH);
    }

    private static void assertFails(
            BusinessState state, boolean matches, BusinessCheckFailure expected) {
        var error = assertThrows(BusinessCheckException.class,
                () -> verifier(state, matches).verify(INFO));
        assertEquals(expected, error.getFailure());
    }

    private static BusinessVerifier verifier(BusinessState state, boolean matches) {
        return new BusinessVerifier(new BusinessRegistry() {
            @Override
            public BusinessState findState(BusinessNumber number) {
                return state;
            }

            @Override
            public boolean matches(BusinessInfo info) {
                return matches;
            }
        });
    }
}
