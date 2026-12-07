package io.github.ztsia.sen.core.templates

import io.github.ztsia.sen.core.Ids
import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import org.json.JSONArray
import org.json.JSONObject
import org.junit.jupiter.api.DynamicTest
import org.junit.jupiter.api.DynamicTest.dynamicTest
import org.junit.jupiter.api.TestFactory

// The same assertions as packages/core/src/templates/engine.test.ts, over the same golden file. Every
// expectation is the contract's, written by hand (fixtures/parse/README.md), never this engine's output.
// Each case is its own dynamic test, so the test report names every golden case that ran.

/** A golden template: the engine's input, with the oracle's key, skeleton and hash beside it. */
internal class GoldenTemplate(
    val key: String,
    val template: Template,
    val skeleton: String,
    val skeletonHash: String,
)

/** The golden file, read once. The path is from the module's directory, as [io.github.ztsia.sen.core.Samples] reads docs. */
internal object Golden {
    private const val PATH = "../../../fixtures/parse/golden.json"
    private val json: JSONObject = JSONObject(File(PATH).readText())

    val user: String = json.getString("user")

    val accounts: List<Account> = objects("accounts").map {
        Account(
            id = it.getString("id"),
            notifierPackage = it.nullableString("notifierPackage"),
            archived = it.getBoolean("archived"),
        )
    }

    val accountNames: List<AccountName> = objects("accountNames").map {
        AccountName(
            packageName = it.getString("package"),
            label = it.getString("label"),
            accountId = it.getString("accountId"),
        )
    }

    val templates: List<GoldenTemplate> = objects("templates").map {
        GoldenTemplate(
            key = it.getString("key"),
            template = it.toTemplate(),
            skeleton = it.getString("skeleton"),
            skeletonHash = it.getString("skeletonHash"),
        )
    }

    val keyById: Map<String, String> = templates.associate { it.template.id to it.key }

    val refused: List<JSONObject> = objects("refused")

    val events: List<JSONObject> = objects("events")

    /** The rows of an array of arrays, such as `normalise` and `amounts`. */
    fun arrays(name: String): List<JSONArray> = json.getJSONArray(name).let { a -> (0 until a.length()).map { a.getJSONArray(it) } }

    /** The rows of an array of objects. */
    fun objects(name: String): List<JSONObject> = json.getJSONArray(name).let { a -> (0 until a.length()).map { a.getJSONObject(it) } }
}

internal fun JSONObject.nullableString(key: String): String? = if (isNull(key)) null else getString(key)

internal fun JSONObject.nullableLong(key: String): Long? = if (isNull(key)) null else getLong(key)

private fun JSONArray.nullableStringAt(i: Int): String? = if (isNull(i)) null else getString(i)

private fun JSONArray.nullableLongAt(i: Int): Long? = if (isNull(i)) null else getLong(i)

/** The enum constant whose wire name is [wire]. */
internal inline fun <reified E : Enum<E>> enumByWire(wire: String, wireOf: (E) -> String): E =
    enumValues<E>().single { wireOf(it) == wire }

/** A template as the golden file writes it. */
private fun JSONObject.toTemplate(): Template = Template(
    id = getString("id"),
    packageName = getString("package"),
    kind = enumByWire<TemplateKind>(getString("kind")) { it.wire },
    ignoreReason = nullableString("ignoreReason")?.let { enumByWire<IgnoreReason>(it) { r -> r.wire } },
    direction = nullableString("direction")?.let { enumByWire<Direction>(it) { d -> d.wire } },
    accountId = nullableString("accountId"),
    status = enumByWire<TemplateStatus>(getString("status")) { it.wire },
    title = getString("title"),
    text = getString("text"),
)

/** A notification as the golden file writes it, before the engine reads it. */
private fun JSONObject.toEvent(): EngineEvent = EngineEvent(
    id = getString("id"),
    packageName = getString("package"),
    title = nullableString("title"),
    text = nullableString("text"),
    bigText = nullableString("bigText"),
    whenMs = getLong("when"),
)

/** The golden result's fields, which the engine's [Result] must match exactly, nulls included. */
private val RESULT_FIELDS = setOf("kind", "amount", "balance", "name", "merchant", "service", "account", "reference", "occurredAt")

/** The golden transaction's fields. */
private val TXN_FIELDS = setOf("id", "accountId", "kind", "direction", "amount", "occurredAt", "merchantRaw", "status")

private fun assertResultMatches(want: JSONObject, got: Result) {
    assertEquals(RESULT_FIELDS, want.keySet(), "the golden result's fields")
    assertEquals(want.getString("kind"), got.kind.wire, "kind")
    assertEquals(want.nullableLong("amount"), got.amount, "amount")
    assertEquals(want.nullableLong("balance"), got.balance, "balance")
    assertEquals(want.nullableString("name"), got.name, "name")
    assertEquals(want.nullableString("merchant"), got.merchant, "merchant")
    assertEquals(want.nullableString("service"), got.service, "service")
    assertEquals(want.nullableString("account"), got.account, "account")
    assertEquals(want.nullableString("reference"), got.reference, "reference")
    assertEquals(want.getString("occurredAt"), got.occurredAt, "occurredAt")
}

private fun assertBookingMatches(want: JSONObject, got: Booking) {
    assertEquals(want.getString("eventStatus"), got.eventStatus.wire, "eventStatus")
    assertEquals(want.getString("templateId"), got.templateId, "templateId")
    val wantTxn = want.optJSONObject("txn")
    val gotTxn = got.txn
    if (wantTxn == null) {
        assertNull(gotTxn, "no transaction")
        return
    }
    assertNotNull(gotTxn, "a transaction")
    assertEquals(TXN_FIELDS, wantTxn.keySet(), "the golden transaction's fields")
    assertEquals(wantTxn.getString("id"), gotTxn.id, "txn id")
    assertEquals(wantTxn.nullableString("accountId"), gotTxn.accountId, "txn accountId")
    assertEquals(wantTxn.getString("kind"), gotTxn.kind.wire, "txn kind")
    assertEquals(wantTxn.getString("direction"), gotTxn.direction.wire, "txn direction")
    assertEquals(wantTxn.getLong("amount"), gotTxn.amount, "txn amount")
    assertEquals(wantTxn.getString("occurredAt"), gotTxn.occurredAt, "txn occurredAt")
    assertEquals(wantTxn.nullableString("merchantRaw"), gotTxn.merchantRaw, "txn merchantRaw")
    assertEquals(wantTxn.getString("status"), gotTxn.status.wire, "txn status")
}

class GoldenTest {
    private val compiled: List<Compiled> by lazy { Golden.templates.map { Engine.compile(it.template) } }

    @Test
    fun normaliseOfNullAndEmptyIsEmpty() {
        assertEquals("", Engine.normalise(null))
        assertEquals("", Engine.normalise(""))
    }

    @TestFactory
    fun normaliseGolden(): List<DynamicTest> = Golden.arrays("normalise").map { pair ->
        dynamicTest("normalise ${pair}") {
            assertEquals(pair.getString(1), Engine.normalise(pair.getString(0)))
        }
    }

    @TestFactory
    fun amountToSenGolden(): List<DynamicTest> = Golden.arrays("amounts").map { pair ->
        dynamicTest("amount ${pair}") {
            assertEquals(pair.nullableLongAt(1), Engine.amountToSen(pair.getString(0)))
        }
    }

    @TestFactory
    fun templatesGolden(): List<DynamicTest> = Golden.templates.map { t ->
        dynamicTest("template ${t.key}") {
            assertEquals(t.skeleton, Engine.skeleton(t.template.title, t.template.text), "the skeleton")
            assertEquals(t.skeletonHash, Ids.skeletonHash(t.skeleton), "the skeleton's hash")
            assertEquals(
                t.template.id,
                Ids.template(Golden.user, t.template.packageName, t.skeletonHash),
                "the template's id",
            )
            Engine.compile(t.template)
        }
    }

    @TestFactory
    fun refusedGolden(): List<DynamicTest> = Golden.refused.map { r ->
        dynamicTest("refused: ${r.getString("why")}") {
            val template = Template(
                id = "00000000-0000-4000-8000-0000000000ff",
                packageName = "my.rytbank.app",
                kind = enumByWire<TemplateKind>(r.getString("kind")) { it.wire },
                ignoreReason = null,
                direction = null,
                accountId = null,
                status = TemplateStatus.ACTIVE,
                title = r.getString("title"),
                text = r.getString("text"),
            )
            assertFailsWith<IllegalArgumentException> { Engine.compile(template) }
        }
    }

    @TestFactory
    fun eventsGolden(): List<DynamicTest> = Golden.events.map { e ->
        dynamicTest("event ${e.getString("name")}") {
            val expect = e.getJSONObject("expect")
            val event = e.toEvent()

            val winner = Engine.pick(compiled, event)
            assertEquals(expect.nullableString("template"), winner?.let { Golden.keyById[it.template.id] }, "the template")

            if (winner == null) {
                // No template read it: skipped when nothing in it is a money amount, otherwise unparsed (B10 drafts).
                val status = if (Engine.hasAmount(event.title, Engine.body(event))) "unparsed" else "skipped"
                assertEquals(expect.getString("status"), status, "the status with no template")
                assertNull(expect.optJSONObject("result"), "no result")
                assertNull(expect.optJSONObject("booking"), "no booking")
                return@dynamicTest
            }

            assertResultMatches(assertNotNull(expect.optJSONObject("result"), "a golden result"), winner.result)

            val booking = Engine.book(
                winner.template,
                winner.result,
                event,
                Golden.accounts,
                Golden.accountNames,
            ) { eventId, index -> Ids.txn(eventId, index) }
            assertBookingMatches(assertNotNull(expect.optJSONObject("booking"), "a golden booking"), booking)
            assertEquals(expect.getString("status"), booking.eventStatus.wire, "the status")
        }
    }
}
