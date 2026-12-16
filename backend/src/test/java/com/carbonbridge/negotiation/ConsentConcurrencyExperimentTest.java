package com.carbonbridge.negotiation;

import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.service.ConsentService;
import com.carbonbridge.support.ConcurrencyResult;
import com.carbonbridge.support.ConcurrentRequestRunner;
import com.carbonbridge.support.TradeTestFixture;
import com.carbonbridge.support.TradeTestFixture.Candidate;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@ActiveProfiles("concurrency-test")
@EnabledIfEnvironmentVariable(named = "RUN_CONSENT_EXPERIMENT", matches = "true")
class ConsentConcurrencyExperimentTest {

    @Autowired
    private ConsentService consentService;
    @Autowired
    private EntityManager entityManager;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    void concurrentFinalConsentsAcrossRoomCounts() {
        int rounds = Integer.parseInt(System.getenv().getOrDefault("CONSENT_EXPERIMENT_ROUNDS", "100"));
        assertTrue(rounds > 0, "반복 횟수는 1 이상이어야 합니다.");
        TransactionTemplate transactions = new TransactionTemplate(transactionManager);

        for (int roomCount : List.of(2, 5, 10)) {
            for (int round = 1; round <= rounds; round++) {
                String context = "협의방 " + roomCount + "개, " + round + "회차";
                TradeTestFixture fixture = transactions.execute(
                        status -> TradeTestFixture.create(entityManager, roomCount));
                assertNotNull(fixture, context);
                try {
                    Long winningRoomId = runRound(transactions, fixture, context);
                    assertDatabaseState(fixture, winningRoomId, context);
                } finally {
                    transactions.executeWithoutResult(status -> fixture.cleanUp(jdbc));
                }
            }
        }
    }

    private Long runRound(TransactionTemplate transactions, TradeTestFixture fixture, String context) {
        List<Function<Runnable, Boolean>> requests = new ArrayList<>(fixture.candidates().size());
        for (Candidate candidate : fixture.candidates()) {
            requests.add(start -> tryFinalConsent(transactions, candidate, start));
        }

        List<ConcurrencyResult<Boolean>> results = ConcurrentRequestRunner.run(requests);
        List<Long> winners = new ArrayList<>();
        for (int index = 0; index < results.size(); index++) {
            Candidate candidate = fixture.candidates().get(index);
            ConcurrencyResult<Boolean> result = results.get(index);
            if (result.failure() != null) {
                throw new AssertionError(context + ", 협의방 ID " + candidate.roomId(), result.failure());
            }
            if (result.value()) {
                winners.add(candidate.roomId());
            }
        }
        assertEquals(1, winners.size(), context);
        return winners.getFirst();
    }

    private boolean tryFinalConsent(TransactionTemplate transactions, Candidate candidate, Runnable start) {
        try {
            var response = transactions.execute(status -> {
                NegotiationRoom room = entityManager.find(NegotiationRoom.class, candidate.roomId());
                assertNotNull(room);
                assertEquals(NegotiationRoom.Status.ACTIVE, room.getStatus());
                start.run();
                return consentService.consent(candidate.loginId(), candidate.roomId(), candidate.request());
            });
            assertNotNull(response);
            assertTrue(response.agreed());
            return true;
        } catch (ResponseStatusException error) {
            assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
            assertEquals("이미 종료된 협의입니다.", error.getReason());
            return false;
        }
    }

    private void assertDatabaseState(TradeTestFixture fixture, Long winningRoomId, String context) {
        assertEquals(List.of(winningRoomId), jdbc.queryForList(
                "SELECT negotiation_id FROM trade_agreements WHERE post_id = ?",
                Long.class, fixture.postId()), context);
        assertEquals("CLOSED", jdbc.queryForObject(
                "SELECT status FROM trade_posts WHERE post_id = ?",
                String.class, fixture.postId()), context);
        for (Candidate candidate : fixture.candidates()) {
            boolean won = candidate.roomId().equals(winningRoomId);
            assertEquals(won ? "AGREED" : "CLOSED", jdbc.queryForObject(
                    "SELECT status FROM negotiation_rooms WHERE negotiation_id = ?",
                    String.class, candidate.roomId()), context);
            assertEquals(won ? 2L : 1L, jdbc.queryForObject(
                    "SELECT COUNT(*) FROM negotiation_consents WHERE negotiation_id = ?",
                    Long.class, candidate.roomId()), context);
        }
    }
}
