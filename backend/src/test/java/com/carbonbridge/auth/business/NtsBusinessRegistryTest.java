package com.carbonbridge.auth.business;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class NtsBusinessRegistryTest {
    @Test
    void mapsStateCodes() {
        assertEquals(BusinessState.ACTIVE, NtsBusinessRegistry.toState("01", "부가가치세 일반과세자"));
        assertEquals(BusinessState.SUSPENDED, NtsBusinessRegistry.toState("02", ""));
        assertEquals(BusinessState.CLOSED, NtsBusinessRegistry.toState("03", ""));
        assertEquals(BusinessState.NOT_REGISTERED,
                NtsBusinessRegistry.toState("", "국세청에 등록되지 않은 사업자등록번호입니다."));
    }

    @Test
    void treatsUnknownResponsesAsUnavailable() {
        assertUnavailable("", "");
        assertUnavailable(null, null);
        assertUnavailable("99", "");
    }

    private static void assertUnavailable(String stateCode, String taxType) {
        var error = assertThrows(BusinessCheckException.class,
                () -> NtsBusinessRegistry.toState(stateCode, taxType));
        assertEquals(BusinessCheckFailure.BUSINESS_CHECK_UNAVAILABLE, error.getFailure());
    }
}
