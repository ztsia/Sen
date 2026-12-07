package io.github.ztsia.sen.capture

import android.app.Notification
import android.content.Context
import android.os.Build
import android.service.notification.StatusBarNotification
import io.github.ztsia.sen.core.CaptureGate
import io.github.ztsia.sen.core.Decision
import io.github.ztsia.sen.core.DropReason
import io.github.ztsia.sen.core.Ids
import io.github.ztsia.sen.core.Posted
import io.github.ztsia.sen.core.templates.Account
import io.github.ztsia.sen.core.templates.AccountName
import io.github.ztsia.sen.core.templates.Engine
import io.github.ztsia.sen.core.templates.EngineEvent
import io.github.ztsia.sen.core.templates.KnownWording
import io.github.ztsia.sen.sync.Meta
import io.github.ztsia.sen.sync.Session
import io.github.ztsia.sen.sync.SyncWorker
import org.json.JSONObject
import java.util.concurrent.Executors

/**
 * From a posted notification to the outbox (spec §6.2). Nothing about a notification from an app that
 * wasn't chosen is read, stored or logged: the package check comes before its extras are touched.
 * Notification text is never logged, in any build.
 */
object Capture {
    private val gate by lazy { CaptureGate() }
    private val worker = Executors.newSingleThreadExecutor { r -> Thread(r, "sen-capture") }

    fun post(context: Context, sbn: StatusBarNotification) {
        val app = context.applicationContext
        // The chosen-apps check, first, on the listener's thread: an unchosen app's notification is
        // never copied anywhere.
        if (sbn.packageName !in Chosen.get(app)) return
        val posted = read(sbn)
        worker.execute { store(app, posted) }
    }

    /** What reading the raw text with the known wordings came to (B09). */
    private sealed interface Known {
        /** Handled: stored (true) or dropped or already there (false). */
        data class Done(val stored: Boolean) : Known

        /** Not a known wording: today's path, the event marked [status] (`skipped`, `unparsed`, or none). */
        data class Pass(val status: String?) : Known
    }

    /**
     * The known wordings first (B09, D119), after the chosen-apps check and the checks that need no text:
     * the raw text is read with the offline copy's templates before the OTP filter and the mask. Only for
     * the person whose outbox this is (the signed-in user id, matching the outbox's owner); with none, or
     * any failure, the notification takes today's path. No network is touched, and no text is logged.
     */
    private fun readKnown(context: Context, outbox: Outbox, posted: Posted): Known {
        val userId = Session.userId(context)?.takeIf { outbox.meta(Meta.OWNER) == it } ?: return Known.Pass(null)
        return try {
            if (gate.preflight(posted, Chosen.get(context), outbox.droppedChannels()) != null) return Known.Pass(null)
            // the dedupe key is always taken from the masked text; the id derives from it
            val masked = gate.keep(posted)
            val event = EngineEvent(Ids.event(userId, masked.dedupeKey), posted.packageName, posted.title, posted.text, posted.bigText, masked.whenMillis)
            val accounts = outbox.accounts(includeArchived = true).map { Account(it.id, it.packageName, it.archivedAt != null) }
            val names = outbox.accountNames().map { AccountName(it.packageName, it.label, it.accountId) }
            when (val d = KnownWording.decide(outbox.compiledTemplates(), event, accounts, names) { id, i -> Ids.txn(id, i) }) {
                KnownWording.Decision.DropOtp -> {
                    Heartbeat.dropped(context, posted)
                    Known.Done(false)
                }
                is KnownWording.Decision.Book -> {
                    val r = d.result
                    val read =
                        Outbox.Read(
                            status = d.booking.eventStatus.wire,
                            templateId = d.template.id,
                            parsed =
                                JSONObject()
                                    .put("kind", r.kind.wire)
                                    .put("amount", r.amount ?: JSONObject.NULL)
                                    .put("balance", r.balance ?: JSONObject.NULL)
                                    .put("name", r.name ?: JSONObject.NULL)
                                    .put("merchant", r.merchant ?: JSONObject.NULL)
                                    .put("service", r.service ?: JSONObject.NULL)
                                    .put("account", r.account ?: JSONObject.NULL)
                                    .put("reference", r.reference ?: JSONObject.NULL)
                                    .put("occurredAt", r.occurredAt)
                                    .toString(),
                        )
                    val txn =
                        d.booking.txn?.let {
                            Outbox.LocalTxn(it.id, event.id, it.accountId, it.kind.wire, it.direction.wire, it.amount, it.occurredAt, it.merchantRaw, it.status.wire)
                        }
                    val stored = outbox.insertRead(masked, posted.title, posted.text, posted.bigText, read, txn)
                    if (stored) {
                        Heartbeat.event(context)
                        SyncWorker.enqueue(context)
                    }
                    Known.Done(stored)
                }
                KnownWording.Decision.Unknown ->
                    Known.Pass(if (Engine.hasAmount(posted.title, Engine.body(event))) "unparsed" else "skipped")
            }
        } catch (e: Throwable) {
            // never crash the listener over one notification: today's path takes it
            Known.Pass(null)
        }
    }

    /** Synchronous, for the listener's tests and the reconnect replay. */
    fun store(context: Context, posted: Posted): Boolean {
        val outbox = Outbox.get(context)
        val status =
            when (val k = readKnown(context, outbox, posted)) {
                is Known.Done -> return k.stored
                is Known.Pass -> k.status
            }
        val decision =
            try {
                gate.decide(posted, Chosen.get(context), outbox.droppedChannels())
            } catch (e: Throwable) {
                // never crash the listener over one notification: drop it, log its time and app only
                if (posted.packageName in Chosen.get(context)) Heartbeat.dropped(context, posted, "unread")
                return false
            }
        return when (val d = decision) {
            is Decision.Drop -> {
                // a one-time code from a chosen app: logged by time and app, never its text (Outbox.beat)
                if (d.reason == DropReason.OTP) Heartbeat.dropped(context, posted)
                false
            }
            is Decision.Keep -> {
                // only a new event moves "last captured": a replay or a duplicate isn't news (B07's
                // watchdog reads this time)
                try {
                    outbox.insert(d.event, parseStatus = status).also { new ->
                        if (new) {
                            Heartbeat.event(context)
                            SyncWorker.enqueue(context)
                        }
                    }
                } catch (e: Exception) {
                    // a storage failure (a full disk, say) mustn't kill the capture thread: log it, keep going
                    Heartbeat.dropped(context, posted, "unread")
                    false
                }
            }
        }
    }

    fun read(sbn: StatusBarNotification): Posted {
        val n = sbn.notification
        val x = n.extras
        val lines = x.getCharSequenceArray(Notification.EXTRA_TEXT_LINES)
        val bigText =
            x.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString()
                ?: lines?.takeIf { it.isNotEmpty() }?.joinToString("\n")
        return Posted(
            packageName = sbn.packageName,
            key = sbn.key,
            channel = if (Build.VERSION.SDK_INT >= 26) n.channelId else null,
            postTime = sbn.postTime,
            whenMillis = n.`when`,
            title = (x.getCharSequence(Notification.EXTRA_TITLE_BIG) ?: x.getCharSequence(Notification.EXTRA_TITLE))?.toString(),
            text = x.getCharSequence(Notification.EXTRA_TEXT)?.toString(),
            bigText = bigText,
            isGroupSummary = (n.flags and Notification.FLAG_GROUP_SUMMARY) != 0,
            isOngoing = sbn.isOngoing,
        )
    }

    /** Runs a task on the capture thread, in order after any pending stores. */
    fun after(task: () -> Unit) = worker.execute(task)
}
