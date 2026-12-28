package com.carbonbridge.company.service;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/** 올린 파일이 받을 수 있는 PDF인지 확인한다. 확장자는 바꿀 수 있어 내용의 첫 글자를 본다. */
public record PdfFile(String name, byte[] content) {
    static final int MAX_BYTES = 10 * 1024 * 1024;
    private static final int MAX_NAME_LENGTH = 200;
    private static final byte[] SIGNATURE = "%PDF-".getBytes(StandardCharsets.US_ASCII);

    public PdfFile {
        if (content.length > MAX_BYTES) {
            throw new IllegalArgumentException("PDF는 10MB까지 올릴 수 있습니다.");
        }
        if (!Arrays.equals(SIGNATURE, Arrays.copyOf(content, SIGNATURE.length))) {
            throw new IllegalArgumentException("PDF 파일만 올릴 수 있습니다.");
        }
        name = cleanName(name);
    }

    /** 경로와 제어 문자를 빼고, 너무 길면 확장자 쪽을 남긴다. */
    private static String cleanName(String name) {
        String clean = (name == null ? "" : name)
                .replaceAll(".*[/\\\\]", "")
                .replaceAll("\\p{Cntrl}", "")
                .strip();
        if (clean.isEmpty()) {
            return "document.pdf";
        }
        return clean.substring(Math.max(0, clean.length() - MAX_NAME_LENGTH));
    }
}
