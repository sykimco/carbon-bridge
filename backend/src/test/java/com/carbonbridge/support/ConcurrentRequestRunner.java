package com.carbonbridge.support;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.function.Function;

public final class ConcurrentRequestRunner {

    private ConcurrentRequestRunner() {
    }

    public static <T> List<ConcurrencyResult<T>> run(List<Function<Runnable, T>> requests) {
        if (requests.isEmpty()) {
            throw new IllegalArgumentException("동시 실행할 요청이 필요합니다.");
        }

        CountDownLatch ready = new CountDownLatch(requests.size());
        CountDownLatch start = new CountDownLatch(1);
        Runnable awaitStart = () -> {
            ready.countDown();
            try {
                start.await();
            } catch (InterruptedException error) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException("시작 신호 대기 중 작업이 중단됐습니다.", error);
            }
        };

        ExecutorService executor = Executors.newFixedThreadPool(requests.size());
        try {
            List<Future<T>> futures = new ArrayList<>(requests.size());
            for (Function<Runnable, T> request : requests) {
                futures.add(executor.submit(() -> request.apply(awaitStart)));
            }

            if (!ready.await(10, TimeUnit.SECONDS)) {
                for (Future<T> future : futures) {
                    if (future.isDone()) {
                        future.get();
                    }
                }
                throw new AssertionError("모든 요청이 시작 대기 지점에 도달하지 못했습니다.");
            }

            long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(25);
            start.countDown();

            List<ConcurrencyResult<T>> results = new ArrayList<>(futures.size());
            for (Future<T> future : futures) {
                try {
                    T value = future.get(deadline - System.nanoTime(), TimeUnit.NANOSECONDS);
                    results.add(new ConcurrencyResult<>(value, null));
                } catch (ExecutionException error) {
                    results.add(new ConcurrencyResult<>(null, error.getCause()));
                }
            }
            return List.copyOf(results);
        } catch (InterruptedException error) {
            Thread.currentThread().interrupt();
            throw new AssertionError("동시 요청 실행이 중단됐습니다.", error);
        } catch (ExecutionException error) {
            throw new AssertionError("요청 준비 중 예외가 발생했습니다.", error.getCause());
        } catch (TimeoutException error) {
            throw new AssertionError("제한 시간 안에 동시 요청이 완료되지 않았습니다.", error);
        } finally {
            stop(executor);
        }
    }

    private static void stop(ExecutorService executor) {
        executor.shutdownNow();
        boolean interrupted = Thread.interrupted();
        try {
            if (!executor.awaitTermination(10, TimeUnit.SECONDS)) {
                throw new AssertionError("동시 요청 스레드가 종료되지 않았습니다.");
            }
        } catch (InterruptedException error) {
            interrupted = true;
            throw new AssertionError("동시 요청 스레드 종료 대기가 중단됐습니다.", error);
        } finally {
            if (interrupted) {
                Thread.currentThread().interrupt();
            }
        }
    }
}
