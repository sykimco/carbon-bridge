package com.carbonbridge.allowance.client;

import com.carbonbridge.allowance.dto.AllowancePriceItem;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/** 공공데이터포털 응답을 우리 형식으로 바꾼다. 결과가 없으면 items가 빈 문자열로 올 수 있다. */
final class AllowancePriceParser {
    private static final Pattern KAU = Pattern.compile("KAU\\d{2}");

    private AllowancePriceParser() {
    }

    record Page(int totalCount, int rowCount, List<AllowancePriceItem> prices) {
    }

    static Page parse(Map<?, ?> root) {
        Map<?, ?> response = child(root, "response");
        String resultCode = String.valueOf(child(response, "header").get("resultCode"));
        if (!"00".equals(resultCode)) {
            throw new IllegalStateException("시세 API 오류 코드: " + resultCode);
        }

        Map<?, ?> body = child(response, "body");
        List<?> rows = rows(child(body, "items").get("item"));
        List<AllowancePriceItem> prices = rows.stream()
                .map(row -> (Map<?, ?>) row)
                .filter(row -> KAU.matcher(text(row, "itmsNm")).matches())
                .map(AllowancePriceParser::toItem)
                .toList();
        return new Page(Integer.parseInt(text(body, "totalCount")), rows.size(), prices);
    }

    private static AllowancePriceItem toItem(Map<?, ?> row) {
        return new AllowancePriceItem(
                LocalDate.parse(text(row, "basDt"), DateTimeFormatter.BASIC_ISO_DATE),
                text(row, "itmsNm"),
                new BigDecimal(text(row, "clpr")),
                Long.parseLong(text(row, "trqu")));
    }

    private static List<?> rows(Object item) {
        if (item instanceof List<?> list) {
            return list;
        }
        return item instanceof Map<?, ?> single ? List.of(single) : List.of();
    }

    private static Map<?, ?> child(Map<?, ?> parent, String key) {
        return parent.get(key) instanceof Map<?, ?> map ? map : Map.of();
    }

    private static String text(Map<?, ?> row, String key) {
        Object value = row.get(key);
        if (value == null) {
            throw new IllegalStateException("시세 API 응답에 " + key + " 항목이 없습니다.");
        }
        return value.toString().trim();
    }
}