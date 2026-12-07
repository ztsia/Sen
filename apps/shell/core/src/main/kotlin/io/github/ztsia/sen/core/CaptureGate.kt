package io.github.ztsia.sen.core

/** A notification as the listener sees it, before anything is decided or stored. */
data class Posted(
    val packageName: String,
    val key: String,
    val channel: String?,
    val postTime: Long,
    /** The time the app stamped on it (`Notification.when`); 0 when it set none. */
    val whenMillis: Long,
    val title: String?,
    val text: String?,
    val bigText: String?,
    val isGroupSummary: Boolean = false,
    val isOngoing: Boolean = false,
)

/**
 * A notification that passed every check: what the outbox stores (spec §6.2). Its text is as the app
 * wrote it, except that long numbers outside amounts are masked (D116, D119, OtpMask); `maybeOtp` marks
 * one that also carries an OTP word.
 */
data class RawEvent(
    val dedupeKey: String,
    val packageName: String,
    val channel: String?,
    val key: String,
    val postTime: Long,
    val whenMillis: Long,
    val title: String?,
    val text: String?,
    val bigText: String?,
    val maybeOtp: Boolean = false,
)

enum class DropReason { NOT_CHOSEN, GROUP_SUMMARY, ONGOING, CHANNEL, EMPTY, OTP }

sealed interface Decision {
    data class Keep(val event: RawEvent) : Decision
    data class Drop(val reason: DropReason) : Decision
}

/**
 * The listener's checks, in order (spec §6.2, D86). The chosen-apps check comes first: a notification
 * from any other app is dropped before its text is even read, and the caller keeps no record of it.
 * Then group summaries, ongoing notifications (a ride in progress or a download: status, never a
 * payment), the channels a channel rule drops (B10 fills the list), notifications with no text, and
 * OTPs and TACs. What's kept has its long numbers masked before it's stored, and its dedupe key is taken
 * from the masked text, so a code never reaches storage, even as a hash. If the filter can't read a
 * notification at all, it's kept masked and marked *maybe OTP*: the mask reads any text.
 */
class CaptureGate(
    otp: OtpFilter = OtpFilter.default(),
    private val mask: OtpMask = OtpMask.default(),
    /** The OTP check; replaceable only so tests can make it fail. */
    private val isOtp: (String?, String?, String?) -> Boolean = { t, x, b -> otp.isOtp(t, x, b) },
) {
    fun decide(p: Posted, chosen: Set<String>, droppedChannels: Set<ChannelRef> = emptySet()): Decision {
        preflight(p, chosen, droppedChannels)?.let { return Decision.Drop(it) }
        val unread =
            try {
                if (isOtp(p.title?.take(FILTER_READS), p.text?.take(FILTER_READS), p.bigText?.take(FILTER_READS))) return Decision.Drop(DropReason.OTP)
                false
            } catch (e: StackOverflowError) {
                // text too long or odd for the filter's patterns: in doubt, keep it masked and marked
                true
            } catch (e: RuntimeException) {
                // the same on Android, whose ICU-backed patterns fail with an exception instead
                true
            }
        return Decision.Keep(keep(p, unread))
    }

    /**
     * Every check but the OTP filter, in the order [decide] makes them: the chosen-apps check first, then
     * group summaries, ongoing notifications, dropped channels and empty ones. The reason it's dropped for,
     * or null. A wording the phone knows (B09) is read between these and the OTP filter.
     */
    fun preflight(p: Posted, chosen: Set<String>, droppedChannels: Set<ChannelRef> = emptySet()): DropReason? {
        if (p.packageName !in chosen) return DropReason.NOT_CHOSEN
        if (p.isGroupSummary) return DropReason.GROUP_SUMMARY
        if (p.isOngoing) return DropReason.ONGOING
        if (p.channel != null && ChannelRef(p.packageName, p.channel) in droppedChannels) return DropReason.CHANNEL
        if (p.title.isNullOrBlank() && p.text.isNullOrBlank() && p.bigText.isNullOrBlank()) return DropReason.EMPTY
        return null
    }

    /**
     * The event as the outbox keeps it for a notification that passed: its long numbers masked, its dedupe
     * key taken from the masked text. The dedupe key is always the masked one, whether or not the unmasked
     * text is what gets stored (B09).
     */
    fun keep(p: Posted, unread: Boolean = false): RawEvent {
        val whenMillis = if (p.whenMillis > 0) p.whenMillis else p.postTime
        val masked = mask.apply(p.title, p.text, p.bigText)
        val (title, text, bigText) = masked.parts
        return RawEvent(
            dedupeKey = DedupeKey.of(p.packageName, p.key, whenMillis, title, text, bigText),
            packageName = p.packageName,
            channel = p.channel,
            key = p.key,
            postTime = p.postTime,
            whenMillis = whenMillis,
            title = title,
            text = text,
            bigText = bigText,
            maybeOtp = masked.maybeOtp || unread,
        )
    }
}

/**
 * How much of each part the OTP filter reads: Android cuts a notification's text at 1,024 characters
 * anyway, and the filter's patterns slow down past a few thousand (QA B02 run 6's twin). What's beyond is
 * masked all the same.
 */
private const val FILTER_READS = 2_000

/** One app's notification channel, as a channel rule names it. */
data class ChannelRef(val packageName: String, val channel: String)
