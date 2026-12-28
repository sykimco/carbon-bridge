package com.carbonbridge.company.service;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class PdfFileTest {
    private static final byte[] PDF = "%PDF-1.7 content".getBytes(StandardCharsets.US_ASCII);

    @Test
    void rejectsFilesThatOnlyLookLikePdf() {
        assertThrows(IllegalArgumentException.class,
                () -> new PdfFile("통지서.pdf", "<html>".getBytes(StandardCharsets.US_ASCII)));
        assertThrows(IllegalArgumentException.class, () -> new PdfFile("통지서.pdf", new byte[0]));
    }

    @Test
    void limitsSize() {
        assertEquals(PdfFile.MAX_BYTES,
                new PdfFile("a.pdf", Arrays.copyOf(PDF, PdfFile.MAX_BYTES)).content().length);
        assertThrows(IllegalArgumentException.class,
                () -> new PdfFile("a.pdf", Arrays.copyOf(PDF, PdfFile.MAX_BYTES + 1)));
    }

    @Test
    void cleansFileName() {
        assertEquals("통지서.pdf", new PdfFile("C:\\\\문서\\\\통지서.pdf", PDF).name());
        assertEquals("통지서.pdf", new PdfFile("../../통지서.pdf", PDF).name());
        assertEquals("document.pdf", new PdfFile(null, PDF).name());
        assertEquals(200, new PdfFile("a".repeat(300) + ".pdf", PDF).name().length());
    }
}
