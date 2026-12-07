package io.github.ztsia.sen.core.templates

import java.util.regex.Pattern

// The template engine's contract (B09), as the TypeScript engine in packages/core/src/templates/types.ts
// states it. The rules each function follows are in docs/plans/B09-template-engine.md ("The engine's
// contract"). Money is integer sen, a `Long`, never a float.

/** The largest amount the engine reads, in sen: 9,999,999,999,999 (RM 99,999,999,999.99). */
const val MAX_SEN = 9_999_999_999_999L

/** The blanks a template may use. Each has one fixed pattern, in [Engine]. */
enum class Blank(val token: String) {
    AMOUNT("amount"),
    BALANCE("balance"),
    NAME("name"),
    MERCHANT("merchant"),
    SERVICE("service"),
    ACCOUNT("account"),
    REFERENCE("reference"),
    DATE("date"),
    TIME("time"),
    ANY("any");

    companion object {
        /** The blank a token names inside braces, or null for a name that isn't one. */
        fun ofToken(token: String): Blank? = entries.firstOrNull { it.token == token }
    }
}

/** What a template is for. Only `OUT`, `IN` and `INTERNAL` move money, so they must have an `{amount}`. */
enum class TemplateKind(val wire: String) {
    OUT("out"),
    IN("in"),
    INTERNAL("internal"),
    HOLD("hold"),
    CONTEXT("context"),
    IGNORE("ignore");
}

/** The kinds that move money, and so must have an `{amount}`. */
val MONEY_KINDS: Set<TemplateKind> = setOf(TemplateKind.OUT, TemplateKind.IN, TemplateKind.INTERNAL)

/** Why an `ignore` template ignores a notification. */
enum class IgnoreReason(val wire: String) {
    ALERT("alert"),
    PROMO("promo"),
    STATUS("status"),
    OTP("otp"),
}

/** The side an `internal` template's notifying account is on. */
enum class Direction(val wire: String) {
    OUT("out"),
    IN("in"),
}

/** Whether a template is in use: `ACTIVE` before `PROVISIONAL`; `REJECTED` is never tried. */
enum class TemplateStatus(val wire: String) {
    PROVISIONAL("provisional"),
    ACTIVE("active"),
    REJECTED("rejected"),
}

/** The kind of transaction a read books. */
enum class TxnKind(val wire: String) {
    SPEND("spend"),
    INCOME("income"),
    TRANSFER("transfer"),
}

/** The status a notification event ends with after a read. */
enum class EventStatus(val wire: String) {
    PARSED("parsed"),
    IGNORED("ignored"),
}

/** A booked transaction's status: every read's transaction needs attention until a category is set (B12). */
enum class TxnStatus(val wire: String) {
    NEEDS_ATTENTION("needs_attention"),
}

/** A template as the engine needs it: a `parse_templates` row, or one from the golden file. */
data class Template(
    val id: String,
    val packageName: String,
    val kind: TemplateKind,
    /** Only for `ignore`. */
    val ignoreReason: IgnoreReason?,
    /** Only for `internal`: the notifying account's side. */
    val direction: Direction?,
    val accountId: String?,
    val status: TemplateStatus,
    /** The bank's wording with blanks, such as `RM{amount} paid at {merchant} using your {account}.` */
    val title: String,
    val text: String,
)

/** A notification as the engine reads it: a `bank_events` row, or the listener's event before it's stored. */
data class EngineEvent(
    /** The event's id (`Ids.event(user, dedupeKey)`); the transaction's id derives from it. */
    val id: String,
    val packageName: String,
    val title: String?,
    val text: String?,
    val bigText: String?,
    /** The app's own `when` (`notified_at`), epoch milliseconds. */
    val whenMs: Long,
)

/** A template compiled into its two patterns. Opaque outside the engine. */
data class Compiled(
    val template: Template,
    val title: Pattern,
    val text: Pattern,
    /** The blank each capturing group reads, in order: the title's groups first. */
    val groups: List<Blank>,
)

/** What one template read from one event. Amounts are integer sen. */
data class Result(
    val kind: TemplateKind,
    val amount: Long?,
    val balance: Long?,
    val name: String?,
    val merchant: String?,
    val service: String?,
    val account: String?,
    val reference: String?,
    /** `YYYY-MM-DDTHH:MM:SSZ`, truncated to the second. */
    val occurredAt: String,
)

/** An account as the booking needs it. */
data class Account(
    val id: String,
    val notifierPackage: String?,
    val archived: Boolean,
)

/** A name the owner gave an account label, per app. */
data class AccountName(
    val packageName: String,
    val label: String,
    val accountId: String,
)

/** The transaction a money read books. */
data class Txn(
    val id: String,
    val accountId: String?,
    val kind: TxnKind,
    val direction: Direction,
    val amount: Long,
    val occurredAt: String,
    val merchantRaw: String?,
    val status: TxnStatus,
)

/** What a read makes: the event's new status, and the transaction it books, if any. */
data class Booking(
    val eventStatus: EventStatus,
    val templateId: String,
    val txn: Txn?,
)

/** The template that read an event, and its read. */
data class Picked(
    val template: Template,
    val result: Result,
)
