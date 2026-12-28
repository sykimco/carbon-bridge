package com.carbonbridge.admin.controller;

import com.carbonbridge.admin.dto.AllocationCompanyResponse;
import com.carbonbridge.allocation.AllocationListService;
import com.carbonbridge.company.CompanyName;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 심사할 때 찾아보는 할당 명단. 정부가 공개한 자료라 조회만 한다. */
@RestController
@RequestMapping("/api/admin/allocation-companies")
public class AdminAllocationListController {
    private final AllocationListService allocationList;

    public AdminAllocationListController(AllocationListService allocationList) {
        this.allocationList = allocationList;
    }

    @GetMapping
    public List<AllocationCompanyResponse> search(@RequestParam(defaultValue = "") String name) {
        return allocationList.search(new CompanyName(name)).stream()
                .map(AllocationCompanyResponse::from)
                .toList();
    }
}
