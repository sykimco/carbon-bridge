// company/entity/Company.java
package com.carbonbridge.company.entity;

import lombok.Getter;
import com.carbonbridge.user.entity.User;
import jakarta.persistence.*;

@Getter
@Entity
@Table(name = "companies")
public class Company {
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

    @Column(name = "representative_name", length = 50)
    private String representativeName;

    @Column(name = "address", length = 255)
    private String address;

    protected Company() {
    }

    public Company(User user, String companyName, String businessNumber) {
        this.user = user;
        this.companyName = companyName;
        this.businessNumber = businessNumber;
        this.verificationStatus = "PENDING";
    }
}