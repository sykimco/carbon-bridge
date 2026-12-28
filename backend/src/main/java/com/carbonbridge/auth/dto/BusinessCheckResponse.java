package com.carbonbridge.auth.dto;

/** 가입할 수 있는 사업자라는 응답. verified면 가입할 때 바로 인증된 기업이 된다. */
public record BusinessCheckResponse(boolean verified) {
}
