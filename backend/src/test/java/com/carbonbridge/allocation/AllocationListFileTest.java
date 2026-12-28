package com.carbonbridge.allocation;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class AllocationListFileTest {
    @Test
    void readsNamesAndIndustriesWithCommas() {
        var companies = AllocationListFile.parse("""
                \uFEFF"번호",부문,업종,업체명,유상여부
                1,발전외,"면류, 마카로니 및 유사 식품 제조업"," 주식회사 농심 ",Y
                """);

        assertEquals(
                List.of(new AllocationCompany(1, "주식회사 농심", "농심", "면류, 마카로니 및 유사 식품 제조업")),
                companies);
    }

    @Test
    void refusesFilesItCannotRead() {
        assertThrows(IllegalStateException.class, () -> AllocationListFile.parse(""));
        assertThrows(IllegalStateException.class, () -> AllocationListFile.parse("번호,업종\n1,제조업"));
    }

    @Test
    void readsTheRealList() throws IOException {
        try (InputStream file = getClass().getResourceAsStream("/allocation/allocation-list.csv")) {
            var companies = AllocationListFile.parse(
                    new String(file.readAllBytes(), StandardCharsets.UTF_8));

            assertEquals(810, companies.size());
            assertEquals(810L, companies.stream().map(AllocationCompany::matchKey).distinct().count());
            assertEquals("(주)하림", companies.stream()
                    .filter(company -> company.matchKey().equals("하림"))
                    .findFirst().orElseThrow().companyName());
        }
    }
}
