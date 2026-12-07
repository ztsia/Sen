package io.github.ztsia.sen.core.templates

/**
 * What the phone does with a notification once the chosen-app gate has passed it (B09, D119): read the RAW
 * text with the synced templates before the OTP filter and the mask, so a payment the OTP filter would
 * have dropped, or the mask would have hidden an amount in, is still read. The decision is pure, so the
 * listener and the JVM tests make it the same way.
 *
 * The rules are docs/plans/B09-template-engine.md, "Where the text came from".
 */
object KnownWording {
    sealed interface Decision {
        /** An `ignore`/`otp` template read it: drop it like an OTP (logged by time and app, never stored). */
        data object DropOtp : Decision

        /** Some other template read it: store it unmasked, with this read and its booking. */
        data class Book(val template: Template, val result: Result, val booking: Booking) : Decision

        /** No template reads it: today's path (the OTP filter, then masked). */
        data object Unknown : Decision
    }

    /**
     * [raw] is the notification as the app wrote it, with its id already derived (`Ids.event(user, key)`
     * of the key taken from the masked text). [txnId] derives a transaction's id from the event's id and
     * an index, as the engine's `book` takes it. For `ignore`, `hold` and `context` the booking has no transaction.
     */
    fun decide(
        compiled: List<Compiled>,
        raw: EngineEvent,
        accounts: List<Account>,
        accountNames: List<AccountName>,
        txnId: (String, Int) -> String,
    ): Decision {
        val picked = Engine.pick(compiled, raw) ?: return Decision.Unknown
        val template = picked.template
        if (template.kind == TemplateKind.IGNORE && template.ignoreReason == IgnoreReason.OTP) return Decision.DropOtp
        val booking = Engine.book(template, picked.result, raw, accounts, accountNames, txnId)
        return Decision.Book(template, picked.result, booking)
    }
}
