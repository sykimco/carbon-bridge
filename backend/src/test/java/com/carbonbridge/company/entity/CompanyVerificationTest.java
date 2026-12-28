package com.carbonbridge.company.entity;

import com.carbonbridge.company.entity.Company.VerificationStatus;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class CompanyVerificationTest {
    private final Company company = new Company(null, "테스트기업", "0000000001");

    @Test
    void startsWithoutRequest() {
        assertEquals(VerificationStatus.NONE, company.getVerificationStatus());
        assertEquals(false, company.isVerified());
    }

    @Test
    void cannotBeDecidedBeforeRequest() {
        assertThrows(IllegalStateException.class, company::approveVerification);
        assertThrows(IllegalStateException.class, company::rejectVerification);
    }

    @Test
    void isVerifiedOnlyAfterApproval() {
        company.requestVerification();
        assertEquals(false, company.isVerified());

        company.approveVerification();
        assertEquals(true, company.isVerified());
    }

    @Test
    void isVerifiedOnSignupWithoutReview() {
        company.verifyOnSignup();
        assertEquals(true, company.isVerified());
    }

    @Test
    void cannotRequestTwice() {
        company.requestVerification();
        assertThrows(IllegalStateException.class, company::requestVerification);

        company.approveVerification();
        assertThrows(IllegalStateException.class, company::requestVerification);
    }

    @Test
    void canRequestAgainAfterRejection() {
        company.requestVerification();
        company.rejectVerification();
        company.requestVerification();

        assertEquals(VerificationStatus.PENDING, company.getVerificationStatus());
    }
}
