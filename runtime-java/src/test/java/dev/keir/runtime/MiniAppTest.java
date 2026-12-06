package dev.keir.runtime;

import java.nio.file.Path;
import org.junit.jupiter.api.Test;

class MiniAppTest {
    @Test
    void admitsCompleteExactBundle() throws Exception {
        MiniAppSmoke.admitsCompleteExactBundle(Path.of("../conformance"));
    }

    @Test
    void comparesOrderedHostObservations() throws Exception {
        MiniAppSmoke.comparesOrderedHostObservations(Path.of("../conformance"));
    }
}
