package com.carbonbridge.allocation;

import com.carbonbridge.company.CompanyName;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;

/**
 * 배출권등록부시스템(ETRS)에서 받은 할당 명단 CSV를 읽는다.
 * 명단이 바뀌면 파일만 교체한다. 잘못된 파일이면 서버가 켜지지 않는다.
 */
@Component
public class AllocationListFile {
    /** 따옴표 안의 쉼표는 나누지 않는다. */
    private static final String COMMA = ",(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)";

    private final Resource file;

    public AllocationListFile(@Value("classpath:allocation/allocation-list.csv") Resource file) {
        this.file = file;
    }

    public List<AllocationCompany> read() throws IOException {
        return parse(file.getContentAsString(StandardCharsets.UTF_8));
    }

    static List<AllocationCompany> parse(String csv) {
        List<List<String>> rows = csv.replace("\uFEFF", "").lines()
                .filter(line -> !line.isBlank())
                .map(AllocationListFile::cells)
                .toList();
        if (rows.size() < 2) {
            throw new IllegalStateException("할당 명단이 비어 있습니다.");
        }

        int number = column(rows.getFirst(), "번호");
        int companyName = column(rows.getFirst(), "업체명");
        int industry = column(rows.getFirst(), "업종");
        return rows.stream()
                .skip(1)
                .map(row -> new AllocationCompany(
                        Long.parseLong(row.get(number)),
                        row.get(companyName),
                        new CompanyName(row.get(companyName)).matchKey(),
                        row.get(industry)))
                .toList();
    }

    private static List<String> cells(String line) {
        return Arrays.stream(line.split(COMMA, -1))
                .map(cell -> cell.replace("\"", "").strip())
                .toList();
    }

    private static int column(List<String> header, String name) {
        int index = header.indexOf(name);
        if (index < 0) {
            throw new IllegalStateException("할당 명단에 '" + name + "' 열이 없습니다. UTF-8 파일인지도 확인해 주세요.");
        }
        return index;
    }
}
