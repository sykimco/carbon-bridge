package com.carbonbridge.company;

import java.text.Normalizer;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/** "(주)하림", "주식회사 하림", "하림"처럼 표기만 다른 기업명을 다룬다. */
public record CompanyName(String value) {
    private static final Pattern LEGAL_FORM = Pattern.compile(
            "\\((주|유|합)\\)|주식회사|유한회사|합자회사");

    public CompanyName {
        value = value.strip();
    }

    /** 법인 표기, 공백, 대소문자를 빼고 비교할 때 쓰는 값 */
    public String matchKey() {
        return removeSpaces(withoutLegalForm()).toLowerCase(Locale.ROOT);
    }

    /** 같은 기업을 가리키는 여러 표기. 적은 그대로가 맨 앞이다. */
    public List<String> spellings() {
        Set<String> spellings = new LinkedHashSet<>();
        spellings.add(value);

        String name = withoutLegalForm();
        for (String base : new LinkedHashSet<>(List.of(name, removeSpaces(name)))) {
            spellings.add(base);
            for (String form : legalForms()) {
                spellings.add(form + base);
                spellings.add(form + " " + base);
                spellings.add(base + form);
                spellings.add(base + " " + form);
            }
        }
        spellings.remove("");
        return List.copyOf(spellings);
    }

    private List<String> legalForms() {
        String unified = unified();
        if (unified.contains("(유)") || unified.contains("유한회사")) {
            return List.of("(유)", "유한회사");
        }
        if (unified.contains("(합)") || unified.contains("합자회사")) {
            return List.of("(합)", "합자회사");
        }
        return List.of("(주)", "㈜", "주식회사");
    }

    private String withoutLegalForm() {
        return LEGAL_FORM.matcher(unified()).replaceAll("").strip();
    }

    /** NFKC는 한 글자짜리 ㈜를 (주)로 풀어 준다. */
    private String unified() {
        return Normalizer.normalize(value, Normalizer.Form.NFKC);
    }

    private static String removeSpaces(String text) {
        return text.replaceAll("\\s", "");
    }
}
