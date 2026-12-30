package dev.keir.examples;

import java.io.DataOutputStream;
import java.io.IOException;
import java.nio.file.Path;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.FutureTask;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/** Reuses validator setup, while still checking every scenario's original bytes. */
final class TestScenarioSchemaChecker implements AutoCloseable {
    private final Process process;
    private final DataOutputStream requests;

    TestScenarioSchemaChecker(Path root, String python) throws IOException {
        process = new ProcessBuilder(python, "-B", "examples/java-host/src/test/resources/scenario-schema-checker.py")
                .directory(root.toFile()).redirectError(ProcessBuilder.Redirect.INHERIT).start();
        requests = new DataOutputStream(process.getOutputStream());
    }

    synchronized void check(byte[] bytes, String revision) {
        var exchange = new FutureTask<>(() -> {
            requests.writeInt(Integer.parseInt(revision));
            requests.writeInt(bytes.length);
            requests.write(bytes);
            requests.flush();
            return process.getInputStream().readNBytes(2);
        });
        Thread.ofVirtual().start(exchange);
        byte[] response;
        try {
            response = exchange.get(30, TimeUnit.SECONDS);
        } catch (ExecutionException | TimeoutException failure) {
            throw broken(failure);
        } catch (InterruptedException failure) {
            try {
                throw broken(failure);
            } finally {
                Thread.currentThread().interrupt();
            }
        }
        if (response.length != 2 || response[1] != '\n' || (response[0] != 'Y' && response[0] != 'N'))
            throw broken(new IOException("Invalid schema checker response"));
        if (response[0] == 'N') throw new IllegalArgumentException("Scenario structure rejected by shared schema");
    }

    private AssertionError broken(Exception failure) {
        var error = new AssertionError("Test schema checker failed", failure);
        try {
            close();
        } catch (AssertionError cleanupFailure) {
            error.addSuppressed(cleanupFailure);
        }
        return error;
    }

    @Override public void close() {
        process.destroyForcibly();
        try {
            if (!process.waitFor(5, TimeUnit.SECONDS)) throw new AssertionError("Test schema checker did not exit");
        } catch (InterruptedException failure) {
            Thread.currentThread().interrupt();
            throw new AssertionError("Interrupted reaping the test schema checker", failure);
        }
    }
}
