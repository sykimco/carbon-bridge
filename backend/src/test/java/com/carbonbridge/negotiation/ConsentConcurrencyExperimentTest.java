package com.carbonbridge.negotiation;

import com.carbonbridge.negotiation.dto.ConsentRequest;
import com.carbonbridge.negotiation.entity.NegotiationRoom;
import com.carbonbridge.negotiation.service.ConsentService;
import com.carbonbridge.support.ConcurrencyDatabaseGuard;
import com.carbonbridge.support.ConcurrencyResult;
import com.carbonbridge.support.ConcurrentRequestRunner;
import com.carbonbridge.support.TradeTestFixture;
import com.carbonbridge.support.TradeTestFixture.Candidate;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.EntityManager;
import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringBootVersion;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.concurrent.atomic.AtomicReferenceArray;
import java.util.concurrent.atomic.LongAdder;
import java.util.function.Function;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@ActiveProfiles("concurrency-test")
@ContextConfiguration(initializers = ConcurrencyDatabaseGuard.class)
@EnabledIfEnvironmentVariable(named = "RUN_CONSENT_EXPERIMENT", matches = "true")
class ConsentConcurrencyExperimentTest {

    private final ConcurrentMap<DatabaseSession, LongAdder> databaseSessions = new ConcurrentHashMap<>();

    @Autowired
    private ConsentService consentService;
    @Autowired
    private EntityManager entityManager;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private PlatformTransactionManager transactionManager;
    @Autowired
    private Environment environment;
    @Value("${spring.datasource.hikari.maximum-pool-size:10}")
    private int poolSize;

    @Test
    void runConfiguredConsentExperiments() throws IOException {
        JsonMapper json = JsonMapper.builder().build();
        Config config = json.readValue(requiredPath("CONCURRENCY_CONFIG").toFile(), Config.class);
        int iterations = Integer.parseInt(System.getenv()
                .getOrDefault("CONCURRENCY_ITERATIONS", Integer.toString(config.iterations())));
        validate(config, iterations);
        Path resultDir = requiredPath("CONCURRENCY_RESULT_DIR");
        Files.createDirectories(resultDir);
        // 대조군 조건을 먼저 적용하고 기록한다. 기본값은 운영과 같은 pessimistic + 제약 on 이다.
        String locking = environment.getProperty("trade.concurrency.locking", "PESSIMISTIC");
        String constraints = applyConstraintScript();
        json.writeValue(resultDir.resolve("conditions.json").toFile(), Map.of(
                "locking", locking,
                "race_window_ms", environment.getProperty("trade.concurrency.race-window-ms", "0"),
                "constraints", constraints));
        json.writeValue(resultDir.resolve("jvm.json").toFile(), Map.of(
                "java_version", System.getProperty("java.version"),
                "java_runtime_version", System.getProperty("java.runtime.version"),
                "java_vendor", System.getProperty("java.vendor"),
                "java_vm", System.getProperty("java.vm.name"),
                "max_heap_bytes", Runtime.getRuntime().maxMemory(),
                "available_processors", Runtime.getRuntime().availableProcessors(),
                "spring_boot_version", SpringBootVersion.getVersion(),
                "spring_profiles", List.of(environment.getActiveProfiles()),
                "connection_pool_size", poolSize));

        TransactionTemplate transactions = new TransactionTemplate(transactionManager);
        int invalidRounds = 0;
        try (var outcomes = Files.newBufferedWriter(resultDir.resolve("raw_results.jsonl"))) {
            for (Experiment experiment : config.experiments()) {
                for (int iteration = 1; iteration <= iterations; iteration++) {
                    RoundResult result = runRound(transactions, experiment, iteration);
                    outcomes.write(json.writeValueAsString(result));
                    outcomes.newLine();
                    outcomes.flush();
                    assertTrue(result.failures().stream().noneMatch(failure -> failure.stage().equals("CLEANUP")),
                            "테스트 데이터 정리에 실패했습니다. raw_results.jsonl을 확인하세요.");
                    if (!result.valid()) {
                        invalidRounds++;
                    }
                }
            }
        } finally {
            var sessions = databaseSessions.entrySet().stream()
                    .map(entry -> new ObservedDatabaseSession(entry.getKey().version(),
                            entry.getKey().isolation(), entry.getValue().sum()))
                    .sorted(Comparator.comparing(ObservedDatabaseSession::version)
                            .thenComparing(ObservedDatabaseSession::sessionIsolation))
                    .toList();
            json.writeValue(resultDir.resolve("mysql.json").toFile(),
                    Map.of("observed_request_sessions", sessions));
        }
        if ("PESSIMISTIC".equalsIgnoreCase(locking)) {
            assertEquals(0, invalidRounds, "자세한 실패 결과는 raw_results.jsonl을 확인하세요.");
        } else {
            // 대조군에서는 어긋난 라운드가 나오는 것이 관찰 대상이므로 실패로 보지 않는다.
            System.out.println("[control] locking=" + locking
                    + " constraints=" + constraints + " invalidRounds=" + invalidRounds);
        }
    }

    /**
     * 동시성 대조 실험에서만 UNIQUE 제약을 떼거나 되돌린다.
     * CONCURRENCY_CONSTRAINTS_SQL 이 비어 있으면 스키마를 건드리지 않는다.
     */
    private String applyConstraintScript() throws IOException {
        String script = System.getenv("CONCURRENCY_CONSTRAINTS_SQL");
        if (script == null || script.isBlank()) {
            return "on";
        }
        Path path = Path.of(script);
        if (!Files.isRegularFile(path)) {
            throw new IOException("제약 스크립트를 찾을 수 없습니다: " + path);
        }
        String body = Files.readString(path, StandardCharsets.UTF_8).lines()
                .filter(line -> !line.strip().startsWith("--"))
                .collect(Collectors.joining("\n"));
        for (String statement : body.split(";")) {
            String sql = statement.strip();
            if (!sql.isEmpty()) {
                jdbc.execute(sql);
            }
        }
        return path.getFileName().toString().contains("off") ? "off" : "on";
    }

    private RoundResult runRound(TransactionTemplate transactions, Experiment experiment, int iteration) {
        TradeTestFixture fixture;
        try {
            fixture = createFixture(transactions, experiment);
            assertNotNull(fixture);
        } catch (RuntimeException | AssertionError error) {
            return new RoundResult(experiment.id(), experiment.scenario().label, iteration,
                    null, null, false, false, List.of(), List.of(Failure.from("SETUP", error)));
        }

        List<Failure> failures = new ArrayList<>();
        List<RequestResult> outcomes = new ArrayList<>();
        DatabaseSnapshot database = null;
        try {
            collectRequests(transactions, submissions(fixture, experiment), experiment.scenario(), outcomes, failures);
        } catch (RuntimeException | AssertionError error) {
            failures.add(Failure.from("REQUESTS", error));
        }
        try {
            database = readDatabaseState(fixture);
        } catch (RuntimeException | AssertionError error) {
            failures.add(Failure.from("DB_SNAPSHOT", error));
        } finally {
            try {
                transactions.executeWithoutResult(status -> fixture.cleanUp(jdbc));
            } catch (RuntimeException | AssertionError error) {
                failures.add(Failure.from("CLEANUP", error));
            }
        }

        List<Long> agreedRoomIds = database == null ? List.of()
                : database.agreements().stream().map(AgreementRow::roomId).toList();
        return new RoundResult(experiment.id(), experiment.scenario().label, iteration, fixture.postId(), database,
                outcomes.size() == experiment.concurrentRequests()
                        && matchesExpectedOutcomes(experiment.scenario(), outcomes, agreedRoomIds),
                database != null && matchesDatabaseState(experiment.scenario(), fixture, database),
                outcomes, failures);
    }

    private TradeTestFixture createFixture(TransactionTemplate transactions, Experiment experiment) {
        return transactions.execute(status -> {
            int roomCount = experiment.scenario() == Scenario.TC_01 ? experiment.concurrentRequests() : 1;
            TradeTestFixture fresh = TradeTestFixture.create(entityManager, roomCount);
            if (experiment.scenario() != Scenario.TC_01) {
                assertEquals(1, jdbc.update("""
                        DELETE FROM negotiation_consents WHERE negotiation_id = ? AND company_id = ?
                        """, fresh.first().roomId(), fresh.sellerId()));
            }
            return fresh;
        });
    }

    private void collectRequests(TransactionTemplate transactions, List<Submission> submissions, Scenario scenario,
            List<RequestResult> outcomes, List<Failure> failures) {
        var observed = new AtomicReferenceArray<RequestResult>(submissions.size());
        List<Function<Runnable, RequestResult>> requests = new ArrayList<>();
        for (int index = 0; index < submissions.size(); index++) {
            int position = index;
            Submission submission = submissions.get(index);
            requests.add(start -> {
                try {
                    RequestResult result = submit(transactions, submission, scenario, start);
                    observed.set(position, result);
                    return result;
                } catch (RuntimeException | AssertionError error) {
                    observed.set(position, new RequestResult(submission.roomId(), classifyFailure(error), null,
                            Failure.from("REQUEST", error)));
                    throw error;
                }
            });
        }
        try {
            List<ConcurrencyResult<RequestResult>> completed = ConcurrentRequestRunner.run(requests);
            for (int index = 0; index < completed.size(); index++) {
                var result = completed.get(index);
                if (result.failure() != null && observed.get(index) == null) {
                    observed.set(index, new RequestResult(submissions.get(index).roomId(),
                            classifyFailure(result.failure()), null, Failure.from("REQUEST", result.failure())));
                }
            }
        } catch (RuntimeException | AssertionError error) {
            failures.add(Failure.from("RUNNER", error));
        }
        for (int index = 0; index < submissions.size(); index++) {
            RequestResult result = observed.get(index);
            outcomes.add(result == null
                    ? new RequestResult(submissions.get(index).roomId(), Outcome.NOT_RECORDED, null, null)
                    : result);
        }
    }

    private List<Submission> submissions(TradeTestFixture fixture, Experiment experiment) {
        Candidate first = fixture.first();
        Submission buyer = new Submission(first.roomId(), first.loginId(), first.request());
        return switch (experiment.scenario()) {
            case TC_01 -> fixture.candidates().stream()
                    .map(candidate -> new Submission(candidate.roomId(), candidate.loginId(), candidate.request()))
                    .toList();
            case TC_02 -> {
                String sellerLogin = jdbc.queryForObject("""
                        SELECT u.login_id FROM users u JOIN companies c ON c.user_id = u.user_id
                        WHERE c.company_id = ?
                        """, String.class, fixture.sellerId());
                ConsentRequest sellerRequest = new ConsentRequest(
                        first.request().otherProposalId(), first.request().ownProposalId());
                yield List.of(buyer, new Submission(first.roomId(), sellerLogin, sellerRequest));
            }
            case TC_03 -> java.util.Collections.nCopies(experiment.concurrentRequests(), buyer);
        };
    }

    private RequestResult submit(TransactionTemplate transactions, Submission submission,
            Scenario scenario, Runnable start) {
        // Start timing after the barrier and include the transaction's commit or rollback.
        long[] started = {0};
        Outcome outcome;
        Failure failure = null;
        try {
            var response = transactions.execute(status -> {
                DatabaseSession session = jdbc.queryForObject("SELECT VERSION(), @@SESSION.transaction_isolation",
                        (row, index) -> new DatabaseSession(row.getString(1), row.getString(2)));
                databaseSessions.computeIfAbsent(session, key -> new LongAdder()).increment();
                var room = entityManager.find(NegotiationRoom.class, submission.roomId());
                assertNotNull(room);
                assertEquals(NegotiationRoom.Status.ACTIVE, room.getStatus());
                start.run();
                started[0] = System.nanoTime();
                return consentService.consent(submission.loginId(), submission.roomId(), submission.request());
            });
            assertNotNull(response);
            assertTrue(response.myConsent());
            outcome = response.agreed() ? Outcome.AGREED : Outcome.ACCEPTED;
        } catch (ResponseStatusException error) {
            String expectedReason = scenario == Scenario.TC_03
                    ? "이미 이 조건에 동의했습니다." : "이미 종료된 협의입니다.";
            if (scenario != Scenario.TC_02 && HttpStatus.CONFLICT.equals(error.getStatusCode())
                    && expectedReason.equals(error.getReason())) {
                outcome = Outcome.CONFLICT;
            } else {
                outcome = Outcome.UNEXPECTED;
                failure = Failure.from("REQUEST", error);
            }
        } catch (RuntimeException error) {
            if (started[0] == 0) {
                throw error;
            }
            outcome = classifyFailure(error);
            failure = Failure.from("REQUEST", error);
        }
        return new RequestResult(submission.roomId(), outcome, System.nanoTime() - started[0], failure);
    }

    private static Outcome classifyFailure(Throwable failure) {
        for (Throwable cause = failure; cause != null; cause = cause.getCause()) {
            if (cause instanceof SQLException sql && sql.getErrorCode() == 1062) {
                return Outcome.DB_DUPLICATE;
            }
        }
        return Outcome.UNEXPECTED;
    }

    private static boolean matchesExpectedOutcomes(Scenario scenario, List<RequestResult> outcomes,
            List<Long> agreements) {
        List<Long> agreedRooms = outcomes.stream().filter(result -> result.outcome() == Outcome.AGREED)
                .map(RequestResult::roomId).toList();
        long accepted = outcomes.stream().filter(result -> result.outcome() == Outcome.ACCEPTED).count();
        long conflicts = outcomes.stream().filter(result -> result.outcome() == Outcome.CONFLICT).count();
        return agreedRooms.equals(agreements) && switch (scenario) {
            case TC_01 -> agreements.size() == 1 && accepted == 0 && conflicts == outcomes.size() - 1L;
            case TC_02 -> agreements.size() == 1 && accepted == 1 && conflicts == 0;
            case TC_03 -> agreements.isEmpty() && accepted == 1 && conflicts == outcomes.size() - 1L;
        };
    }

    private DatabaseSnapshot readDatabaseState(TradeTestFixture fixture) {
        String postStatus = jdbc.queryForObject("SELECT status FROM trade_posts WHERE post_id = ?",
                String.class, fixture.postId());
        List<AgreementRow> agreements = jdbc.query("""
                SELECT agreement_id, negotiation_id, seller_company_id, buyer_company_id, quantity, unit_price
                FROM trade_agreements WHERE post_id = ? ORDER BY agreement_id
                """, (row, index) -> new AgreementRow(row.getLong("agreement_id"), row.getLong("negotiation_id"),
                row.getLong("seller_company_id"), row.getLong("buyer_company_id"),
                row.getLong("quantity"), row.getBigDecimal("unit_price")), fixture.postId());
        List<RoomRow> rooms = new ArrayList<>();
        for (Candidate candidate : fixture.candidates()) {
            String status = jdbc.queryForObject("SELECT status FROM negotiation_rooms WHERE negotiation_id = ?",
                    String.class, candidate.roomId());
            List<ConsentRow> consents = jdbc.query("""
                    SELECT consent_id, company_id, own_proposal_id, other_proposal_id
                    FROM negotiation_consents WHERE negotiation_id = ? ORDER BY consent_id
                    """, (row, index) -> new ConsentRow(row.getLong("consent_id"), row.getLong("company_id"),
                    row.getLong("own_proposal_id"), row.getLong("other_proposal_id")), candidate.roomId());
            rooms.add(new RoomRow(candidate.roomId(), status, consents));
        }
        return new DatabaseSnapshot(postStatus, agreements, rooms);
    }

    private boolean matchesDatabaseState(Scenario scenario, TradeTestFixture fixture, DatabaseSnapshot database) {
        boolean agreementExpected = scenario != Scenario.TC_03;
        if (database.agreements().size() != (agreementExpected ? 1 : 0)
                || !(agreementExpected ? "CLOSED" : "OPEN").equals(database.postStatus())) {
            return false;
        }
        if (agreementExpected) {
            AgreementRow agreement = database.agreements().getFirst();
            boolean matchesParties = fixture.candidates().stream().anyMatch(candidate ->
                    candidate.roomId().equals(agreement.roomId()) && candidate.buyerId().equals(agreement.buyerId()));
            if (!matchesParties || !fixture.sellerId().equals(agreement.sellerId())
                    || agreement.quantity() != TradeTestFixture.QUANTITY
                    || agreement.unitPrice().compareTo(TradeTestFixture.UNIT_PRICE) != 0) {
                return false;
            }
        }
        for (int index = 0; index < fixture.candidates().size(); index++) {
            Candidate candidate = fixture.candidates().get(index);
            RoomRow room = database.rooms().get(index);
            boolean won = database.agreements().stream().anyMatch(agreement -> agreement.roomId().equals(candidate.roomId()));
            String expectedStatus = scenario == Scenario.TC_03 ? "ACTIVE" : won ? "AGREED" : "CLOSED";
            List<Long> expectedConsentCompanies = scenario == Scenario.TC_03 ? List.of(candidate.buyerId())
                    : won ? List.of(fixture.sellerId(), candidate.buyerId()) : List.of(fixture.sellerId());
            List<Long> consentCompanies = room.consents().stream().map(ConsentRow::companyId).toList();
            if (!expectedStatus.equals(room.status()) || expectedConsentCompanies.size() != consentCompanies.size()
                    || !consentCompanies.containsAll(expectedConsentCompanies)) {
                return false;
            }
        }
        return true;
    }

    private void validate(Config config, int iterations) {
        assertTrue(iterations > 0, "반복 횟수는 1 이상이어야 합니다.");
        assertTrue(config.experiments() != null && !config.experiments().isEmpty(), "실험 설정이 비어 있습니다.");
        var ids = new HashSet<String>();
        for (Experiment experiment : config.experiments()) {
            assertTrue(experiment.id() != null && !experiment.id().isBlank() && ids.add(experiment.id()),
                    "실험 ID는 비어 있지 않고 고유해야 합니다.");
            assertNotNull(experiment.scenario(), "실험 ID " + experiment.id() + "의 시나리오가 필요합니다.");
            assertTrue(experiment.concurrentRequests() >= 2 && experiment.concurrentRequests() <= poolSize,
                    "동시 요청 수는 2 이상, DB 연결 풀 크기 이하여야 합니다.");
            if (experiment.scenario() == Scenario.TC_02) {
                assertEquals(2, experiment.concurrentRequests(), "TC-02는 양측 요청을 각각 한 번 실행합니다.");
            }
        }
    }

    private static Path requiredPath(String variable) {
        String value = System.getenv(variable);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Missing experiment environment variable " + variable);
        }
        return Path.of(value);
    }

    private enum Scenario {
        @JsonProperty("TC-01") TC_01("TC-01"),
        @JsonProperty("TC-02") TC_02("TC-02"),
        @JsonProperty("TC-03") TC_03("TC-03");

        private final String label;

        Scenario(String label) {
            this.label = label;
        }
    }

    private enum Outcome { AGREED, ACCEPTED, CONFLICT, DB_DUPLICATE, UNEXPECTED, NOT_RECORDED }

    private record Config(int iterations, List<Experiment> experiments) {}

    private record Experiment(String id, Scenario scenario,
            @JsonProperty("concurrent_requests") int concurrentRequests) {}

    private record Submission(Long roomId, String loginId, ConsentRequest request) {}

    private record RequestResult(Long roomId, Outcome outcome, Long elapsedNanos, Failure failure) {}

    private record Failure(String stage, List<String> types, String sqlState, Integer sqlCode, Integer httpStatus,
            String constraint) {
        private static Failure from(String stage, Throwable error) {
            List<String> types = new ArrayList<>();
            String sqlState = null;
            Integer sqlCode = null;
            String constraint = null;
            for (Throwable cause = error; cause != null; cause = cause.getCause()) {
                types.add(cause.getClass().getSimpleName());
                if (cause instanceof SQLException sql) {
                    sqlState = sql.getSQLState();
                    sqlCode = sql.getErrorCode();
                }
                if (cause instanceof ConstraintViolationException violation) {
                    constraint = violation.getConstraintName();
                }
            }
            Integer httpStatus = error instanceof ResponseStatusException response ? response.getStatusCode().value() : null;
            return new Failure(stage, types, sqlState, sqlCode, httpStatus, constraint);
        }
    }

    private record AgreementRow(Long agreementId, Long roomId, Long sellerId, Long buyerId,
            long quantity, BigDecimal unitPrice) {}

    private record ConsentRow(Long consentId, Long companyId, Long ownProposalId, Long otherProposalId) {}

    private record RoomRow(Long roomId, String status, List<ConsentRow> consents) {}

    private record DatabaseSnapshot(String postStatus, List<AgreementRow> agreements, List<RoomRow> rooms) {}

    private record DatabaseSession(String version, String isolation) {}

    private record ObservedDatabaseSession(String version,
            @JsonProperty("session_isolation") String sessionIsolation,
            @JsonProperty("request_transactions") long requestTransactions) {}

    private record RoundResult(String experimentId, String scenario, int iteration, Long postId,
            DatabaseSnapshot database, boolean responseValid, boolean databaseValid,
            List<RequestResult> requests, List<Failure> failures) {
        @JsonProperty("valid")
        public boolean valid() {
            return responseValid && databaseValid && failures.isEmpty();
        }
    }
}
