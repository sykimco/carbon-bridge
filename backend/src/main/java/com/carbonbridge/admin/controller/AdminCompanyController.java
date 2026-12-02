package com.carbonbridge.admin.controller;

import com.carbonbridge.admin.dto.AdminCompanyResponse;
import com.carbonbridge.admin.service.AdminCompanyService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/companies")
public class AdminCompanyController {
    private final AdminCompanyService companies;

    public AdminCompanyController(AdminCompanyService companies) {
        this.companies = companies;
    }

    @GetMapping
    public List<AdminCompanyResponse> all() {
        return companies.all();
    }

    @GetMapping("/{id}")
    public AdminCompanyResponse detail(@PathVariable Long id) {
        return companies.detail(id);
    }
}
