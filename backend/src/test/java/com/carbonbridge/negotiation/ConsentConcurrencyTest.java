package com.carbonbridge.negotiation;

import com.carbonbridge.negotiation.dto.ConsentStateResponse;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.service.ConsentService;
import com.carbonbridge.support.TradeTestFixture;
import com.carbonbridge.support.TradeTestFixture.Candidate;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;
import com.carbonbridge.negotiation.dto.ConsentRequest;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.concurrent.ExecutionException;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("concurrency-test")
class ConsentConcurrencyTest {

        @Autowired
        private ConsentService consentService;
        @Autowired
        private EntityManager entityManager;
        @Autowired
        private JdbcTemplate jdbc;
        @Autowired
        private PlatformTransactionManager transactionManager;

        private TransactionTemplate transactions;
        private TradeTestFixture fixture;

        @BeforeEach
        void setUp() {
                transactions = new TransactionTemplate(transactionManager);
                fixture = transactions.execute(status -> TradeTestFixture.create(entityManager));
        }

        @AfterEach
        void cleanUp() {
                if (fixture != null) {
                        transactions.executeWithoutResult(status -> fixture.cleanUp(jdbc));
                }
        }

        @Test
        void concurrentFinalConsentsCommitOnlyOneAgreement() throws Exception {
                CountDownLatch ready = new CountDownLatch(2);
                CountDownLatch start = new CountDownLatch(1);
                ExecutorService executor = Executors.newFixedThreadPool(2);

                Attempt first;
                Attempt second;

                try {
                        Future<Attempt> firstFuture = executor.submit(
                                        () -> consent(fixture.first(), ready, start));
                        Future<Attempt> secondFuture = executor.submit(
                                        () -> consent(fixture.second(), ready, start));

                        assertTrue(ready.await(10, TimeUnit.SECONDS),
                                        "두 트랜잭션 모두 협의방을 읽어야 합니다.");
                        start.countDown();

                        first = firstFuture.get(25, TimeUnit.SECONDS);
                        second = secondFuture.get(25, TimeUnit.SECONDS);
                } finally {
                        start.countDown();
                        executor.shutdownNow();
                }

                List<Attempt> successful = List.of(first, second).stream()
                                .filter(attempt -> attempt.response() != null)
                                .toList();
                assertEquals(1, successful.size());

                Attempt winner = successful.getFirst();
                Attempt loser = winner == first ? second : first;

                assertTrue(winner.response().agreed());
                assertEquals(HttpStatus.CONFLICT, loser.rejection());

                List<AgreementRow> agreements = jdbc.query("""
                                SELECT agreement_id, negotiation_id, seller_company_id,
                                       buyer_company_id, quantity, unit_price
                                FROM trade_agreements
                                WHERE post_id = ?
                                """, (row, index) -> new AgreementRow(
                                row.getLong("agreement_id"),
                                row.getLong("negotiation_id"),
                                row.getLong("seller_company_id"),
                                row.getLong("buyer_company_id"),
                                row.getLong("quantity"),
                                row.getBigDecimal("unit_price")), fixture.postId());

                assertEquals(1, agreements.size());
                AgreementRow agreement = agreements.getFirst();

                assertEquals(winner.response().agreementId(), Long.valueOf(agreement.id()));
                assertEquals(winner.candidate().roomId().longValue(), agreement.roomId());
                assertEquals(fixture.sellerId().longValue(), agreement.sellerId());
                assertEquals(winner.candidate().buyerId().longValue(), agreement.buyerId());
                assertEquals(TradeTestFixture.QUANTITY, agreement.quantity());
                assertEquals(0, TradeTestFixture.UNIT_PRICE.compareTo(agreement.unitPrice()));

                assertEquals("CLOSED", jdbc.queryForObject(
                                "SELECT status FROM trade_posts WHERE post_id = ?",
                                String.class, fixture.postId()));
                assertEquals("AGREED", roomStatus(winner.candidate().roomId()));
                assertEquals("CLOSED", roomStatus(loser.candidate().roomId()));

                // 각 방에는 판매자의 사전 동의가 한 건씩 있었다.
                assertEquals(2L, consentCount(winner.candidate().roomId()));
                assertEquals(1L, consentCount(loser.candidate().roomId()));
        }

        @Test
        void concurrentConsentsInTheSameRoomCommitTwoConsentsAndOneAgreement() throws Exception {
                Candidate room = fixture.first();

                transactions.executeWithoutResult(status -> {
                        int removed = jdbc.update("""
                                        DELETE FROM negotiation_consents
                                        WHERE negotiation_id = ? AND company_id = ?
                                        """, room.roomId(), fixture.sellerId());
                        assertEquals(1, removed, "판매자의 사전 동의 한 건을 제거해야 합니다.");
                });
                assertEquals(0L, consentCount(room.roomId()));

                String sellerLoginId = jdbc.queryForObject("""
                                SELECT u.login_id
                                FROM companies c JOIN users u ON u.user_id = c.user_id
                                WHERE c.company_id = ?
                                """, String.class, fixture.sellerId());
                ConsentRequest sellerRequest = new ConsentRequest(
                                room.request().otherProposalId(), room.request().ownProposalId());
                CountDownLatch ready = new CountDownLatch(2);
                CountDownLatch start = new CountDownLatch(1);
                ExecutorService executor = Executors.newFixedThreadPool(2);

                try {
                        Future<Attempt> seller = executor.submit(
                                        () -> consent(room, sellerLoginId, sellerRequest, ready, start));
                        Future<Attempt> buyer = executor.submit(() -> consent(room, ready, start));

                        assertTrue(ready.await(10, TimeUnit.SECONDS), "양쪽 트랜잭션 모두 협의방을 읽어야 합니다.");
                        start.countDown();

                        Attempt[] attempts = new Attempt[2];
                        assertAll("두 동의 요청의 작업 결과",
                                        () -> attempts[0] = seller.get(25, TimeUnit.SECONDS),
                                        () -> attempts[1] = buyer.get(25, TimeUnit.SECONDS));

                        long completedResponses = List.of(attempts).stream()
                                        .map(Attempt::response)
                                        .filter(response -> response != null && response.agreed())
                                        .count();

                        assertAll("응답과 커밋된 DB 상태",
                                        () -> assertNotNull(attempts[0].response(),
                                                        "판매자 동의가 거절됨: " + attempts[0].rejection()),
                                        () -> assertNotNull(attempts[1].response(),
                                                        "구매자 동의가 거절됨: " + attempts[1].rejection()),
                                        () -> assertEquals(1L, completedResponses, "합의 완료 응답은 한 건이어야 합니다."),
                                        () -> assertEquals(2L, consentCount(room.roomId())),
                                        () -> assertEquals(List.of(room.roomId()), jdbc.queryForList("""
                                                        SELECT negotiation_id FROM trade_agreements WHERE post_id = ?
                                                        """, Long.class, fixture.postId())),
                                        () -> assertEquals("AGREED", roomStatus(room.roomId())),
                                        () -> assertEquals("CLOSED", roomStatus(fixture.second().roomId())),
                                        () -> assertEquals("CLOSED", jdbc.queryForObject(
                                                        "SELECT status FROM trade_posts WHERE post_id = ?",
                                                        String.class, fixture.postId())));
                } finally {
                        start.countDown();
                        executor.shutdownNow();
                }
        }

        @Test
        void sameCompanyCannotConsentTwiceToTheSameTerms() {
                Candidate room = fixture.first();

                // 기존 fixture의 사전 동의를 제거해 처음 동의하는 상태를 만든다.
                transactions.executeWithoutResult(status -> {
                        int removed = jdbc.update("""
                                        DELETE FROM negotiation_consents
                                        WHERE negotiation_id = ? AND company_id = ?
                                        """, room.roomId(), fixture.sellerId());

                        assertEquals(1, removed);
                });
                assertEquals(0L, consentCount(room.roomId()));

                ConsentStateResponse first = consentService.consent(
                                room.loginId(), room.roomId(), room.request());

                assertTrue(first.myConsent());
                assertFalse(first.agreed());
                assertEquals(1L, consentCount(room.roomId()));

                ResponseStatusException duplicate = assertThrows(
                                ResponseStatusException.class,
                                () -> consentService.consent(
                                                room.loginId(), room.roomId(), room.request()));

                assertAll("중복 동의 요청 후 상태",
                                () -> assertEquals(HttpStatus.CONFLICT, duplicate.getStatusCode()),
                                () -> assertEquals("이미 이 조건에 동의했습니다.", duplicate.getReason()),
                                () -> assertEquals(1L, consentCount(room.roomId())),
                                () -> assertEquals("ACTIVE", roomStatus(room.roomId())),
                                () -> assertEquals(Long.valueOf(0), jdbc.queryForObject("""
                                                SELECT COUNT(*) FROM trade_agreements WHERE post_id = ?
                                                """, Long.class, fixture.postId())));
        }

        @Test
        void concurrentDuplicateConsentsCommitOnlyOneConsent() {
                Candidate room = fixture.first();

                transactions.executeWithoutResult(status -> {
                        int removed = jdbc.update("""
                                        DELETE FROM negotiation_consents
                                        WHERE negotiation_id = ? AND company_id = ?
                                        """, room.roomId(), fixture.sellerId());
                        assertEquals(1, removed);
                });
                assertEquals(0L, consentCount(room.roomId()));

                CountDownLatch ready = new CountDownLatch(2);
                CountDownLatch start = new CountDownLatch(1);
                ExecutorService executor = Executors.newFixedThreadPool(2);

                try {
                        Future<Attempt> first = executor.submit(() -> consent(room, ready, start));
                        Future<Attempt> second = executor.submit(() -> consent(room, ready, start));

                        assertTrue(ready.await(10, TimeUnit.SECONDS),
                                        "두 트랜잭션 모두 협의방을 읽어야 합니다.");
                        start.countDown();

                        assertAll("동시 중복 동의의 응답과 DB 상태",
                                        () -> assertDuplicateConsentOutcomes(first, second),
                                        () -> assertEquals(List.of(room.buyerId()), jdbc.queryForList("""
                                                        SELECT company_id
                                                        FROM negotiation_consents
                                                        WHERE negotiation_id = ?
                                                        """, Long.class, room.roomId())),
                                        () -> assertEquals("ACTIVE", roomStatus(room.roomId())),
                                        () -> assertEquals(Long.valueOf(0), jdbc.queryForObject("""
                                                        SELECT COUNT(*) FROM trade_agreements WHERE post_id = ?
                                                        """, Long.class, fixture.postId())));
                } catch (InterruptedException error) {
                        Thread.currentThread().interrupt();
                        fail("동시 동의 테스트 스레드가 중단됐습니다.", error);
                } finally {
                        start.countDown();
                        executor.shutdownNow();
                }
        }

        private void assertDuplicateConsentOutcomes(
                        Future<Attempt> first, Future<Attempt> second) {
                Attempt[] attempts = new Attempt[2];

                assertAll("두 요청의 실행 결과",
                                () -> attempts[0] = getDuplicateConsentAttempt(first),
                                () -> attempts[1] = getDuplicateConsentAttempt(second));

                List<Attempt> successful = List.of(attempts).stream()
                                .filter(attempt -> attempt.response() != null)
                                .toList();

                assertEquals(1, successful.size(), "동의 성공은 한 건이어야 합니다.");

                Attempt accepted = successful.getFirst();
                Attempt rejected = accepted == attempts[0] ? attempts[1] : attempts[0];

                assertTrue(accepted.response().myConsent());
                assertFalse(accepted.response().agreed());
                assertEquals(HttpStatus.CONFLICT, rejected.rejection());
                assertEquals("이미 이 조건에 동의했습니다.", rejected.rejectionReason());
        }

        private Attempt getDuplicateConsentAttempt(Future<Attempt> future) throws Exception {
                try {
                        return future.get(25, TimeUnit.SECONDS);
                } catch (ExecutionException error) {
                        for (Throwable cause = error.getCause(); cause != null; cause = cause.getCause()) {
                                if (cause instanceof SQLException sqlError
                                                && sqlError.getErrorCode() == 1062
                                                && sqlError.getMessage() != null
                                                && sqlError.getMessage()
                                                                .contains("uk_negotiation_consents_room_company")) {
                                        throw new AssertionError(
                                                        "서비스의 중복 동의 409가 발생하지 않고 DB 고유 제약에서 차단됐습니다.",
                                                        error.getCause());
                                }
                        }
                        throw error;
                } catch (InterruptedException error) {
                        Thread.currentThread().interrupt();
                        throw error;
                }
        }

        private Attempt consent(Candidate candidate, CountDownLatch ready, CountDownLatch start) {
                return consent(candidate, candidate.loginId(), candidate.request(), ready, start);
        }

        private Attempt consent(
                        Candidate candidate, String loginId, ConsentRequest request,
                        CountDownLatch ready, CountDownLatch start) {
                try {
                        ConsentStateResponse response = transactions.execute(status -> {
                                NegotiationRoom room = entityManager.find(
                                                NegotiationRoom.class, candidate.roomId());
                                assertEquals(NegotiationRoom.Status.ACTIVE, room.getStatus());

                                ready.countDown();
                                awaitStart(start);

                                return consentService.consent(loginId, candidate.roomId(), request);
                        });
                        return new Attempt(candidate, response, null, null);
                } catch (ResponseStatusException error) {
                        return new Attempt(candidate, null, error.getStatusCode(), error.getReason());
                }
        }

        private static void awaitStart(CountDownLatch start) {
                try {
                        assertTrue(start.await(15, TimeUnit.SECONDS),
                                        "동시 요청 시작 신호를 받지 못했습니다.");
                } catch (InterruptedException error) {
                        Thread.currentThread().interrupt();
                        throw new AssertionError("동의 테스트 스레드가 중단됐습니다.", error);
                }
        }

        private String roomStatus(Long roomId) {
                return jdbc.queryForObject(
                                "SELECT status FROM negotiation_rooms WHERE negotiation_id = ?",
                                String.class, roomId);
        }

        private long consentCount(Long roomId) {
                return jdbc.queryForObject(
                                "SELECT COUNT(*) FROM negotiation_consents WHERE negotiation_id = ?",
                                Long.class, roomId);
        }

        private record Attempt(
                        Candidate candidate,
                        ConsentStateResponse response,
                        HttpStatusCode rejection,
                        String rejectionReason) {
        }

        private record AgreementRow(
                        long id, long roomId, long sellerId, long buyerId,
                        long quantity, BigDecimal unitPrice) {
        }
}
