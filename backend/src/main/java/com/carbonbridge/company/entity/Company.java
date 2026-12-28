// company/entity/Company.java
package com.carbonbridge.company.entity;

import lombok.Getter;
import com.carbonbridge.user.entity.User;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "companies")
public class Company {

    public enum AccountStatus {
        ACTIVE, SUSPENDED, BANNED
    }

    /** 배출권 할당 대상 기업인지 관리자가 확인한 상태. NONE은 아직 신청하지 않은 기업이다. */
    public enum VerificationStatus {
        NONE, PENDING, APPROVED, REJECTED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "company_id")
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "company_name", nullable = false, length = 100)
    private String companyName;

    @Column(name = "business_number", nullable = false, unique = true, length = 10)
    private String businessNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false, length = 20)
    private VerificationStatus verificationStatus = VerificationStatus.NONE;

    @Column(name = "verification_requested_at")
    private LocalDateTime verificationRequestedAt;

    @Column(name = "verified_at")
    private LocalDateTime verifiedAt;

    @Column(name = "representative_name", length = 50)
    private String representativeName;

    @Column(name = "address", length = 255)
    private String address;

    @Enumerated(EnumType.STRING)
    @Column(name = "account_status", nullable = false, length = 20)
    private AccountStatus accountStatus = AccountStatus.ACTIVE;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    public void suspend() {
        if (accountStatus == AccountStatus.BANNED) {
            throw new IllegalStateException("영구 이용제한 계정은 일시정지로 바꿀 수 없습니다.");
        }
        accountStatus = AccountStatus.SUSPENDED;
    }

    public boolean isVerified() {
        return verificationStatus == VerificationStatus.APPROVED;
    }

    /** 할당 명단에서 확인된 기업은 심사 없이 인증한다. */
    public void verifyOnSignup() {
        verificationStatus = VerificationStatus.APPROVED;
        verifiedAt = LocalDateTime.now();
    }

    public void requestVerification() {
        if (verificationStatus == VerificationStatus.PENDING) {
            throw new IllegalStateException("이미 인증을 신청했습니다.");
        }
        if (verificationStatus == VerificationStatus.APPROVED) {
            throw new IllegalStateException("이미 인증된 기업입니다.");
        }
        verificationStatus = VerificationStatus.PENDING;
        verificationRequestedAt = LocalDateTime.now();
    }

    public void approveVerification() {
        requireVerificationRequest();
        verificationStatus = VerificationStatus.APPROVED;
        verifiedAt = LocalDateTime.now();
    }

    public void rejectVerification() {
        requireVerificationRequest();
        verificationStatus = VerificationStatus.REJECTED;
        verifiedAt = null;
    }

    private void requireVerificationRequest() {
        if (verificationStatus == VerificationStatus.NONE) {
            throw new IllegalStateException("인증을 신청하지 않은 기업입니다.");
        }
    }

    protected Company() {
    }

    public Company(User user, String companyName, String businessNumber) {
        this(user, companyName, businessNumber, null);
    }

    public Company(User user, String companyName, String businessNumber, String representativeName) {
        this.user = user;
        this.companyName = companyName;
        this.businessNumber = businessNumber;
        this.representativeName = representativeName;
    }
}
