package com.carbonbridge.auth.business;

/** 국세청과 대조하는 세 값. startDate는 개업일자 yyyyMMdd다. */
public record BusinessInfo(BusinessNumber number, String representativeName, String startDate) {
}
