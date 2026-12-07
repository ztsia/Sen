package io.github.ztsia.sen.core.templates

import java.text.Normalizer
import java.time.DateTimeException
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneOffset
import java.util.regex.Pattern

// The template engine (B09), ported line by line from packages/core/src/templates/engine.ts. Both engines read
// the same golden file (fixtures/parse/golden.json), so every rule here is the contract in
// docs/plans/B09-template-engine.md. Pure Kotlin, no Android: the capture core's tests run without an SDK.

/** The mask's bullet, U+2022: a digit the notification's mask hid (D119). */
private const val BULLET = '•'

private const val DAY_MS = 86_400_000L
private const val HOUR_MS = 3_600_000L
private const val MINUTE_MS = 60_000L

/** Kuala Lumpur is UTC+8 all year, with no daylight saving: its wall-clock time minus this is UTC. */
private const val KL_OFFSET_MS = 8 * HOUR_MS

/** The curly quotes and modifier letters the contract maps to a straight `'`: U+2018, U+2019, U+02BC, U+2032. */
private val QUOTE_CODES: Set<Int> = setOf(0x2018, 0x2019, 0x02BC, 0x2032)

/** The characters the regular expression syntax gives a meaning to; a literal one gets a backslash. */
private const val SPECIAL = "^\$\\.*+?()[]{}|/"

/** A digit, or the mask's bullet (D119): a masked event still reads. */
private const val DIGIT_OR_BULLET = "[0-9•]"

/** A ringgit amount in integer sen's own grammar (parseSen): no leading zero, commas in threes, two decimals at most. */
private const val AMOUNT = "(?:[1-9][0-9]{0,2}(?:,[0-9]{3})+|[1-9][0-9]*|0)(?:\\.[0-9]{1,2})?"

/** Each blank's fixed pattern (the contract's table). Only the groups around them are capturing. */
private val BLANK_PATTERN: Map<Blank, String> = mapOf(
    Blank.AMOUNT to AMOUNT,
    Blank.BALANCE to AMOUNT,
    Blank.NAME to ".+?",
    Blank.MERCHANT to ".+?",
    Blank.SERVICE to ".+?",
    Blank.ACCOUNT to ".+?",
    Blank.REFERENCE to "[^ ]+",
    Blank.DATE to "${DIGIT_OR_BULLET}{1,2}/${DIGIT_OR_BULLET}{1,2}/${DIGIT_OR_BULLET}{4}",
    Blank.TIME to "${DIGIT_OR_BULLET}{1,2}:${DIGIT_OR_BULLET}{2} ?(?:AM|PM|am|pm)",
    Blank.ANY to ".*?",
)

/** `{date}` as it reads: day, month and year. Four-digit years only. */
private val DATE_TEXT = Regex("([0-9]{1,2})/([0-9]{1,2})/([0-9]{4})")

/** `{time}` as it reads: a 12-hour clock, the space before AM or PM optional. */
private val TIME_TEXT = Regex("([0-9]{1,2}):([0-9]{2}) ?(AM|PM|am|pm)")

/** Whether a template shows a money amount: `RM` or `MYR`, then a digit, the way a bank writes it. */
private val AMOUNT_SHAPE = Pattern.compile("(?:RM|MYR) ?[0-9]")

/** A literal in a template, or a blank, as the tokeniser reads them. */
private sealed interface Token {
    data class Literal(val text: String) : Token
    data class Hole(val blank: Blank) : Token
}

/** One side's pattern source, and the blank each of its groups reads. */
private class Source(val src: String, val groups: List<Blank>)

/** Whether a code point is one of the whitespace-like characters the contract collapses (steps 2 and 3). */
private fun isSpaceLike(c: Int): Boolean =
    (c in 0x0009..0x000D) ||
        c == 0x0020 ||
        c == 0x0085 ||
        c == 0x00A0 ||
        c == 0x1680 ||
        (c in 0x2000..0x200A) ||
        c == 0x2028 ||
        c == 0x2029 ||
        c == 0x202F ||
        c == 0x205F ||
        c == 0x3000 ||
        c == 0xFEFF

/**
 * JavaScript's `trim()`: the whitespace and line terminators it strips. It is [isSpaceLike] without U+0085,
 * which JavaScript keeps. Kotlin's `trim()` strips a different set, so it isn't used.
 */
private fun isJsWhite(c: Int): Boolean = c != 0x0085 && isSpaceLike(c)

private fun jsTrim(s: String): String {
    var start = 0
    var end = s.length
    while (start < end && isJsWhite(s[start].code)) start++
    while (end > start && isJsWhite(s[end - 1].code)) end--
    return s.substring(start, end)
}

/** Digits folded one at a time, so no float ever touches a sen value. Callers pass only ASCII digits. */
private fun digitsOf(text: String): Int {
    var n = 0
    for (ch in text) n = n * 10 + (ch.code - '0'.code)
    return n
}

/** Whether a run of text is all ASCII digits. */
private fun isAsciiDigits(text: String): Boolean = text.all { it in '0'..'9' }

/** The compiled pattern's source for a literal run: each character escaped, and each digit made to match the bullet too. */
private fun escapeLiteral(lit: String): String {
    val out = StringBuilder()
    var i = 0
    while (i < lit.length) {
        val cp = lit.codePointAt(i)
        i += Character.charCount(cp)
        when {
            cp < 0x80 && SPECIAL.indexOf(cp.toChar()) >= 0 -> out.append('\\').appendCodePoint(cp)
            cp in '0'.code..'9'.code -> out.append('[').appendCodePoint(cp).append(BULLET).append(']')
            else -> out.appendCodePoint(cp)
        }
    }
    return out.toString()
}

/** Splits normalised text into literal runs and blanks, refusing anything a template may not contain. */
private fun tokenise(src: String): List<Token> {
    val tokens = mutableListOf<Token>()
    val lit = StringBuilder()
    var i = 0
    while (i < src.length) {
        val ch = src[i]
        if (ch == '}') throw IllegalArgumentException("a } outside a blank, in \"$src\"")
        if (ch != '{') {
            lit.append(ch)
            i++
            continue
        }
        val close = src.indexOf('}', i)
        if (close == -1) throw IllegalArgumentException("a { with no }, in \"$src\"")
        val name = src.substring(i + 1, close)
        val blank = Blank.ofToken(name) ?: throw IllegalArgumentException("an unknown blank {$name}, in \"$src\"")
        if (lit.isNotEmpty()) tokens.add(Token.Literal(lit.toString()))
        lit.clear()
        tokens.add(Token.Hole(blank))
        i = close + 1
    }
    if (lit.isNotEmpty()) tokens.add(Token.Literal(lit.toString()))
    return tokens
}

/** One side's tokens as a pattern source: literals escaped, each blank a capturing group of its fixed pattern. */
private fun sourceOf(tokens: List<Token>): Source {
    val src = StringBuilder()
    val groups = mutableListOf<Blank>()
    for (t in tokens) {
        when (t) {
            is Token.Literal -> src.append(escapeLiteral(t.text))
            is Token.Hole -> {
                src.append('(').append(BLANK_PATTERN.getValue(t.blank)).append(')')
                groups.add(t.blank)
            }
        }
    }
    return Source(src.toString(), groups)
}

/** `YYYY-MM-DDTHH:MM:SSZ` for a whole second, built by hand from the UTC parts (never `Instant.toString()`). */
private fun isoSecond(ms: Long): String {
    val d = LocalDateTime.ofEpochSecond(Math.floorDiv(ms, 1000L), 0, ZoneOffset.UTC)
    fun pad(n: Int, width: Int): String = n.toString().padStart(width, '0')
    return "${pad(d.year, 4)}-${pad(d.monthValue, 2)}-${pad(d.dayOfMonth, 2)}" +
        "T${pad(d.hour, 2)}:${pad(d.minute, 2)}:${pad(d.second, 2)}Z"
}

/** Epoch milliseconds of a KL date's midnight, as if it were UTC (the caller takes [KL_OFFSET_MS] off). */
private fun klWallMidnight(date: LocalDate): Long = date.toEpochDay() * DAY_MS

/** When the event happened (the contract's rules for `occurredAt`), from the read's date and time and `when`. */
private fun occurredAt(date: LocalDate?, time: Int?, whenMs: Long): String {
    val klDayStart = Math.floorDiv(whenMs + KL_OFFSET_MS, DAY_MS) * DAY_MS
    val ms: Long = when {
        date != null && time != null -> klWallMidnight(date) + time.toLong() * MINUTE_MS - KL_OFFSET_MS
        date != null -> {
            val midnight = klWallMidnight(date)
            if (midnight == klDayStart) whenMs else midnight + 12 * HOUR_MS - KL_OFFSET_MS
        }
        time != null -> {
            val sameDay = klDayStart + time.toLong() * MINUTE_MS - KL_OFFSET_MS
            if (sameDay > whenMs + 10 * MINUTE_MS) sameDay - DAY_MS else sameDay
        }
        else -> whenMs
    }
    return isoSecond(ms)
}

/** The account a read's transaction goes to: the template's, then the account named on it, then the app's one. */
private fun accountFor(
    template: Template,
    result: Result,
    event: EngineEvent,
    accounts: List<Account>,
    accountNames: List<AccountName>,
): String? {
    template.accountId?.let { return it }
    val label = result.account
    if (label != null) {
        accountNames.firstOrNull { it.packageName == event.packageName && it.label == label }?.let { return it.accountId }
    }
    val own = accounts.filter { !it.archived && it.notifierPackage == event.packageName }
    return if (own.size == 1) own[0].id else null
}

/**
 * The template engine's functions. Each one follows the contract in docs/plans/B09-template-engine.md, and the
 * TypeScript engine of the same names. Money is integer sen, a `Long`.
 */
object Engine {
    /** Text as the engine reads it: NFC; the curly quotes become `'`; each run of whitespace-like characters becomes one space, none at either end. Case is kept. Null or empty reads as `""`. */
    fun normalise(s: String?): String {
        if (s.isNullOrEmpty()) return ""
        val nfc = Normalizer.normalize(s, Normalizer.Form.NFC)
        val out = StringBuilder()
        var pendingSpace = false
        var i = 0
        while (i < nfc.length) {
            val code = nfc.codePointAt(i)
            i += Character.charCount(code)
            if (isSpaceLike(code)) {
                // A run of spaces before any text is dropped; one after text waits for the next character.
                pendingSpace = out.isNotEmpty()
                continue
            }
            if (pendingSpace) out.append(' ')
            pendingSpace = false
            if (code in QUOTE_CODES) out.append('\'') else out.appendCodePoint(code)
        }
        return out.toString()
    }

    /** The body the text template is matched against: `bigText` when it's non-empty after normalising, else `text`. */
    fun body(event: EngineEvent): String {
        val big = normalise(event.bigText)
        return if (big.isNotEmpty()) big else normalise(event.text)
    }

    /** The skeleton: normalised title, a newline, normalised text; blanks left as their tokens. */
    fun skeleton(title: String, text: String): String = "${normalise(title)}\n${normalise(text)}"

    /**
     * Compiles a template into its two patterns. Throws [IllegalArgumentException], naming the reason, for
     * an unknown blank, a brace outside a blank, or a money kind with no `{amount}`.
     */
    fun compile(template: Template): Compiled {
        val titleTokens = tokenise(normalise(template.title))
        val textTokens = tokenise(normalise(template.text))
        val hasAmount = (titleTokens + textTokens).any { it is Token.Hole && it.blank == Blank.AMOUNT }
        if (template.kind in MONEY_KINDS && !hasAmount) {
            throw IllegalArgumentException("a ${template.kind.wire} template with no {amount}")
        }
        val title = sourceOf(titleTokens)
        val text = sourceOf(textTokens)
        return Compiled(
            template = template,
            title = Pattern.compile(title.src),
            text = Pattern.compile(text.src),
            groups = title.groups + text.groups,
        )
    }

    /** `{date}` as day, month and year, or null when it holds a bullet or isn't a real date. */
    private fun parseDate(text: String?): LocalDate? {
        if (text == null || text.indexOf(BULLET) >= 0) return null
        val m = DATE_TEXT.matchEntire(text) ?: return null
        val (day, month, year) = m.destructured
        // LocalDate refuses an impossible day or month, so a date that doesn't exist is not read.
        return try {
            LocalDate.of(digitsOf(year), digitsOf(month), digitsOf(day))
        } catch (e: DateTimeException) {
            null
        }
    }

    /** `{time}` as minutes after KL midnight, or null when it holds a bullet or isn't a 12-hour clock time. 12 AM is 0; 12 PM is 12. */
    private fun parseTime(text: String?): Int? {
        if (text == null || text.indexOf(BULLET) >= 0) return null
        val m = TIME_TEXT.matchEntire(text) ?: return null
        val (hourText, minuteText, meridiem) = m.destructured
        val hour = digitsOf(hourText)
        val minute = digitsOf(minuteText)
        if (hour < 1 || hour > 12 || minute > 59) return null
        val pm = meridiem.uppercase() == "PM"
        return ((hour % 12) + (if (pm) 12 else 0)) * 60 + minute
    }

    /**
     * The amount text as sen, or null when the amount grammar refuses it: the same grammar as `parseSen`
     * (no leading zero, commas in threes, at most two decimals). Built digit by digit as a `Long`; anything
     * over [MAX_SEN] is refused.
     */
    fun amountToSen(text: String): Long? {
        val t = jsTrim(text)
        if (t.isEmpty()) return null
        val point = t.indexOf('.')
        val whole = if (point == -1) t else t.substring(0, point)
        val frac = if (point == -1) "" else t.substring(point + 1)

        if (point != -1) {
            if (frac.contains('.')) return null
            if (frac.isEmpty()) return null
            if (!isAsciiDigits(frac)) return null
            if (frac.length > 2) return null
        }

        if (whole.isEmpty()) return null
        val groups = whole.split(',')
        if (groups.size > 1) {
            val head = groups[0]
            if (head.length < 1 || head.length > 3) return null
            if (groups.drop(1).any { it.length != 3 }) return null
        }
        val digits = groups.joinToString("")
        if (!isAsciiDigits(digits)) return null
        if (digits.length > 1 && digits.startsWith('0')) return null
        if (digits.length > 11) return null

        var ringgit = 0L
        for (ch in digits) ringgit = ringgit * 10 + (ch - '0')
        var cents = 0L
        for (ch in frac.padEnd(2, '0')) cents = cents * 10 + (ch - '0')
        val sen = ringgit * 100 + cents
        return if (sen > MAX_SEN) null else sen
    }

    /**
     * What one template read from one event, or null when either pattern doesn't match whole or an amount or
     * balance is refused. The first occurrence of a blank is the value kept; every amount and balance is checked.
     */
    fun read(compiled: Compiled, event: EngineEvent): Result? {
        val titleMatch = compiled.title.matcher(normalise(event.title))
        if (!titleMatch.matches()) return null
        val textMatch = compiled.text.matcher(body(event))
        if (!textMatch.matches()) return null
        val titleGroups = titleMatch.groupCount()

        val first = HashMap<Blank, String>()
        for ((i, blank) in compiled.groups.withIndex()) {
            val value = if (i < titleGroups) titleMatch.group(i + 1) else textMatch.group(i - titleGroups + 1)
            // A refused amount or balance means the template doesn't read the event, wherever it sits.
            if ((blank == Blank.AMOUNT || blank == Blank.BALANCE) && amountToSen(value) == null) return null
            if (!first.containsKey(blank)) first[blank] = value
        }

        fun sen(b: Blank): Long? = first[b]?.let { amountToSen(it) }
        fun text(b: Blank): String? = first[b]
        val ref = first[Blank.REFERENCE]

        return Result(
            kind = compiled.template.kind,
            amount = sen(Blank.AMOUNT),
            balance = sen(Blank.BALANCE),
            name = text(Blank.NAME),
            merchant = text(Blank.MERCHANT),
            service = text(Blank.SERVICE),
            account = text(Blank.ACCOUNT),
            reference = if (ref == null || ref.indexOf(BULLET) >= 0) null else ref,
            occurredAt = occurredAt(
                parseDate(first[Blank.DATE]),
                parseTime(first[Blank.TIME]),
                Math.floorDiv(event.whenMs, 1000L) * 1000L,
            ),
        )
    }

    /**
     * The template that reads the event, and its read: only templates for the event's app, never rejected ones;
     * active before provisional; then ascending id. The first that reads wins.
     */
    fun pick(compiled: List<Compiled>, event: EngineEvent): Picked? {
        val candidates = compiled
            .filter { it.template.packageName == event.packageName && it.template.status != TemplateStatus.REJECTED }
            .sortedWith(
                compareBy<Compiled> { if (it.template.status == TemplateStatus.ACTIVE) 0 else 1 }
                    .thenBy { it.template.id },
            )
        for (c in candidates) {
            val result = read(c, event)
            if (result != null) return Picked(c.template, result)
        }
        return null
    }

    /** Whether a title or body shows a money amount, the way a bank writes it: `RM` or `MYR`, then a digit. */
    fun hasAmount(title: String?, body: String): Boolean =
        AMOUNT_SHAPE.matcher(normalise(title)).find() || AMOUNT_SHAPE.matcher(normalise(body)).find()

    /**
     * What a read makes: the event's status, and the one transaction a money read books (none for the rest).
     * [txnId] takes the event's id and an index, since ids hash and the engine doesn't. Throws
     * [IllegalStateException] for a money read with no amount, or an internal template with no direction;
     * neither can come from [read].
     */
    fun book(
        template: Template,
        result: Result,
        event: EngineEvent,
        accounts: List<Account>,
        accountNames: List<AccountName>,
        txnId: (String, Int) -> String,
    ): Booking {
        if (template.kind == TemplateKind.IGNORE) {
            return Booking(EventStatus.IGNORED, template.id, null)
        }
        if (template.kind == TemplateKind.HOLD || template.kind == TemplateKind.CONTEXT) {
            return Booking(EventStatus.PARSED, template.id, null)
        }

        val amount = result.amount ?: error("a ${template.kind.wire} read with no amount")
        val direction: Direction
        val kind: TxnKind
        when (template.kind) {
            TemplateKind.OUT -> {
                direction = Direction.OUT
                kind = TxnKind.SPEND
            }
            TemplateKind.IN -> {
                direction = Direction.IN
                kind = TxnKind.INCOME
            }
            else -> {
                direction = template.direction ?: error("an internal template with no direction")
                kind = TxnKind.TRANSFER
            }
        }

        return Booking(
            eventStatus = EventStatus.PARSED,
            templateId = template.id,
            txn = Txn(
                id = txnId(event.id, 0),
                accountId = accountFor(template, result, event, accounts, accountNames),
                kind = kind,
                direction = direction,
                amount = amount,
                occurredAt = result.occurredAt,
                merchantRaw = result.merchant ?: result.name ?: result.service,
                status = TxnStatus.NEEDS_ATTENTION,
            ),
        )
    }
}
