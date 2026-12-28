package com.carbonbridge.auth.business;

import com.carbonbridge.company.CompanyName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class NtsBusinessRegistryTest {
    @Test
    void mapsStateCodes() {
        assertEquals(BusinessState.ACTIVE, NtsBusinessRegistry.toState("01", "부가가치세 일반과세자"));
        assertEquals(BusinessState.SUSPENDED, NtsBusinessRegistry.toState("02", ""));
        assertEquals(BusinessState.CLOSED, NtsBusinessRegistry.toState("03", ""));
        assertEquals(BusinessState.NOT_REGISTERED,
                NtsBusinessRegistry.toState("", "국세청에 등록되지 않은 사업자등록번호입니다."));
    }

    @Test
    void treatsUnknownResponsesAsUnavailable() {
        assertUnavailable("", "");
        assertUnavailable(null, null);
        assertUnavailable("99", "");
    }

    @Test
    void asksOnceWithoutNameAndOnceForEachSpelling() {
        var name = new CompanyName("하림");
        var questions = NtsBusinessRegistry.questions(new BusinessInfo(
                BusinessNumber.parse("123-45-67890"), name, "김대표", "20150302"));

        assertEquals(false, questions.getFirst().containsKey("b_nm"));
        assertEquals(name.spellings(),
                questions.stream().skip(1).map(question -> question.get("b_nm")).toList());
    }

    @Test
    void readsAnswersInQuestionOrder() {
        assertEquals(BusinessMatch.MATCHED, NtsBusinessRegistry.toMatch(List.of("01", "02", "01")));
        assertEquals(BusinessMatch.NAME_MISMATCH, NtsBusinessRegistry.toMatch(List.of("01", "02", "02")));
        assertEquals(BusinessMatch.OWNER_MISMATCH, NtsBusinessRegistry.toMatch(List.of("02", "02", "02")));
        assertThrows(BusinessCheckException.class, () -> NtsBusinessRegistry.toMatch(List.of("01", "")));
    }

    private static void assertUnavailable(String stateCode, String taxType) {
        var error = assertThrows(BusinessCheckException.class,
                () -> NtsBusinessRegistry.toState(stateCode, taxType));
        assertEquals(BusinessCheckFailure.BUSINESS_CHECK_UNAVAILABLE, error.getFailure());
    }
}
