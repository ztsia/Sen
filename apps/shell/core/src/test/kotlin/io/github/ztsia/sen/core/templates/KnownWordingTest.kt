package io.github.ztsia.sen.core.templates

import io.github.ztsia.sen.core.Ids
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import org.json.JSONObject

// What the phone does with a raw notification once templates are synced (B09 U8, D119): over the golden
// file's templates and some of its raw events. The listener's own order is covered on the emulator.

class KnownWordingTest {
    private val compiled: List<Compiled> by lazy { Golden.templates.map { Engine.compile(it.template) } }

    private fun event(name: String): EngineEvent {
        val e: JSONObject = Golden.events.single { it.getString("name") == name }
        return EngineEvent(
            id = e.getString("id"),
            packageName = e.getString("package"),
            title = e.nullableString("title"),
            text = e.nullableString("text"),
            bigText = e.nullableString("bigText"),
            whenMs = e.getLong("when"),
        )
    }

    private fun decide(name: String): KnownWording.Decision =
        KnownWording.decide(compiled, event(name), Golden.accounts, Golden.accountNames) { id, i -> Ids.txn(id, i) }

    @Test
    fun anOtpWordingIsDroppedLikeAnOtp() {
        assertEquals(KnownWording.Decision.DropOtp, decide("ryt-otp-ignore"))
    }

    @Test
    fun aKnownTransferIsBookedWithTheServersTransactionId() {
        val event = event("ryt-transfer-out-raw")
        val book = assertIs<KnownWording.Decision.Book>(decide("ryt-transfer-out-raw"))
        assertEquals(EventStatus.PARSED, book.booking.eventStatus)
        assertEquals(book.template.id, book.booking.templateId)
        assertEquals(4250L, book.result.amount)
        val txn = assertNotNull(book.booking.txn)
        assertEquals(Ids.txn(event.id, 0), txn.id)
        assertEquals(4250L, txn.amount)
        assertEquals("3c1bf1d8-d959-428b-9a8e-89f7c82ab84a", txn.accountId)
    }

    @Test
    fun aHoldIsBookedWithNoTransaction() {
        val book = assertIs<KnownWording.Decision.Book>(decide("ryt-card-hold-raw"))
        assertEquals(EventStatus.PARSED, book.booking.eventStatus)
        assertNull(book.booking.txn)
    }

    @Test
    fun anIgnoreThatIsNotAnOtpIsBookedAsIgnoredAndStoredWithNoTransaction() {
        val book = assertIs<KnownWording.Decision.Book>(decide("tng-go-cash-in-raw"))
        assertEquals(EventStatus.IGNORED, book.booking.eventStatus)
        assertNull(book.booking.txn)
    }

    @Test
    fun aNearMissIsUnknown() {
        assertEquals(KnownWording.Decision.Unknown, decide("ryt-near-miss"))
    }

    @Test
    fun noTemplatesMeansUnknown() {
        val d = KnownWording.decide(emptyList(), event("ryt-transfer-out-raw"), Golden.accounts, Golden.accountNames) { id, i -> Ids.txn(id, i) }
        assertEquals(KnownWording.Decision.Unknown, d)
    }
}
