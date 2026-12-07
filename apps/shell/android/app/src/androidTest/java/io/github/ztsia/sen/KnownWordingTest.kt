package io.github.ztsia.sen

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.work.Configuration
import androidx.work.WorkInfo
import androidx.work.WorkManager
import androidx.work.testing.SynchronousExecutor
import androidx.work.testing.WorkManagerTestInitHelper
import io.github.ztsia.sen.capture.CaptureListener
import io.github.ztsia.sen.capture.Chosen
import io.github.ztsia.sen.capture.Outbox
import io.github.ztsia.sen.core.DedupeKey
import io.github.ztsia.sen.core.Ids
import io.github.ztsia.sen.core.RawEvent
import io.github.ztsia.sen.core.templates.Engine
import io.github.ztsia.sen.sync.Session
import io.github.ztsia.sen.sync.SyncClient
import io.github.ztsia.sen.sync.SyncRun
import io.github.ztsia.sen.sync.SyncWorker
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

/**
 * B09 done-when 3, on GitHub Actions' emulator: a template is synced down into the offline copy, a notification
 * its wording matches is booked on the phone by the real listener, with no sync run (the path makes no network
 * call by construction, and the fake server saw none), and it syncs with its masked text beside it and the same
 * event id the server's re-read gives. The template is the golden file's `tng-duitnow-out` wording, for the app
 * the tests post as (the device's shell); every notification here is made up.
 */
@RunWith(AndroidJUnit4::class)
class KnownWordingTest {
    private val ctx = Device.context
    private val shell = "com.android.shell"
    private val self = ctx.packageName
    private val component = "$self/io.github.ztsia.sen.capture.CaptureListener"
    private val user = "c989b214-13b4-48bc-adae-079a3e1eb4c8"
    // the golden file's TNG account, and its template's wording
    private val account = "dd496bbd-3abf-4369-96e7-0ca104771a0e"
    private val title = "DuitNow Transfer is successful!"
    private val wording = "You have successfully transferred RM {amount} to {name}."
    private val templateId = Ids.template(user, shell, Ids.skeletonHash(Engine.skeleton(title, wording)))
    // letters only: every long number in a stored notification is masked (D119), the tests' own tags too
    private val run = (System.nanoTime().toString(36)).map { if (it.isDigit()) 'g' + (it - '0') else it }.joinToString("")
    private lateinit var server: FakeServer
    private var chosenBefore: Set<String> = emptySet()

    @Before
    fun setUp() {
        chosenBefore = Chosen.get(ctx)
        Outbox.reset(ctx)
        Chosen.set(ctx, setOf(shell))
        server = FakeServer(user).also { it.start() }
        server.serverAccounts =
            listOf(JSONObject().put("id", account).put("name", "Touch 'n Go").put("kind", "tracked").put("package", shell).put("archivedAt", JSONObject.NULL))
        server.serverTemplates =
            listOf(
                JSONObject()
                    .put("id", templateId).put("package", shell).put("kind", "out").put("ignoreReason", JSONObject.NULL)
                    .put("direction", JSONObject.NULL).put("accountId", account).put("status", "active")
                    .put("title", title).put("text", wording).put("version", 1)
                    // a field a later server adds: tolerated
                    .put("futureField", "x"),
            )
        SyncClient.baseOverride = server.base
        Session.clear(ctx)
        Session.set(ctx, "better-auth.session_token", "token-value.signature")
        WorkManagerTestInitHelper.initializeTestWorkManager(ctx, Configuration.Builder().setExecutor(SynchronousExecutor()).build())
        Device.sh("pm grant $self android.permission.POST_NOTIFICATIONS")
        Device.sh("cmd notification allow_listener $component")
        Device.waitFor("the listener to connect") { CaptureListener.connected }
    }

    @After
    fun tearDown() {
        SyncClient.baseOverride = null
        server.stop()
        Session.clear(ctx)
        Outbox.reset(ctx)
        Chosen.set(ctx, chosenBefore)
    }

    /** The first sync: signs the person in as the outbox's owner and pulls the template down into the offline copy. */
    private fun pullTemplates() {
        assertEquals(SyncRun.Outcome.DONE, SyncRun(ctx).run())
        // the pull's recompute keeps only installed apps the classifier accepts; the tests post as the shell
        Chosen.set(ctx, setOf(shell))
        server.syncBodies.clear()
        server.syncs.clear()
    }

    private fun post(tag: String, title: String, text: String) {
        Device.sh("cmd notification post -t '$title' '$tag-$run' '$text'")
    }

    private fun stored(contains: String) = Outbox.get(ctx).events(500).firstOrNull { it.text.orEmpty().contains(contains) }

    @Test
    fun a_known_wording_is_booked_on_the_phone_and_syncs_with_the_same_id() {
        pullTemplates()
        val offline = Outbox.get(ctx).templates().single()
        assertEquals(templateId, offline.id)
        assertEquals("active", offline.status)
        assertEquals(1L, offline.version)

        // 8800123456 is a long number inside a name: masked in storage unless a template reads the raw text
        val name = "LIM KAH HOE $run ID 8800123456"
        post("known", title, "You have successfully transferred RM 18.00 to $name.")
        Device.waitFor("the booked event") { stored(run) != null }

        val e = stored(run)!!
        // stored unmasked, with the masked text beside it and the read's outcome
        assertEquals("You have successfully transferred RM 18.00 to $name.", e.text)
        assertEquals("You have successfully transferred RM 18.00 to LIM KAH HOE $run ID ••••••••••.", e.maskedText)
        assertEquals(title, e.maskedTitle)
        assertNull(e.maskedBigText)
        assertEquals("parsed", e.parseStatus)
        assertEquals(templateId, e.parsedBy)
        assertEquals(1800L, JSONObject(e.parsed!!).getLong("amount"))
        assertFalse(e.maybeOtp)

        // the event id the server derives, from the dedupe key of the masked text
        // the listener replays older notifications still showing: pick this run's by its text
        val pending = Outbox.get(ctx).pendingEvents(100).single { it.text.orEmpty().contains(run) }
        assertEquals(DedupeKey.of(shell, pending.notificationKey, pending.whenMillis, e.maskedTitle, e.maskedText, e.maskedBigText), pending.dedupeKey)
        val eventId = Ids.event(user, pending.dedupeKey)

        // booked on the phone: integer sen, the account the template names, the id the server's re-read gives
        val txn = Outbox.get(ctx).transactions().single()
        assertEquals(Ids.txn(eventId, 0), txn.id)
        assertEquals(eventId, txn.eventId)
        assertEquals(1800L, txn.amount)
        assertEquals(account, txn.accountId)
        assertEquals("spend", txn.kind)
        assertEquals("out", txn.direction)
        assertEquals("needs_attention", txn.status)
        assertEquals(name, txn.merchantRaw)

        // no network was needed: the work waits for one, and the server heard of nothing
        val info = WorkManager.getInstance(ctx).getWorkInfosForUniqueWork(SyncWorker.UNIQUE).get().single()
        assertEquals(WorkInfo.State.ENQUEUED, info.state)
        assertEquals(0, server.syncs.size)

        // the sync sends the event unmasked with its masked text, the same id, and no transaction
        assertEquals(SyncRun.Outcome.DONE, SyncRun(ctx).run())
        val sentEvents = server.syncBodies.flatMap { b -> (0 until b.getJSONArray("events").length()).map { b.getJSONArray("events").getJSONObject(it) } }
        val sent = sentEvents.single { it.getString("id") == eventId }
        assertEquals(e.text, sent.getString("text"))
        val masked = sent.getJSONObject("masked")
        assertEquals(e.maskedText, masked.getString("text"))
        assertEquals(title, masked.getString("title"))
        assertTrue(masked.isNull("bigText"))
        assertFalse(sent.has("txn"))
        assertTrue(server.syncBodies.all { b -> !b.has("txn") && b.getJSONArray("edits").length() == 0 && b.getJSONArray("commands").length() == 0 })
        // the fake server checked the mask and the key: it holds the event, none refused
        assertTrue(server.held.contains(eventId))
        assertEquals(0, Outbox.get(ctx).pendingCount())
        assertNull(stored(run)!!.refused)
    }

    @Test
    fun a_wording_no_template_reads_is_stored_masked_and_marked() {
        pullTemplates()
        post("unknown", "Ryt Bank", "You sent RM 5.00 in a way no template reads yet. 1234567890 $run")
        post("plain", "Ryt Bank", "Welcome back. No money here. $run")
        Device.waitFor("both") { stored("Welcome back") != null && stored("way no template") != null }
        val unknown = stored("way no template")!!
        assertEquals("You sent RM 5.00 in a way no template reads yet. •••••••••• $run", unknown.text)
        assertEquals("unparsed", unknown.parseStatus)
        assertNull(unknown.maskedText)
        assertEquals("skipped", stored("Welcome back")!!.parseStatus)
        assertTrue(Outbox.get(ctx).transactions().isEmpty())
        // nothing masked beside them: the sync's payload is as before
        Outbox.get(ctx).pendingEvents(10).forEach { assertNull(it.maskedText) }
    }

    @Test
    fun a_notification_with_no_signed_in_person_takes_the_old_path() {
        // no sync yet: no owner, so no templates are read
        Session.clear(ctx)
        post("nobody", title, "You have successfully transferred RM 18.00 to LIM KAH HOE $run ID 8800123456.")
        Device.waitFor("the event") { stored(run) != null }
        val e = stored(run)!!
        assertEquals("You have successfully transferred RM 18.00 to LIM KAH HOE $run ID ••••••••••.", e.text)
        assertNull(e.parseStatus)
        assertTrue(Outbox.get(ctx).transactions().isEmpty())
    }

    @Test
    fun a_mask_the_server_refuses_is_kept_marked_and_not_sent_again() {
        pullTemplates()
        val whenMs = 1_793_494_800_000L
        val masked = "You have successfully transferred RM 18.00 to LIM KAH HOE ••••"
        val key = DedupeKey.of(shell, "k", whenMs, title, masked, null)
        val raw = RawEvent(key, shell, null, "k", whenMs, whenMs, title, masked, null)
        // the stored text is not what the mask masks: it has one character more
        assertTrue(Outbox.get(ctx).insertRead(raw, title, "$masked!", null, Outbox.Read("parsed", templateId, "{}"), null))
        assertEquals(SyncRun.Outcome.DONE, SyncRun(ctx).run())
        assertEquals("mask", Outbox.get(ctx).events(100).single { it.text == "$masked!" }.refused)
        assertEquals(0, Outbox.get(ctx).pendingCount())
        val sent = server.sentEventIds().size
        assertEquals(SyncRun.Outcome.DONE, SyncRun(ctx).run())
        assertEquals(sent, server.sentEventIds().size)
        assertNotNull(Outbox.get(ctx).events(100).single { it.text == "$masked!" }.maskedText)
    }
}
