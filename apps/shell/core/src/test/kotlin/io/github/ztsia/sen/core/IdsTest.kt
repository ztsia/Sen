package io.github.ztsia.sen.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals

// The same vectors are in the API's ids.test.ts: the phone and the server must derive the same ids.
class IdsTest {
    private val a = "00000000-0000-4000-8000-00000000000a"

    @Test
    fun eventIdIsOfItsPersonAndDedupeKey() {
        assertEquals("3cdaca7c-ddc1-583c-884e-4fd234d7d9e6", Ids.event(a, "a".repeat(64)))
        assertEquals("38794c1a-8e54-570c-a02c-53e5613452d3", Ids.event(a, "0123456789abcdef".repeat(4)))
        assertNotEquals(Ids.event(a, "a".repeat(64)), Ids.event("00000000-0000-4000-8000-00000000000b", "a".repeat(64)))
    }

    @Test
    fun txnIdIsOfItsEventAndIndex() {
        val e = Ids.event(a, "a".repeat(64))
        assertEquals("3aadfde9-d6c7-53fb-86d3-08ffb252fe32", Ids.txn(e, 0))
        assertEquals("5b69ef63-d6d3-5bcb-bfd7-3974eea526e5", Ids.txn(e, 1))
    }

    @Test
    fun skeletonHashIsLowercaseSha256OfUtf8() {
        assertEquals("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", Ids.skeletonHash(""))
        assertEquals("8fd65d858932be05617bce391937444a4e4d1e3ceb5559873dbe07dfe18d2081", Ids.skeletonHash("RM{amount} paid\nTXT"))
    }

    @Test
    fun skeletonHashWritesALoneSurrogateAsTheReplacementCharacter() {
        // Node's UTF-8 encoder writes a lone surrogate as U+FFFD, so the hash matches the server's.
        assertEquals(Ids.skeletonHash("�x"), Ids.skeletonHash("\uD800x"))
        assertEquals("a87ce46793cc659b79bd187e998f8488635f707d5be0957e1d565981efd2b04b", Ids.skeletonHash("\uD800x"))
    }

    @Test
    fun templateIdIsOfItsPersonAppAndSkeletonHash() {
        val hash = Ids.skeletonHash("RM{amount} paid\nTXT")
        assertEquals("2f3ffd7b-6a19-581f-8fa2-247a9841d211", Ids.template(a, "my.rytbank.app", hash))
        assertNotEquals(Ids.template(a, "my.rytbank.app", hash), Ids.template(a, "com.pbb.mypb", hash))
    }
}
