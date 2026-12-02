package com.carbonbridge.support.entity;

import com.carbonbridge.company.entity.Company;
import jakarta.persistence.*;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Entity
@Table(name = "inquiries")
public class Inquiry {
    public enum Status { PENDING, ANSWERED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "inquiry_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @Column(nullable = false, length = 30)
    private String category;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String body;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    protected Inquiry() {}

    public Inquiry(Company company, String category, String title, String body) {
        this.company = company;
        this.category = category;
        this.title = title;
        this.body = body;
        this.status = Status.PENDING;
        this.createdAt = LocalDateTime.now();
    }

    public void markAnswered() {
        status = Status.ANSWERED;
    }
}