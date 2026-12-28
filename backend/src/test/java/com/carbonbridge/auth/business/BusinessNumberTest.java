package com.carbonbridge.auth.business;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class BusinessNumberTest {
    @Test
    void keepsOnlyDigits() {
        assertEquals("1234567890", BusinessNumber.parse(" 123-45-67890 ").value());
    }

    @Test
    void rejectsWrongLength() {
        var error = assertThrows(BusinessCheckException.class, () -> BusinessNumber.parse("123-45-6789"));
        assertEquals(BusinessCheckFailure.INVALID_BUSINESS_NUMBER, error.getFailure());
    }
}
