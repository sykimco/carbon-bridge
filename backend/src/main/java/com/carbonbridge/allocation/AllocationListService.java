package com.carbonbridge.allocation;

import com.carbonbridge.company.CompanyName;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

/** 할당 명단에서 기업명으로 찾는다. 명단은 서버가 켜질 때 한 번 읽어 메모리에 둔다. */
@Service
public class AllocationListService {
    private final List<AllocationCompany> companies;

    public AllocationListService(AllocationListFile file) throws IOException {
        this.companies = file.read();
    }

    public Optional<AllocationCompany> find(CompanyName name) {
        String key = name.matchKey();
        return companies.stream()
                .filter(company -> company.matchKey().equals(key))
                .findFirst();
    }

    /** 이름 일부만 같아도 찾는다. 검색어가 비어 있으면 명단 전체다. */
    public List<AllocationCompany> search(CompanyName name) {
        String key = name.matchKey();
        return companies.stream()
                .filter(company -> company.matchKey().contains(key))
                .toList();
    }
}
