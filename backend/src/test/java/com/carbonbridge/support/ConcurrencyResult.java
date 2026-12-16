package com.carbonbridge.support;

public record ConcurrencyResult<T>(T value, Throwable failure) {

    public T valueOrThrow() {
        if (failure != null) {
            throw new AssertionError("동시 요청이 예외로 종료됐습니다.", failure);
        }
        return value;
    }
}
