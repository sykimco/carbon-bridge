package com.carbonbridge.auth.business;

import com.carbonbridge.company.CompanyName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class BusinessVerifierTest {
    private static final BusinessInfo INFO =
            new BusinessInfo(
                    BusinessNumber.parse("123-45-67890"), new CompanyName("하림"), "김대표", "20150302");

    @Test
    void acceptsActiveBusinessWithMatchingInfo() {
        assertDoesNotThrow(() -> verifier(BusinessState.ACTIVE, BusinessMatch.MATCHED).verify(INFO));
    }

    @Test
    void rejectsBusinessesThatAreNotActive() {
        assertFails(BusinessState.SUSPENDED, BusinessMatch.MATCHED, BusinessCheckFailure.BUSINESS_SUSPENDED);
        assertFails(BusinessState.CLOSED, BusinessMatch.MATCHED, BusinessCheckFailure.BUSINESS_CLOSED);
    }

    @Test
    void reportsMissingNumberBeforeMismatchedInfo() {
        assertFails(BusinessState.NOT_REGISTERED, BusinessMatch.OWNER_MISMATCH,
                BusinessCheckFailure.BUSINESS_NOT_REGISTERED);
    }

    @Test
    void tellsOwnerMismatchFromNameMismatch() {
        assertFails(BusinessState.ACTIVE, BusinessMatch.OWNER_MISMATCH,
                BusinessCheckFailure.BUSINESS_INFO_MISMATCH);
        assertFails(BusinessState.ACTIVE, BusinessMatch.NAME_MISMATCH,
                BusinessCheckFailure.BUSINESS_NAME_MISMATCH);
    }

    private static void assertFails(
            BusinessState state, BusinessMatch match, BusinessCheckFailure expected) {
        var error = assertThrows(BusinessCheckException.class,
                () -> verifier(state, match).verify(INFO));
        assertEquals(expected, error.getFailure());
    }

    private static BusinessVerifier verifier(BusinessState state, BusinessMatch match) {
        return new BusinessVerifier(new BusinessRegistry() {
            @Override
            public BusinessState findState(BusinessNumber number) {
                return state;
            }

            @Override
            public BusinessMatch match(BusinessInfo info) {
                return match;
            }
        });
    }
}
