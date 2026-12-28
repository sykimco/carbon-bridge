// company/entity/CompanyManager.java
package com.carbonbridge.company.entity;

import jakarta.persistence.*;
import lombok.Getter;

@Getter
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

    @Column(name = "phone", length = 20)
    private String phone;

    @Column(name = "is_primary", nullable = false)
    private boolean primary;

    protected CompanyManager() {
    }

    public CompanyManager(Company company, String managerName, String phone) {
        this.company = company;
        this.managerName = managerName;
        this.phone = phone;
        this.primary = true;
    }

    public void updateContact(String managerName, String phone) {
        this.managerName = managerName;
        this.phone = phone;
    }
}
