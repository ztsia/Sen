package io.github.ztsia.sen.core.templates

import java.time.LocalDate
import java.time.LocalDateTime
import java.time.YearMonth
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue
import org.junit.jupiter.api.Assumptions.assumeTrue
import org.junit.jupiter.api.DynamicTest
import org.junit.jupiter.api.DynamicTest.dynamicTest
import org.junit.jupiter.api.TestFactory

// The properties of packages/core/src/templates/property.test.ts, over the same money templates of the golden
// file. Each run draws from a fixed seed and 300 runs each, so CI sees the same cases every time (B09 Done-when 2).

private const val SEED = 20261207L
private const val RUNS = 300

/** Epoch milliseconds of the earliest and latest `when` a filled template is read at: 2000 to 2099. */
private val WHEN_MIN: Long = LocalDate.of(2000, 1, 1).toEpochDay() * 86_400_000L
private val WHEN_MAX: Long = LocalDateTime.of(2099, 12, 31, 23, 59, 59).toEpochSecond(ZoneOffset.UTC) * 1000L + 999L

private val ISO_FORMAT: DateTimeFormatter = DateTimeFormatter.ofPattern("uuuu-MM-dd'T'HH:mm:ss'Z'")
private val ISO_SECOND = Regex("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z")

/** Characters a mutation may put in a literal run: none is a digit, a space or the bullet. */
private val REPLACEMENTS = listOf('x', 'Q', '#', '%', '&', '~', '*', '@', '!', '+')

private const val TEXT_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz /@'.-"
private const val REFERENCE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-"

/** The blanks that read up to the next literal run (`.+?`, `.*?`): a shorter match could take the text. */
private val LAZY: Set<Blank> = setOf(Blank.NAME, Blank.MERCHANT, Blank.SERVICE, Blank.ACCOUNT, Blank.ANY)

/** The money kinds, rejected templates included: the golden file keeps one. */
private val MONEY_KINDS_UNDER_TEST: Set<TemplateKind> = setOf(TemplateKind.OUT, TemplateKind.IN, TemplateKind.INTERNAL)

/** `1234` becomes `1,234`: thousands separators in threes. */
private fun commas(digits: String): String {
    val out = StringBuilder()
    for (i in digits.indices) {
        if (i > 0 && (digits.length - i) % 3 == 0) out.append(',')
        out.append(digits[i])
    }
    return out.toString()
}

/** Every text the amount pattern accepts for [sen]: with or without commas, and 0, 1 or 2 decimals where the value allows. */
private fun amountForms(sen: Long): List<String> {
    val ringgit = sen / 100
    val cents = sen % 100
    val wholes = mutableListOf(ringgit.toString())
    if (ringgit >= 1000) wholes.add(commas(ringgit.toString()))
    val decimals = mutableListOf<String>()
    if (cents == 0L) decimals.add("")
    if (cents % 10 == 0L) decimals.add(".${cents / 10}")
    decimals.add(".${cents.toString().padStart(2, '0')}")
    return wholes.flatMap { w -> decimals.map { d -> "$w$d" } }
}

/** A sen value to test: the edges of the range often, and small values, and any value in between. */
private fun senSample(rnd: Random): Long = when (rnd.nextInt(5)) {
    0 -> MAX_SEN
    1 -> rnd.nextLong(0, 1_000)
    else -> rnd.nextLong(0, MAX_SEN + 1)
}

/** Strings of up to [max] characters from [chars], each drawn at random. */
private fun charsOf(rnd: Random, chars: String, min: Int, max: Int): String {
    val n = rnd.nextInt(min, max + 1)
    return buildString { repeat(n) { append(chars[rnd.nextInt(chars.length)]) } }
}

/** Text for the never-invents check: amount-like characters, spaces and no-break spaces, and any code unit. */
private fun anyText(rnd: Random, max: Int): String {
    val pool = "0123456789.,  -+RMx •　 '"
    val n = rnd.nextInt(0, max + 1)
    return buildString {
        repeat(n) {
            if (rnd.nextBoolean()) append(pool[rnd.nextInt(pool.length)]) else append(rnd.nextInt(0x10000).toChar())
        }
    }
}

private fun assertWholeOrNull(text: String) {
    val got = Engine.amountToSen(text)
    assertTrue(got == null || got in 0..MAX_SEN, "amountToSen gave $got for ${text.map { it.code }}")
}

/** A template's text as literal runs and blanks, in order. The text is already normalised. */
private sealed interface Part {
    data class Lit(val text: String) : Part
    data class Slot(val blank: Blank) : Part
}

private fun partsOf(src: String): List<Part> {
    val parts = mutableListOf<Part>()
    var last = 0
    for (m in Regex("\\{([a-z]+)\\}").findAll(src)) {
        if (m.range.first > last) parts.add(Part.Lit(src.substring(last, m.range.first)))
        parts.add(Part.Slot(Blank.ofToken(m.groupValues[1]) ?: error("an unknown blank in $src")))
        last = m.range.last + 1
    }
    if (last < src.length) parts.add(Part.Lit(src.substring(last)))
    return parts
}

/** What a blank's value should read as. */
private sealed interface Value {
    data class Sen(val sen: Long) : Value
    data class Text(val text: String) : Value
    data class Date(val year: Int, val month: Int, val day: Int) : Value
    data class Time(val hour24: Int, val minute: Int) : Value
}

/** One part, filled: its text, and for a blank its value as the engine should read it. */
private class Filled(val text: String, val blank: Blank? = null, val value: Value? = null)

/** A literal run that a change of one character must break, by side and by index in its parts. */
private enum class Side { TITLE, TEXT }

private data class RunRef(val side: Side, val index: Int)

/**
 * A draw that passes [ok]: the filter of a property generator, which draws again until one does. Gives up after
 * 10,000 draws, which only a generator that can never pass would do.
 */
private fun <T> drawUntil(draw: () -> T, ok: (T) -> Boolean): T {
    repeat(10_000) {
        val v = draw()
        if (ok(v)) return v
    }
    error("no value passed the filter in 10,000 draws")
}

/**
 * Whether a value can sit before the literal [follow] without a shorter lazy match taking the text: the value holds
 * no literal run of the template, has no stray spaces at its ends, and no tail of it starts with [follow].
 */
private fun safeBefore(v: String, runs: List<String>, follow: String?): Boolean {
    if (v != v.trim()) return false
    if (runs.any { v.contains(it) }) return false
    if (follow == null) return true
    val joined = v + follow
    for (k in 1 until v.length) if (joined.substring(k).startsWith(follow)) return false
    return true
}

/** One blank, filled with a random value that reads back as its [Value]. */
private fun blankFill(rnd: Random, blank: Blank, follow: String?, runs: List<String>): Filled = when (blank) {
    Blank.AMOUNT, Blank.BALANCE -> {
        val sen = senSample(rnd)
        Filled(amountForms(sen).random(rnd), blank, Value.Sen(sen))
    }
    Blank.DATE -> {
        val year = rnd.nextInt(2000, 2100)
        val month = rnd.nextInt(1, 13)
        val day = rnd.nextInt(1, YearMonth.of(year, month).lengthOfMonth() + 1)
        Filled("$day/$month/$year", blank, Value.Date(year, month, day))
    }
    Blank.TIME -> {
        val hour = rnd.nextInt(1, 13)
        val minute = rnd.nextInt(0, 60)
        val meridiem = listOf("AM", "PM", "am", "pm").random(rnd)
        val space = rnd.nextBoolean()
        Filled(
            "$hour:${minute.toString().padStart(2, '0')}${if (space) " " else ""}$meridiem",
            blank,
            Value.Time((hour % 12) + (if (meridiem.uppercase() == "PM") 12 else 0), minute),
        )
    }
    Blank.REFERENCE -> {
        val text = drawUntil({ charsOf(rnd, REFERENCE_CHARS, 1, 12) }) { safeBefore(it, runs, follow) }
        Filled(text, blank, Value.Text(text))
    }
    Blank.ANY -> Filled(drawUntil({ charsOf(rnd, TEXT_CHARS, 0, 20) }) { safeBefore(it, runs, follow) }, blank)
    Blank.NAME, Blank.MERCHANT, Blank.SERVICE, Blank.ACCOUNT -> {
        val text = drawUntil({ charsOf(rnd, TEXT_CHARS, 1, 20) }) { safeBefore(it, runs, follow) }
        Filled(text, blank, Value.Text(text))
    }
}

/** Every part of one string, filled: literals as they are, each blank with a random value. One entry per part. */
private fun fillsFor(rnd: Random, src: String, runs: List<String>): List<Filled> {
    val ps = partsOf(src)
    return ps.mapIndexed { i, p ->
        when (p) {
            is Part.Lit -> Filled(p.text)
            is Part.Slot -> blankFill(rnd, p.blank, (ps.getOrNull(i + 1) as? Part.Lit)?.text, runs)
        }
    }
}

private fun render(fills: List<Filled>): String = fills.joinToString("") { it.text }

/** The literal runs of a template, title and text: no value may contain one. */
private fun literalRunsOf(vararg srcs: String): List<String> =
    srcs.flatMap { src -> partsOf(src).mapNotNull { (it as? Part.Lit)?.text?.takeIf { t -> t.isNotBlank() } } }

/** The literal runs that a change of one character must break: no lazy blank may absorb the change. */
private fun mutableRuns(side: Side, ps: List<Part>): List<RunRef> {
    val found = mutableListOf<RunRef>()
    for ((i, p) in ps.withIndex()) {
        if (p !is Part.Lit) continue
        val left = ps.getOrNull(i - 1)
        val right = ps.getOrNull(i + 1)
        val leftFixed = !(left is Part.Slot && left.blank in LAZY)
        val rightFixed = !(right is Part.Slot && right.blank in LAZY)
        val changeable = p.text.any { it !in '0'..'9' && it != ' ' }
        if (leftFixed && rightFixed && changeable) found.add(RunRef(side, i))
    }
    return found
}

private fun isoOf(epochMs: Long): String =
    LocalDateTime.ofEpochSecond(Math.floorDiv(epochMs, 1000L), 0, ZoneOffset.UTC).format(ISO_FORMAT)

private fun eventOf(packageName: String, title: String, text: String, whenMs: Long) = EngineEvent(
    id = "e",
    packageName = packageName,
    title = title,
    text = text,
    bigText = null,
    whenMs = whenMs,
)

/** The first occurrence of each blank with a value, which is the one a read keeps. */
private fun firstValues(title: List<Filled>, text: List<Filled>): Map<Blank, Value> {
    val first = HashMap<Blank, Value>()
    for (f in title + text) {
        val b = f.blank
        val v = f.value
        if (b != null && v != null && !first.containsKey(b)) first[b] = v
    }
    return first
}

/** A filled money template reads back the values it was filled with, normalised, with an integer amount. */
private fun readsBack(key: String, template: Template, compiled: Compiled, titleSrc: String, textSrc: String, runs: List<String>) {
    val rnd = Random(SEED)
    repeat(RUNS) {
        val title = fillsFor(rnd, titleSrc, runs)
        val text = fillsFor(rnd, textSrc, runs)
        val whenMs = rnd.nextLong(WHEN_MIN, WHEN_MAX + 1)
        val r = assertNotNull(
            Engine.read(compiled, eventOf(template.packageName, render(title), render(text), whenMs)),
            "a filled $key reads",
        )

        val first = firstValues(title, text)
        fun sen(b: Blank): Long? = (first[b] as? Value.Sen)?.sen
        fun str(b: Blank): String? = (first[b] as? Value.Text)?.text?.replace(Regex(" +"), " ")
        assertEquals(
            Result(
                kind = template.kind,
                amount = sen(Blank.AMOUNT),
                balance = sen(Blank.BALANCE),
                name = str(Blank.NAME),
                merchant = str(Blank.MERCHANT),
                service = str(Blank.SERVICE),
                account = str(Blank.ACCOUNT),
                reference = str(Blank.REFERENCE),
                occurredAt = r.occurredAt,
            ),
            r,
            "$key read back",
        )
        r.amount?.let { assertTrue(it in 0..MAX_SEN, "amount $it in range") }

        val date = first[Blank.DATE] as? Value.Date
        val time = first[Blank.TIME] as? Value.Time
        when {
            // Both read: that KL wall-clock time, minus 8 hours.
            date != null && time != null -> assertEquals(
                isoOf(LocalDateTime.of(date.year, date.month, date.day, time.hour24, time.minute).toEpochSecond(ZoneOffset.ofHours(8)) * 1000L),
                r.occurredAt,
                "$key occurredAt from date and time",
            )
            // Neither: `when`, truncated to the second.
            date == null && time == null -> assertEquals(isoOf(Math.floorDiv(whenMs, 1000L) * 1000L), r.occurredAt, "$key occurredAt from when")
            // One of the two: which day it lands on depends on `when`, and the golden file checks that. Here, its shape.
            else -> assertTrue(ISO_SECOND.matches(r.occurredAt), "$key occurredAt shape: ${r.occurredAt}")
        }
    }
}

/** Changing one character of a literal run stops the template from reading the event. */
private fun stopsOnChange(key: String, template: Template, compiled: Compiled, titleSrc: String, textSrc: String, runs: List<String>, mutable: List<RunRef>) {
    val rnd = Random(SEED)
    repeat(RUNS) {
        val title = fillsFor(rnd, titleSrc, runs)
        val text = fillsFor(rnd, textSrc, runs)
        val whenMs = rnd.nextLong(WHEN_MIN, WHEN_MAX + 1)

        val choice = mutable[rnd.nextInt(mutable.size)]
        val fills = if (choice.side == Side.TITLE) title else text
        val chars = fills[choice.index].text.toCharArray()
        val editable = chars.indices.filter { chars[it] !in '0'..'9' && chars[it] != ' ' }
        val at = editable[rnd.nextInt(editable.size)]
        val original = chars[at]
        chars[at] = REPLACEMENTS.filter { it != original }.random(rnd)
        val mutated = Filled(String(chars))

        val titleOut = if (choice.side == Side.TITLE) title.mapIndexed { i, f -> if (i == choice.index) mutated else f } else title
        val textOut = if (choice.side == Side.TEXT) text.mapIndexed { i, f -> if (i == choice.index) mutated else f } else text

        assertNull(
            Engine.read(compiled, eventOf(template.packageName, render(titleOut), render(textOut), whenMs)),
            "$key still reads after one character of a literal run changed",
        )
    }
}

class PropertyTest {
    @Test
    fun amountRoundTripsToTheSameWholeSen() {
        val rnd = Random(SEED)
        repeat(RUNS) {
            val sen = senSample(rnd)
            for (text in amountForms(sen)) {
                assertEquals(sen, Engine.amountToSen(text), "amount \"$text\"")
            }
        }
    }

    @Test
    fun amountToSenNeverReturnsAnythingButAWholeSenWithinMax() {
        val rnd = Random(SEED)
        repeat(RUNS) { assertWholeOrNull(anyText(rnd, 20)) }
        repeat(RUNS) { assertWholeOrNull(charsOf(rnd, "0123456789.,", 0, 20)) }
    }

    @TestFactory
    fun filledTemplatesReadBackAndChangedRunsStopThem(): List<DynamicTest> =
        Golden.templates.filter { it.template.kind in MONEY_KINDS_UNDER_TEST }.flatMap { t ->
            val key = t.key
            val titleSrc = Engine.normalise(t.template.title)
            val textSrc = Engine.normalise(t.template.text)
            val runs = literalRunsOf(titleSrc, textSrc)
            val compiled = Engine.compile(t.template)
            val mutable = mutableRuns(Side.TITLE, partsOf(titleSrc)) + mutableRuns(Side.TEXT, partsOf(textSrc))
            listOf(
                dynamicTest("$key: reads back the values it was filled with") {
                    readsBack(key, t.template, compiled, titleSrc, textSrc, runs)
                },
                if (mutable.isEmpty()) {
                    // Skipped, and listed as skipped: every literal run here sits next to a lazy blank, which could absorb a change.
                    dynamicTest("$key: a changed literal run stops the match (no run here is safe to change)") {
                        assumeTrue(false, "every literal run sits next to a lazy blank")
                    }
                } else {
                    dynamicTest("$key: a changed literal run stops the match") {
                        stopsOnChange(key, t.template, compiled, titleSrc, textSrc, runs, mutable)
                    }
                },
            )
        }
}
