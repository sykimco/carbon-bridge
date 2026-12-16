package com.carbonbridge.support;

import org.junit.jupiter.api.Test;
import org.springframework.context.support.GenericApplicationContext;
import org.springframework.mock.env.MockEnvironment;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ConcurrencyDatabaseGuardTest {

    private static final String LOCAL_BENCH = "jdbc:mysql://127.0.0.1:3308/carbon_bridge_concurrency_bench";
    private static final String CI_DB = "jdbc:mysql://127.0.0.1:3306/carbon_bridge_ci_test";

    @Test
    void localTestsRequireTheDedicatedSchemaAndPort() {
        assertDoesNotThrow(() -> ConcurrencyDatabaseGuard.validateBenchTarget(LOCAL_BENCH, 3308, 3307));
        assertThrows(IllegalStateException.class, () -> ConcurrencyDatabaseGuard.validateBenchTarget(
                "jdbc:mysql://127.0.0.1:3307/carbon_bridge", 3308, 3307));
        assertThrows(IllegalStateException.class, () -> ConcurrencyDatabaseGuard.validateBenchTarget(
                "jdbc:mysql://127.0.0.1:3307/carbon_bridge_concurrency_bench", 3307, 3307));
        assertThrows(IllegalStateException.class, () -> ConcurrencyDatabaseGuard.validateBenchTarget(
                "jdbc:mysql://127.0.0.1:3308/carbon_bridge_bench", 3308, 3307));
    }

    @Test
    void rejectsAnEffectiveDatasourceOverride() {
        MockEnvironment env = databaseEnvironment(LOCAL_BENCH, "bench")
                .withProperty("spring.datasource.url", "jdbc:mysql://127.0.0.1:3307/carbon_bridge");
        assertThrows(IllegalStateException.class, () -> initialize(env));
    }

    @Test
    void ciTargetRequiresGitHubActionsAndItsExplicitServiceUrl() {
        assertThrows(IllegalStateException.class, () -> initialize(databaseEnvironment(CI_DB, "ci")));
        assertThrows(IllegalStateException.class, () -> initialize(databaseEnvironment(LOCAL_BENCH, "ci")
                .withProperty("GITHUB_ACTIONS", "true")));
        assertThrows(IllegalStateException.class, () -> initialize(
                databaseEnvironment("jdbc:mysql://127.0.0.1:3306/carbon_bridge", "ci")
                        .withProperty("GITHUB_ACTIONS", "true")));
        assertDoesNotThrow(() -> initialize(databaseEnvironment(CI_DB, "ci")
                .withProperty("GITHUB_ACTIONS", "true")));
    }

    private static MockEnvironment databaseEnvironment(String url, String target) {
        return new MockEnvironment()
                .withProperty("CONCURRENCY_TEST_DB_TARGET", target)
                .withProperty("CONCURRENCY_TEST_DB_URL", url)
                .withProperty("CONCURRENCY_TEST_DB_USERNAME", "test-user")
                .withProperty("CONCURRENCY_TEST_DB_PASSWORD", "test-password")
                .withProperty("spring.datasource.url", url)
                .withProperty("spring.datasource.username", "test-user")
                .withProperty("spring.datasource.password", "test-password");
    }

    private static void initialize(MockEnvironment env) {
        try (var context = new GenericApplicationContext()) {
            context.setEnvironment(env);
            new ConcurrencyDatabaseGuard().initialize(context);
        }
    }
}
