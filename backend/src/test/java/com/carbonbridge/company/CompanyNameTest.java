package com.carbonbridge.company;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class CompanyNameTest {
    @Test
    void ignoresLegalFormAndSpaces() {
        for (String name : new String[] {"하림", "(주)하림", "㈜하림", "주식회사 하림", " 하림 주식회사 "}) {
            assertEquals("하림", new CompanyName(name).matchKey());
        }
    }

    @Test
    void keepsDifferentCompaniesApart() {
        assertEquals("신대양제지", new CompanyName("신대양제지(주)").matchKey());
        assertEquals("신대양제지반월", new CompanyName("신대양제지반월(주)").matchKey());
    }

    @Test
    void listsSpellingsOfTheSameName() {
        var spellings = new CompanyName("하림").spellings();

        assertEquals("하림", spellings.getFirst());
        for (String expected : new String[] {"(주)하림", "하림(주)", "주식회사 하림", "하림 주식회사"}) {
            assertEquals(true, spellings.contains(expected));
        }
        assertEquals(false, spellings.contains("유한회사 하림"));
        assertEquals(true, new CompanyName("(유)남해환경").spellings().contains("유한회사 남해환경"));
    }
}
