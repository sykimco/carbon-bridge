package com.carbonbridge.support;

import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;
import java.util.regex.Pattern;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.Environment;

public final class ConcurrencyDatabaseGuard implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    private static final Pattern CI_URL = Pattern.compile(
            "jdbc:mysql://127\\.0\\.0\\.1:([0-9]{1,5})/carbon_bridge_ci_test");
    private static final String BENCH_DATABASE = "carbon_bridge_concurrency_bench";
    private static final String BENCH_LOCK = "carbon_bridge_bench_experiment";

    @Override
    public void initialize(ConfigurableApplicationContext context) {
        Environment env = context.getEnvironment();
        String target = env.getProperty("CONCURRENCY_TEST_DB_TARGET", "");
        String url = required(env, "CONCURRENCY_TEST_DB_URL");
        String user = required(env, "CONCURRENCY_TEST_DB_USERNAME");
        String password = required(env, "CONCURRENCY_TEST_DB_PASSWORD");

        validateEffectiveProperties(env, url, user, password);
        if ("ci".equals(target)) {
            var endpoint = CI_URL.matcher(url);
            if (!"true".equals(env.getProperty("GITHUB_ACTIONS")) || !endpoint.matches()
                    || Integer.parseInt(endpoint.group(1)) < 1
                    || Integer.parseInt(endpoint.group(1)) > 65535) {
                throw new IllegalStateException("CI concurrency tests require the GitHub Actions MySQL service.");
            }
        } else if ("bench".equals(target)) {
            int benchPort = env.getRequiredProperty("CONCURRENCY_TEST_BENCH_PORT", Integer.class);
            int devPort = env.getRequiredProperty("CONCURRENCY_TEST_DEV_PORT", Integer.class);
            validateBenchTarget(url, benchPort, devPort);
            long owner = env.getRequiredProperty("CONCURRENCY_TEST_BENCH_LOCK_OWNER", Long.class);
            verifyExperimentLock(url, user, password, owner);
        } else {
            throw new IllegalStateException("Run local consent tests using benchmarks/run_consent_experiment.py.");
        }
    }

    static void validateBenchTarget(String url, int benchPort, int devPort) {
        String expected = "jdbc:mysql://127.0.0.1:" + benchPort + "/" + BENCH_DATABASE;
        if (benchPort < 1 || benchPort > 65535 || benchPort == devPort || !expected.equals(url)) {
            throw new IllegalStateException("Consent tests require the dedicated loopback benchmark schema and port.");
        }
    }

    private static void validateEffectiveProperties(Environment env, String url, String user, String password) {
        if (!url.equals(env.getProperty("spring.datasource.url"))
                || !user.equals(env.getProperty("spring.datasource.username"))
                || !password.equals(env.getProperty("spring.datasource.password"))) {
            throw new IllegalStateException("Spring datasource overrides conflict with the explicit consent test database.");
        }
        for (String property : new String[]{
                "spring.datasource.jndi-name", "spring.datasource.type",
                "spring.datasource.hikari.jdbc-url", "spring.datasource.hikari.username",
                "spring.datasource.hikari.password", "spring.datasource.hikari.data-source-class-name",
                "spring.datasource.hikari.data-source-jndi",
                "spring.flyway.url", "spring.flyway.user", "spring.flyway.password",
                "spring.flyway.schemas", "spring.flyway.default-schema"}) {
            if (env.containsProperty(property)) {
                throw new IllegalStateException("Consent tests cannot override " + property + ".");
            }
        }
    }

    private static void verifyExperimentLock(String url, String user, String password, long owner) {
        Properties properties = new Properties();
        properties.setProperty("user", user);
        properties.setProperty("password", password);
        properties.setProperty("connectTimeout", "5000");
        properties.setProperty("socketTimeout", "5000");
        try (var connection = DriverManager.getConnection(url, properties);
                var statement = connection.prepareStatement("SELECT IS_USED_LOCK(?)")) {
            statement.setString(1, BENCH_LOCK);
            try (var result = statement.executeQuery()) {
                if (owner <= 0 || !result.next() || result.getLong(1) != owner) {
                    throw new IllegalStateException("The benchmark launcher must hold the experiment lock.");
                }
            }
        } catch (SQLException error) {
            throw new IllegalStateException("Could not verify the locked benchmark database.", error);
        }
    }

    private static String required(Environment env, String property) {
        String value = env.getProperty(property, "");
        if (value.isBlank()) {
            throw new IllegalStateException("Missing " + property + " for consent tests.");
        }
        return value;
    }
}
