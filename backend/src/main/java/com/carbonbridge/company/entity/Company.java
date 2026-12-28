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

    @Column(name = "verification_status", nullable = false, length = 20)
    private String verificationStatus;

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

    public void approveVerification() {
        verificationStatus = "APPROVED";
        verifiedAt = LocalDateTime.now();
    }

    public void rejectVerification() {
        verificationStatus = "REJECTED";
        verifiedAt = null;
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
        this.verificationStatus = "PENDING";
    }
}
