package com.carbonbridge.negotiation;

import com.carbonbridge.negotiation.dto.ConsentStateResponse;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.service.ConsentService;
import com.carbonbridge.support.ConcurrencyResult;
import com.carbonbridge.support.ConcurrencyDatabaseGuard;
import com.carbonbridge.support.ConcurrentRequestRunner;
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
import org.springframework.test.context.ContextConfiguration;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;
import com.carbonbridge.negotiation.dto.ConsentRequest;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("concurrency-test")
@ContextConfiguration(initializers = ConcurrencyDatabaseGuard.class)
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
        void concurrentFinalConsentsCommitOnlyOneAgreement() {
                List<ConcurrencyResult<Attempt>> results = ConcurrentRequestRunner.run(List.of(
                                start -> consent(fixture.first(), start),
                                start -> consent(fixture.second(), start)));
                Attempt first = results.getFirst().valueOrThrow();
                Attempt second = results.get(1).valueOrThrow();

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
        void concurrentConsentsInTheSameRoomCommitTwoConsentsAndOneAgreement() {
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
                List<ConcurrencyResult<Attempt>> results = ConcurrentRequestRunner.run(List.of(
                                start -> consent(room, sellerLoginId, sellerRequest, start),
                                start -> consent(room, start)));
                Attempt[] attempts = new Attempt[2];
                assertAll("두 동의 요청의 작업 결과",
                                () -> attempts[0] = results.getFirst().valueOrThrow(),
                                () -> attempts[1] = results.get(1).valueOrThrow());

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

                List<ConcurrencyResult<Attempt>> results = ConcurrentRequestRunner.run(List.of(
                                start -> consent(room, start),
                                start -> consent(room, start)));

                assertAll("동시 중복 동의의 응답과 DB 상태",
                                () -> assertDuplicateConsentOutcomes(results),
                                () -> assertEquals(List.of(room.buyerId()), jdbc.queryForList("""
                                                SELECT company_id
                                                FROM negotiation_consents
                                                WHERE negotiation_id = ?
                                                """, Long.class, room.roomId())),
                                () -> assertEquals("ACTIVE", roomStatus(room.roomId())),
                                () -> assertEquals(Long.valueOf(0), jdbc.queryForObject("""
                                                SELECT COUNT(*) FROM trade_agreements WHERE post_id = ?
                                                """, Long.class, fixture.postId())));
        }

        private void assertDuplicateConsentOutcomes(
                        List<ConcurrencyResult<Attempt>> results) {
                Attempt[] attempts = new Attempt[2];

                assertAll("두 요청의 실행 결과",
                                () -> attempts[0] = getDuplicateConsentAttempt(results.getFirst()),
                                () -> attempts[1] = getDuplicateConsentAttempt(results.get(1)));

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

        private Attempt getDuplicateConsentAttempt(ConcurrencyResult<Attempt> result) {
                for (Throwable cause = result.failure(); cause != null; cause = cause.getCause()) {
                        if (cause instanceof SQLException sqlError
                                        && sqlError.getErrorCode() == 1062
                                        && sqlError.getMessage() != null
                                        && sqlError.getMessage().contains("uk_negotiation_consents_room_company")) {
                                throw new AssertionError(
                                                "서비스의 중복 동의 409가 발생하지 않고 DB 고유 제약에서 차단됐습니다.",
                                                result.failure());
                        }
                }
                return result.valueOrThrow();
        }

        private Attempt consent(Candidate candidate, Runnable awaitStart) {
                return consent(candidate, candidate.loginId(), candidate.request(), awaitStart);
        }

        private Attempt consent(
                        Candidate candidate, String loginId, ConsentRequest request,
                        Runnable awaitStart) {
                try {
                        ConsentStateResponse response = transactions.execute(status -> {
                                NegotiationRoom room = entityManager.find(
                                                NegotiationRoom.class, candidate.roomId());
                                assertEquals(NegotiationRoom.Status.ACTIVE, room.getStatus());

                                awaitStart.run();

                                return consentService.consent(loginId, candidate.roomId(), request);
                        });
                        return new Attempt(candidate, response, null, null);
                } catch (ResponseStatusException error) {
                        return new Attempt(candidate, null, error.getStatusCode(), error.getReason());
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
