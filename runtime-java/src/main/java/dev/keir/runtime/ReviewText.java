package dev.keir.runtime;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Text operations use the same pinned Unicode data as the Node runtime. */
final class ReviewText {
    private static final int HANGUL = 0xac00, LEADING = 0x1100, VOWEL = 0x1161, TRAILING = 0x11a7;

    private ReviewText() {}

    private static final class Data {
        private static final Map<Integer, int[]> DECOMPOSITION = new HashMap<>(), FOLD = new HashMap<>();
        private static final Map<Long, Integer> COMPOSITION = new HashMap<>();
        private static final int[][] COMBINING, WORD, WHITE_SPACE;

        static {
            try (var stream = ReviewText.class.getResourceAsStream("unicode-15.1.json")) {
                if (stream == null) throw new IllegalStateException("Missing Unicode 15.1 data.");
                var data = (Map<?, ?>) RuntimeData.parseJson(stream.readAllBytes(), 1_048_576);
                if (!"15.1.0".equals(data.get("version"))) throw new IllegalStateException("Wrong Unicode data version.");
                COMBINING = ranges(data.get("combining"));
                WORD = ranges(data.get("word"));
                WHITE_SPACE = ranges(data.get("whiteSpace"));
                loadMapping(DECOMPOSITION, data.get("decomposition"));
                loadMapping(FOLD, data.get("fold"));
                for (int[] row : ranges(data.get("composition"))) COMPOSITION.put(pair(row[0], row[1]), row[2]);
            } catch (IOException failure) {
                throw new ExceptionInInitializerError(failure);
            }
        }

        private static int[][] ranges(Object value) {
            return ((List<?>) value).stream().map(Data::points).toArray(int[][]::new);
        }

        private static int[] points(Object value) {
            return ((List<?>) value).stream().mapToInt(point -> ((Number) point).intValue()).toArray();
        }

        private static void loadMapping(Map<Integer, int[]> target, Object value) {
            for (Object entry : (List<?>) value) {
                var row = (List<?>) entry;
                target.put(((Number) row.get(0)).intValue(), points(row.get(1)));
            }
        }
    }

    private static long pair(int left, int right) {
        return (long) left * 0x110000 + right;
    }

    private static int property(int[][] ranges, int point) {
        int lo = 0, hi = ranges.length;
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            int[] range = ranges[mid];
            if (point < range[0]) hi = mid;
            else if (point > range[1]) lo = mid + 1;
            else return range.length == 2 ? 1 : range[2];
        }
        return 0;
    }

    private static int compose(int left, int right) {
        if (left >= LEADING && left < LEADING + 19 && right >= VOWEL && right < VOWEL + 21)
            return HANGUL + ((left - LEADING) * 21 + right - VOWEL) * 28;
        if (left >= HANGUL && left < HANGUL + 11172 && (left - HANGUL) % 28 == 0
                && right > TRAILING && right < TRAILING + 28) return left + right - TRAILING;
        return Data.COMPOSITION.getOrDefault(pair(left, right), -1);
    }

    private static void decompose(int point, List<Integer> points, List<Integer> classes) {
        int offset = point - HANGUL;
        if (offset >= 0 && offset < 11172) {
            decompose(LEADING + offset / 588, points, classes);
            decompose(VOWEL + offset % 588 / 28, points, classes);
            if (offset % 28 != 0) decompose(TRAILING + offset % 28, points, classes);
            return;
        }
        int[] mapping = Data.DECOMPOSITION.get(point);
        if (mapping != null) {
            for (int part : mapping) decompose(part, points, classes);
            return;
        }
        int rank = property(Data.COMBINING, point);
        int index = points.size();
        while (rank != 0 && index > 0 && classes.get(index - 1) > rank) index--;
        points.add(index, point);
        classes.add(index, rank);
    }

    static String normalizeNfc(String text) {
        var points = new ArrayList<Integer>();
        var classes = new ArrayList<Integer>();
        text.codePoints().forEach(point -> decompose(point, points, classes));
        int[] output = new int[points.size()];
        int size = 0, starter = -1, previousRank = 0;
        for (int i = 0; i < points.size(); i++) {
            int point = points.get(i), rank = classes.get(i);
            int combined = starter >= 0 && (previousRank == 0 || previousRank < rank)
                    ? compose(output[starter], point) : -1;
            if (combined >= 0) output[starter] = combined;
            else {
                if (rank == 0) starter = size;
                output[size++] = point;
                previousRank = rank;
            }
        }
        return new String(output, 0, size);
    }

    private static String bounded(String text, int limit) {
        if (text == null || text.length() > limit
                || text.codePoints().anyMatch(point -> point >= 0xd800 && point <= 0xdfff)
                || text.getBytes(StandardCharsets.UTF_8).length > limit)
            throw new IllegalArgumentException("Invalid text operand.");
        return text;
    }

    private static String transformed(String text, boolean ignoreCase) {
        String nfc = bounded(normalizeNfc(bounded(text, 256)), 1024);
        if (!ignoreCase) return nfc;
        var folded = new StringBuilder();
        nfc.codePoints().forEach(point -> {
            int[] mapping = Data.FOLD.get(point);
            if (mapping == null) folded.appendCodePoint(point);
            else for (int part : mapping) folded.appendCodePoint(part);
        });
        return bounded(normalizeNfc(bounded(folded.toString(), 1024)), 1024);
    }

    private static Set<String> words(String text) {
        var result = new HashSet<String>();
        int start = 0;
        boolean hasLetterOrNumber = false;
        for (int i = 0; i < text.length();) {
            int point = text.codePointAt(i), next = i + Character.charCount(point);
            int kind = property(Data.WORD, point);
            if (kind == 0) {
                if (hasLetterOrNumber) result.add(text.substring(start, i));
                start = next;
                hasLetterOrNumber = false;
            } else if (kind == 2) hasLetterOrNumber = true;
            i = next;
        }
        if (hasLetterOrNumber) result.add(text.substring(start));
        return result;
    }

    private static String term(String text, boolean ignoreCase) {
        String value = transformed(text, ignoreCase);
        if (value.codePoints().allMatch(point -> property(Data.WHITE_SPACE, point) != 0))
            throw new IllegalArgumentException("Invalid search term.");
        return value;
    }

    static boolean contains(String text, String needle) {
        return transformed(text, false).contains(term(needle, false));
    }

    static boolean matchesAny(String text, List<?> terms, String mode, boolean ignoreCase) {
        boolean whole = "WHOLE_WORD".equals(mode);
        if (terms.size() > 16 || !whole && !"SUBSTRING".equals(mode))
            throw new IllegalArgumentException("Invalid text match settings.");
        var needles = new ArrayList<String>();
        for (Object term : terms) {
            if (!(term instanceof String string)) throw new IllegalArgumentException("Invalid search term.");
            String value = term(string, ignoreCase);
            if (whole && !words(value).contains(value))
                throw new IllegalArgumentException("Invalid search term.");
            needles.add(value);
        }
        String value = transformed(text, ignoreCase);
        if (whole) {
            var tokens = words(value);
            return needles.stream().anyMatch(tokens::contains);
        }
        return needles.stream().anyMatch(value::contains);
    }
}
