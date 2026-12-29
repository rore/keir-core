package dev.keir.runtime;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import org.junit.jupiter.api.Test;
import static dev.keir.runtime.RuntimeData.*;
import static org.junit.jupiter.api.Assertions.*;

class ConfiguredTest {
    @Test void configuredHooksExecuteWithOneImmutableSnapshot() throws Exception {
        var model = KeirRuntime.bindModel(file("dcm"),Map.of());
        assertTrue(model.succeeded(),String.valueOf(model.diagnostic()));
        var artifacts = Map.of("Review",file("review-artifact"),"Summary",file("summary-artifact"));
        var models = Map.of("Review",model.boundModel(),"Summary",model.boundModel());
        var digests = new LinkedHashSet<String>();
        for (String name : List.of("defaults","empty","later")) {
            var scenario=object(file(name));
            var given=map(scenario.get("given"),"");
            var expected=map(map(scenario.get("expect"),"").get("outcome"),"");
            var params=new LinkedHashMap<>(map(given.get("params"),""));
            var excluded=new ArrayList<>(list(params.get("excluded"),""));
            params.put("excluded",excluded);
            var bundle=MiniApp.prepare(manifest(artifacts),artifacts,models,params);
            assertEquals(digest(manifest(artifacts)),bundle.bundleDigest());
            assertEquals(expected.get("configDigest"),bundle.configDigest());
            assertTrue(digests.add(bundle.configDigest()));
            excluded.add("someday");
            for (var hook : bundle.hooks().values()) {
                var outcome=invoke(hook,given.get("input"),1010);
                assertArrayEquals(canonical(expected),outcome.toJson(),name);
                var expired=invoke(hook,given.get("input"),10);
                assertEquals("LIMIT_EXCEEDED",expired.classification());
                assertEquals(bundle.configDigest(),expired.configDigest());
            }
        }
    }

    @Test void rejectsMixedSettingsAndCrossedProducers() throws Exception {
        var bound=KeirRuntime.bindModel(file("dcm"),Map.of()).boundModel();
        var review=file("review-artifact");
        var values=map(map(object(file("defaults")).get("given"),"").get("params"),"");
        assertEquals("ADMISSION_INVALID",KeirRuntime.prepareProgram(review,bound).diagnostic().code());
        assertEquals("ADMISSION_INVALID",KeirRuntime.prepareProgram(review,bound,Map.of()).diagnostic().code());
        assertEquals("BUDGET_EXCEEDED",KeirRuntime.prepareProgram(review,bound,
                Map.of("excluded",Collections.nCopies(9,"someday"),"enabled",true,"mode","exclude","note","")).diagnostic().code());
        var oldProducer=object(review);
        oldProducer.put("compiler","keir-compiler-java/0.6.0");
        assertEquals("PIN_MISMATCH",KeirRuntime.prepareProgram(canonical(oldProducer),bound,values).diagnostic().code());
        var summary=object(file("summary-artifact"));
        map(map(summary.get("params"),"").get("defaults"),"").put("note","changed");
        var artifacts=Map.of("Review",review,"Summary",canonical(summary));
        var models=Map.of("Review",bound,"Summary",bound);
        assertThrows(IllegalArgumentException.class,()->MiniApp.prepare(manifest(artifacts),artifacts,models,values));
        var otherDcm=object(file("dcm"));
        map(map(otherDcm.get("types"),"").get("ProjectIds"),"").put("maxItems",7);
        map(map(summary.get("params"),"").get("defaults"),"").put("note","");
        map(summary.get("modelRef"),"").put("digest",digest(canonical(otherDcm)));
        var changedList=Map.of("Review",review,"Summary",canonical(summary));
        var otherModel=KeirRuntime.bindModel(canonical(otherDcm),Map.of()).boundModel();
        assertNotNull(otherModel);
        assertThrows(IllegalArgumentException.class,()->MiniApp.prepare(manifest(changedList),changedList,
                Map.of("Review",bound,"Summary",otherModel),values));
    }

    private static KeirRuntime.Outcome invoke(KeirRuntime.Prepared hook,Object input,long expires) {
        var context=new KeirRuntime.BoundEffectInvocation(Map.of(),new KeirRuntime.Deadline(()->10,expires),
                new Object(),Map.of("id","request1","source","item1"));
        return KeirRuntime.invokeBoundEffectProgram(hook,input,context).toCompletableFuture().join();
    }

    private static byte[] manifest(Map<String,byte[]> artifacts) {
        var hooks=new TreeMap<String,String>();
        artifacts.forEach((hook,artifact)->hooks.put(hook,digest(artifact)));
        return canonical(Map.of("format","keir-mini-app/1","hooks",hooks));
    }

    private static byte[] file(String name) throws Exception {
        return Files.readAllBytes(Path.of("..","conformance","keir-5","configured",name+".json"));
    }

    private static Map<String,Object> object(byte[] bytes) { return map(parseJson(bytes,Profile.ARTIFACT_BYTES),""); }
}
