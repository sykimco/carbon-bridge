// company/entity/CompanyManager.java
package com.carbonbridge.company.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "company_managers")
public class CompanyManager {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "manager_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Column(name = "manager_name", nullable = false, length = 50)
    private String managerName;

    @Column(name = "email", nullable = false, length = 100)
    private String email;

    @Column(name = "phone", length = 20)
    private String phone;

    @Column(name = "is_primary", nullable = false)
    private boolean primary;

    protected CompanyManager() {
    }

    public CompanyManager(Company company, String managerName, String email) {
        this.company = company;
        this.managerName = managerName;
        this.email = email;
        this.primary = true;
    }
}