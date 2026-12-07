# B09 · The template engine: units

The brief is `docs/briefs/B09-template-engine.md`. This page is the unit table, then the shape every unit copies:
the engine's contract, word for word the same in TypeScript and Kotlin.

| unit | what | who | model | after |
|---|---|---|---|---|
| U0 | D164: calendar weekdays, a ring with no target | implementer | haiku | — |
| U1 | This page; the engine's types and signatures (`packages/core/src/templates/types.ts`) | main | — | — |
| U2 | **Example:** the golden file `fixtures/parse/golden.json` from `notifications.md`, expectations by hand | implementer | haiku | U1 |
| U3 | The TypeScript engine and its tests over the golden file, plus property tests | implementer | haiku | U2 |
| U4 | The Kotlin engine in `apps/shell/core`, copied from U3, over the same golden file | implementer | haiku | U3 |
| U5 | `parse_templates`: schema (main), migration, grants, version trigger, pgTAP, seed fixture templates | main + implementer | haiku | U1 |
| U6 | The server: read and book on `POST /sync`, the re-read on a template write, templates in the offline copy, the mask check | implementer | haiku | U3, U5 |
| U7 | `payments`, `txn`, `skipped` made real: API reads, routes table, web backend, Playwright on `e2e:server` | implementer | haiku | U6 |
| U8 | The phone: outbox v6, known wordings first in the listener, booking natively, templates pulled down, the emulator test | implementer | sonnet | U4, U6 |
| U9 | `shell.yml` also triggers on `fixtures/**` and `docs/notifications.md`; QA (`qa verify`), the handoff, the PR | main | — | all |

U8: `Sonnet because: large body of unfamiliar code to reason across — the listener, the outbox's SQLite migrations and SyncRun span six Android files no earlier unit has read.`

## The engine's contract (both languages, identical)

**Where:** TypeScript in `packages/core/src/templates/` (pure; no `node:` imports, the web app may import it);
Kotlin in `apps/shell/core/src/main/kotlin/io/github/ztsia/sen/core/templates/`. Hashing and ids live beside the
other ids: `packages/db/src/ids.ts` and `Ids.kt`.

### Normalising (`normalise(s)`)
1. Unicode **NFC**.
2. `‘ ’ ʼ ′` (U+2018, U+2019, U+02BC, U+2032) become `'`.
3. Every run of these characters becomes one space: U+0009–U+000D, U+0020, U+0085, U+00A0, U+1680,
   U+2000–U+200A, U+2028, U+2029, U+202F, U+205F, U+3000, U+FEFF. Then trim them from both ends.
4. Case is kept. (The OTP filter's own `Text.normalise`, NFKC and lowercase, is a different function and stays.)

Null or empty input normalises to `""`.

### The body
A template has a **title** and a **text**. An event's title is matched against the title template; its **body**
(`big_text` when it is non-empty after normalising, otherwise `text`) against the text template. Each is matched
whole (anchored at both ends) after normalising. An empty template matches only an empty field.

### Compiling
`compile(template)` starts from `normalise(title)` and `normalise(text)` (so a curly `’` in a template matches),
then builds one pattern for each. Kotlin anchors with `Matcher.matches()`; TypeScript wraps the source in `^(?:…)$`.

### The skeleton, its hash and the template id
- `skeleton(titleTemplate, textTemplate) = normalise(title) + "\n" + normalise(text)`, blanks left as their
  tokens (`{amount}`).
- `skeletonHash` = lowercase hex SHA-256 of the skeleton's UTF-8 bytes.
- `templateId(userId, package, skeletonHash) = uuidV5(TEMPLATE_NAMESPACE, userId + ":" + package + ":" + skeletonHash)`,
  `TEMPLATE_NAMESPACE = '35d79533-c1a6-4c1b-90ff-b9e15b86c4bc'`.

### Blanks: each a fixed pattern
`D` below is `[0-9•]`: a digit or the mask's bullet (U+2022), so a template also reads an event stored masked
before its wording was known (D119). Only `{amount}` and `{balance}` refuse the bullet.

| Blank | Pattern | Read as |
|---|---|---|
| `{amount}` | `(?:[1-9][0-9]{0,2}(?:,[0-9]{3})+\|[1-9][0-9]*\|0)(?:\.[0-9]{1,2})?` | integer sen (below) |
| `{balance}` | the same as `{amount}` | integer sen |
| `{name}`, `{merchant}`, `{service}`, `{account}` | `.+?` | the text, as matched |
| `{reference}` | `[^ ]+` | the text; `null` if it holds a `•` |
| `{date}` | `D{1,2}/D{1,2}/D{4}` | day/month/year; `null` if it holds a `•` or isn't a real date |
| `{time}` | `D{1,2}:DD ?(?:AM\|PM\|am\|pm)` | 12-hour clock; `null` if it holds a `•` or hour isn't 1–12 / minute 0–59 |
| `{any}` | `.*?` | not kept |

Each blank is one capturing group, in order; groups inside a blank's pattern are non-capturing. A blank may appear
more than once; the **first** occurrence's value is kept. Literal text between blanks is escaped character by
character: `^ $ \ . * + ? ( ) [ ] { } | /` get a backslash, every ASCII digit `d` becomes `[d•]`, and everything
else (emoji included) is itself. JavaScript compiles with the `u` flag; Kotlin with `java.util.regex.Pattern`, no flags.
No `\s`, `\d`, `\w` or `\b` anywhere (they differ between the two).

**Amount to sen:** the pattern accepts exactly what `parseSen` (`@sen/core/money`) accepts: no leading zero
(`05.00`, `007` refused), commas only in threes (`1,00` refused), at most two decimals. Drop the commas; the part
before the point is ringgit, the part after is padded right to two digits (`0` → 0, `0.5` → 50, `5` → 500,
`1000.5` → 100050, `1,234.50` → 123450). Built from digits as integers: never a float, never `Number()` /
`parseFloat` (TypeScript calls `parseSen`; Kotlin builds a `Long` digit by digit). Over `MAX_SEN`
(9,999,999,999,999 sen) is refused. **A refused amount or balance means the template doesn't read the event**
(`read` returns `null`), never a result with a null amount.

**Compiling refuses** (throws, with the reason): an unknown blank (`{foo}`), a `{` or `}` outside a blank, or a
money kind (`out`, `in`, `internal`) whose title and text have no `{amount}`.

### Kinds, and what a read returns
A template: `{ id, package, kind, ignoreReason, direction, accountId, status, title, text }`, where kind is `out`,
`in`, `internal`, `hold`, `context` or `ignore`; `ignoreReason` is `alert`, `promo`, `status` or `otp` (only for
`ignore`); `direction` is `out` or `in` and is set **only** for `internal` (from the notifying account's side);
status is `provisional`, `active` or `rejected`.

`read(compiled, event) → Result | null`:
```
Result = { kind, amount: sen|null, balance: sen|null, name, merchant, service, account, reference: string|null,
           occurredAt: ISO-8601 UTC, `YYYY-MM-DDTHH:MM:SSZ`, truncated to the second }
```
`occurredAt` (KL is UTC+8 all year, no DST; `when` is the event's `notified_at`, epoch milliseconds, truncated
to the second, never rounded; neither `toISOString()`'s `.000` nor `Instant.toString()`'s fraction appears):
- `{date}` and `{time}` both read: that KL wall-clock time, minus 8 hours.
- Only `{date}` read: `when` if `when`'s KL day is that date, otherwise that date at 12:00 KL.
- Only `{time}` read: that time on `when`'s KL day; if that is more than 10 minutes after `when`, the day before.
- Neither: `when`.

`pick(templates, event) → { template, result } | null`: only templates whose `package` is the event's are tried (a template belongs to one app, D87); rejected templates are never tried; active before
provisional; within each, ascending template id. The first that reads wins.

`hasAmount(title, body)`: `(?:RM|MYR) ?[0-9]` found anywhere in either (case-sensitive).

### From a read to a booking (`book`)
`book(template, result, event, accounts, accountNames) → Booking | null`:
- `ignore` → status `ignored`, no transaction. `hold`, `context` → status `parsed`, no transaction (B11).
- `out` → `spend`, direction `out`. `in` → `income`, direction `in`. `internal` → `transfer`, the template's direction.
- `merchantRaw` = merchant ?? name ?? service ?? null.
- **Account:** the template's `accountId`; else `account_names` where `(package, label) = (event.package, result.account)`;
  else the one unarchived account whose `notifier_package` is the event's package; else `null`.
- Transaction id `txnId(eventId, 0)`; `source = notification`; `status = needs_attention` (no category before B12,
  or no account); `occurred_at` from the read.

```
Booking = { eventStatus: 'parsed' | 'ignored', templateId,
            txn: { id, accountId|null, kind, direction, amount, occurredAt, merchantRaw, status } | null }
```
With no template: `skipped` when `hasAmount` is false; otherwise the event stays `unparsed` (B10 drafts).

**Not in B09:** *Review*'s *Which account is this?* and its answer stored in `account_names` have no screen yet;
a booking with no account is `needs_attention` with `accountId: null`, and the question is built with Review's
items (B10). Recorded in the handoff.

### Where the text came from (D119, B09's change in the listener)
On the phone, after the chosen-app gate, the raw text is read with the synced templates **before** the OTP filter:
- an `ignore`/`otp` template drops it like an OTP (logged by time and app, never stored);
- any other template's event is stored **unmasked**, with its booking;
- no template: as today (OTP filter, then masked).

The dedupe key is **always** taken from the masked text. An unmasked event syncs with its masked title, text and
big text beside it (`masked`); the server checks that each masked field has the stored field's length and differs
only where a digit became `•`, recomputes the key from the masked fields, and discards them. The server always
re-reads an arriving event itself with its own templates and books with the same ids: its booking is the one kept.
**The phone never sends its transaction** (no `txn.create`): its booking stays in its own outbox for the offline
category prompt (B12), and the server's insert is `ON CONFLICT DO NOTHING` on `(user_id, id)`.

### The golden file (`fixtures/parse/golden.json`)
Both engines' tests read it; nothing ships from it. Its oracle is neither engine: skeletons, hashes and ids come
from a throwaway Python script (`hashlib.sha256`, `uuid.uuid5`); masked variants from running the real Kotlin
`OtpMask.apply`; results written by hand from the text. `when` is epoch milliseconds (some with non-zero
milliseconds). Holds are kind `hold` (spec §6.2, D87), not `ignore` as `notifications.md`'s older notes say.
Fixture templates go into **preview and test seeds only**, never production's (D87; `db-deploy.ts` seeds people
only for `preview`).
```
{ "user": uuid, "accounts": [{ "id", "notifierPackage", "archived": false }],
  "accountNames": [{ "package", "label", "accountId" }],
  "normalise": [[in, out]], "amounts": [[text, sen|null]],
  "templates": [{ "key", "package", "kind", "ignoreReason", "direction", "accountId", "status", "title", "text",
                  "skeleton", "skeletonHash", "id" }],
  "refused": [{ "title", "text", "kind", "why" }],
  "events": [{ "name", "id", "package", "title", "text", "bigText", "when",
               "expect": { "template": key|null, "status": "parsed"|"ignored"|"skipped"|"unparsed",
                           "result": Result|null, "booking": Booking|null } }] }
```

### Settled while building U3 (the Kotlin copy follows them)
- `hasAmount` normalises the title and the body first.
- A `{date}` or `{time}` holding a `•`, or not a real date or time, counts as not read: `occurredAt` falls back as if
  the blank were absent.
- `when` is truncated to the second before the 10-minute rule.
- A refused amount or balance in **any** occurrence makes `read` return `null`; only the first occurrence's value is kept.
- `book` throws on a money read with a null amount, or an `internal` template with no direction (neither can come from `read`).
- Years are full four-digit years: never read `0`–`99` as 1900s (the TypeScript side shifts by 400 years around `Date.UTC`).
