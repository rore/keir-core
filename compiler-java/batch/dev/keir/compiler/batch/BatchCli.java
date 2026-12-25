package dev.keir.compiler.batch;

import dev.keir.compiler.KeirCompiler;
import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Compiles several sources in one process with the unchanged compiler on the class path.
 * Input: model count, models, job count, then a model index and a source for each job. Every document has its length first.
 * Output: a status, a length and that many bytes for each job in order, then the job count. Integers are big-endian.
 * Any other exit than 0 means that no part of the output may be used.
 */
public final class BatchCli {
    static final int MAX_DOCUMENT = 65_536, MAX_JOBS = 8_192, MAX_INPUT = 48 * 1_048_576;
    static final int MAX_ARTIFACT = 1_048_576, MAX_DIAGNOSTIC = 16_384, MAX_OUTPUT = 64 * 1_048_576;
    static final int ARTIFACT = 0, REJECTED = 1, FAILED = 2;

    private BatchCli() {}

    public static void main(String[] args) {
        int code;
        try { code = run(args, System.out); }
        catch (IOException | RuntimeException e) { code = 2; }
        System.exit(code);
    }

    static int run(String[] args, OutputStream stream) throws IOException {
        if (args.length != 1 || Files.size(Path.of(args[0])) > MAX_INPUT) return 2;
        byte[][] models, sources;
        int[] selected;
        try (var input = new DataInputStream(new BufferedInputStream(Files.newInputStream(Path.of(args[0]))))) {
            models = new byte[between(input.readInt(), 1, MAX_JOBS)][];
            for (int i = 0; i < models.length; i++) models[i] = document(input);
            sources = new byte[between(input.readInt(), 1, MAX_JOBS)][];
            selected = new int[sources.length];
            for (int i = 0; i < sources.length; i++) {
                selected[i] = between(input.readInt(), 0, models.length - 1);
                sources[i] = document(input);
            }
            if (input.read() != -1) return 2;
        }
        var output = new DataOutputStream(new BufferedOutputStream(stream, 65_536));
        long total = Integer.BYTES; // The job count at the end.
        for (int i = 0; i < sources.length; i++) {
            int status = FAILED;
            byte[] bytes = {};
            try {
                var result = new KeirCompiler().compile(sources[i], models[selected[i]], KeirCompiler.Environment.supported());
                if (result.succeeded()) {
                    byte[] artifact = result.artifact();
                    if (artifact.length <= MAX_ARTIFACT) {
                        status = ARTIFACT;
                        bytes = artifact;
                    }
                } else {
                    var diagnostic = result.diagnostics().get(0);
                    byte[] text = (diagnostic.code() + "\n" + diagnostic.path()).getBytes(StandardCharsets.UTF_8);
                    if (text.length <= MAX_DIAGNOSTIC) {
                        status = REJECTED;
                        bytes = text;
                    }
                }
            } catch (RuntimeException | StackOverflowError e) {
                // The compiler keeps no state between calls, so only this job is lost.
                status = FAILED;
            }
            total += 2 * Integer.BYTES + bytes.length;
            if (total > MAX_OUTPUT) return 2;
            output.writeInt(status);
            output.writeInt(bytes.length);
            output.write(bytes);
        }
        output.writeInt(sources.length);
        output.flush();
        return 0;
    }

    private static byte[] document(DataInputStream input) throws IOException {
        var bytes = new byte[between(input.readInt(), 0, MAX_DOCUMENT)];
        input.readFully(bytes);
        return bytes;
    }

    private static int between(int value, int least, int most) throws IOException {
        if (value < least || value > most) throw new IOException("Outside the batch limits.");
        return value;
    }
}
