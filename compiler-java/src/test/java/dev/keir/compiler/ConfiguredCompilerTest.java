package dev.keir.compiler;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ConfiguredCompilerTest {
    private static final KeirCompiler COMPILER=new KeirCompiler();
    private static final KeirCompiler.Environment ENV=KeirCompiler.Environment.supported();

    @Test void emitsExactConfiguredArtifacts() throws Exception {
        for (String hook : List.of("review","summary")) {
            var result=COMPILER.compile(file(hook+"-source"),file("dcm"),ENV);
            assertTrue(result.succeeded(),result.diagnostics().toString());
            assertArrayEquals(file(hook+"-artifact"),result.artifact());
        }
    }

    @Test void rejectsInvalidDefaultsAndReservesParamsOnlyForConfiguredSource() throws Exception {
        var source=object(StrictData.parse(file("review-source"),"/source"));
        var params=object(source.get("params"));
        var defaults=object(params.get("defaults"));
        defaults.put("mode","unknown");
        assertFalse(COMPILER.compile(StrictData.canonical(source),file("dcm"),ENV).succeeded());
        defaults.put("mode","exclude");
        source.put("steps",List.of(Map.of("id","params","let",Map.of("literal",true))));
        assertEquals("DATAFLOW_UNAVAILABLE",COMPILER.compile(StrictData.canonical(source),file("dcm"),ENV)
                .diagnostics().getFirst().code());

        var legacy=Path.of("..","conformance","keir-4","evaluation");
        var old=object(StrictData.parse(Files.readAllBytes(legacy.resolve("local-source.json")),"/source"));
        old.put("steps",List.of(Map.of("id","params","let",Map.of("literal",true))));
        old.put("return",Map.of("record",Map.of("show",Map.of("cel","params"))));
        var retained=COMPILER.compile(StrictData.canonical(old),Files.readAllBytes(legacy.resolve("dcm.json")),ENV);
        assertTrue(retained.succeeded(),retained.diagnostics().toString());
    }

    private static byte[] file(String name) throws Exception {
        return Files.readAllBytes(Path.of("..","conformance","keir-5","configured",name+".json"));
    }

    @SuppressWarnings("unchecked")
    private static Map<String,Object> object(Object value) { return (Map<String,Object>)value; }
}
