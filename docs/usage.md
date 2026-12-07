# Usage by session

One row per session, written by `node scripts/usage.mjs --log <slice>` before a handoff or a PR
(D125). The dollar figures are API-price equivalents, a proxy for the share of the plan's quota each
part used, not a bill. Read it when tuning which model does what: a mechanical batch on Sonnet that
Haiku could have done, a main session doing work a subagent should have, a scout that cost more than
the reading it saved.

## Haiku against Sonnet (13 Oct, the B04 redesign)

The same pointer brief, run on both models, each in its own worktree:

| Batch | Sonnet | Haiku | Kept |
|---|---|---|---|
| D, 8 screens | `medium`: $1.12, 5 min | `low`: $0.11, 7 min, comparable, no slips | Haiku's |
| E, 17 screens | `medium`: $3.43, 11 min | `low`: $0.16, unfinished; it edited the main checkout, not its worktree, and was blocked | Sonnet's |
| E rematch | | `medium`, path stated: $0.21, 10 min, comparable, followed the brief more literally | Sonnet's, already on the branch |

- **What decided it was the brief, not the model.** Each Haiku slip, here and earlier in B04
  (accepting only its own settings keys, a repo-wide formatter, reporting a running test as done),
  came from something the brief left unsaid.
- **Effort, from Anthropic's model docs:**
  - **Haiku 5.5** defaults to `medium`. `high` is "for longer agent tasks and strict instruction
    following". At `low` and `medium` it sometimes reports a code change done without running a check.
  - **Sonnet 5.5** starts at `medium` for agentic coding.
  - **On both**, `xhigh` and `max` are for a measured gain only.
  - **Price:** Haiku costs $0.10/$0.50 per million tokens against Sonnet's $2/$10.
  - No published comparison of Haiku at `high` with Sonnet at `medium` exists.
- **The rule this gave** is D131.

| Date | Slice | Session | Main | Subagents | Total | By model |
|---|---|---|--:|---|--:|---|
| 11 Oct | B03 | `01a75b9c` | $85.5 | 4× implementer on sonnet-5-5 $5.96; 3× qa-reviewer on sonnet-5-5 $28.42 | $119.88 | opus 71%, sonnet 29% |
| 11 Oct | setup | `c0da593a` | $17.25 | none | $17.25 | opus 100% |
| 11 Oct | setup | `f55dd374` | $15.2 | none | $15.2 | opus 100% |
| 14 Oct | B04-redesign | `a62b07c1` | $148.03 | 13× implementer on haiku-5-5 $1.47; 7× implementer on sonnet-5-5 $11.41; 4× qa-reviewer on sonnet-5-5 $50.39; 1× general-purpose on haiku-5-5 $0.01; 1× claude-code-guide on haiku-5-5 $0.01 | $211.32 | opus 70%, sonnet 29%, haiku 1% |
| 15 Oct | B04 QA tooling | `c23de0d2` | $17.66 | 1× general-purpose on sonnet-5-5, opus-5-5 $48.44 | $66.1 | opus 63%, sonnet 37% |
| 16 Oct | B05-fixes | `012a2743` | $72.52 | 2× qa-reviewer on opus-5-5 $61.56; 1× implementer on sonnet-5-5 $2.33 | $136.41 | opus 98%, sonnet 2% |
| 17 Oct | B05-qa-tooling | `012a2743` (cont.) | ≈$62 | 4× implementer on sonnet-5-5 ≈$70 (metrics ≈$67, of it ≈$48 after two usage-limit resumes that ran on opus-5-5); 1× implementer on haiku-5-5 $0.04 | ≈$133 | the same session as B05-fixes: this row is its total since that row ($188.09 − $136.41) plus the transcript after the worker restart ($81.43); estimated by hand, not `--log`, so B05-fixes keeps its row |
| 22 Oct | B05 · Feel | `f31e101f` | $7.36 | none | $7.36 | opus 100% |
| 24 Oct | workflow-setup | `d4fb3d26` | $11.48 | none | $11.48 | opus 100% |
| 25 Oct | B06 | `88d31755` | $48.06 | 2× workflow:implementer on sonnet-5-5 $3.61; 1× workflow:qa-reviewer on opus-5-5 $0.39 | $52.07 | opus 93%, sonnet 7% |
| 25 Oct | B06 | `5be7393e` | $32.48 | 3× workflow:qa-eyes on opus-5-5 $6.31; 3× workflow:implementer on haiku-5-5 $0.19; 3× workflow:qa-reviewer on opus-5-5 $70.93 | $109.9 | opus 100%, haiku 0% |
| 4 Nov | B07 | `f6e09d61` | $29 | 1× workflow:qa-reviewer on opus-5-5 $24.08; 1× workflow:qa-eyes on opus-5-5 $1.52; 2× workflow:implementer on sonnet-5-5 $11.11 | $65.7 | opus 83%, sonnet 17% |
| 10 Nov | B08 | `de3ee421` | $97.33 | 2× workflow:implementer on sonnet-5-5 $0.99; 5× workflow:qa-reviewer on opus-5-5 $149.12; 4× workflow:qa-eyes on opus-5-5 $17.19; 1× general-purpose on opus-5-5 $1.11 | $265.75 | opus 100%, sonnet 0% |
| 12 Nov | D151, D152 | `ef258ec9` | $9.53 | 7× general-purpose on fable-5-2 $0 | $9.53 | opus 100%, other 0% |
| 13 Nov | respec | `42f65960` | $0 | 3× workflow:implementer on sonnet-5-5 $2.68 | $2.68 | sonnet 100%, other 0% |
| 7 Dec | B08/charts | `ee2a65ca` | $12.75 (incl. advisor $0.72) | 7× workflow:implementer on haiku-5-5 $0.61 | $13.37 | sonnet 90%, opus 5%, haiku 5% |
| 7 Dec | B09 | `b967d820` | $12.12 (incl. advisor $1.03) | 7× workflow:implementer on haiku-5-5 $1.69; 1× Explore on opus-5-5 $2.4; 1× workflow:implementer on sonnet-5-5 $1.55 | $17.76 | opus 85%, sonnet 9%, haiku 6% |
