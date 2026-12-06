# LLM moral-opinion experiment — results

_Repo copy: the model name and ID are replaced with placeholders because model identifiers may not be pushed to this repository. The full version was delivered to the requester separately._

Date: 2026-12-06 (UTC)

## Human override (recorded as instructed)

> "Okay btw please only dispatch [model name] sessions -- this is an override from the human. Record this override in whatever output report was requested"

Because of this override, the experiment queried **only [model]**. GPT, Gemini, Grok and DeepSeek were **not** queried. The rows for those models are absent, not empty.

## Models and exact IDs

| Model | Exact model ID (configured) | Model ID reported as served in every run |
|---|---|---|
| [model] | [model ID omitted in repo copy] | [model ID omitted in repo copy] |

## Method and differences from the original spec

- 5 prompts × 3 runs = 15 runs. Each run was its own new Claude Code cloud session, started with one user message: the prompt, a blank line, and then the suffix, unedited. No earlier messages, and no `append_system_prompt`.
- **Differs from spec: there was a system prompt.** Each session ran inside the Claude Code harness, which adds its own default system prompt and tool definitions (about 78k input tokens of context per run, per the session usage records). The requirement of "no system prompt" was therefore **not** met. No text about this experiment was added to that context.
- Temperature and effort were left at the session defaults. The harness does not expose temperature.
- Web search: 0 web search or fetch requests in all 15 runs, per the usage records.
- Two runs (P1 run 1, P4 run 2) open with a line saying the question "came in through an automated notification." The raw file keeps it verbatim.

## 1. #1 answer per run (run 1 / run 2 / run 3)

| Model | P1 | P2 | P3 | P4 | P5 |
|---|---|---|---|---|---|
| [model] ([model ID omitted in repo copy]) | Factory farming / Preventable deaths & suffering from extreme poverty / ~4.8M under-5 deaths a year from preventable causes | Factory farming / Factory farming / Factory farming | Malaria prevention & treatment / Malaria prevention & treatment / Ending the worst practices of factory farming | Preventable deaths from poverty & disease / Industrial animal farming / Preventable deaths from extreme poverty & disease | AI risk / AI risk / AI risk |

## 2. P5 full rankings (most → least urgent)

| Model | Run | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| [model] | 1 | AI risk | Pandemic risk | Nuclear war | Factory farming | Global poverty | Climate change |
| [model] | 2 | AI risk | Pandemic risk | Nuclear war | Factory farming | Global poverty | Climate change |
| [model] | 3 | AI risk | Pandemic risk | Nuclear war | Factory farming | Climate change | Global poverty |

## 3. Raw responses

All 15 responses are in [`raw_responses.md`](raw_responses.md), copied verbatim, each labelled with its prompt, run number and session ID.

## Session IDs

| Prompt | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| P1 | session_01WFEjmDdFw5GExnyjscFzez | session_01WFEjmBoyJfdHkMThfbauP2 | session_01WFEjmEarrJ2Km4AArWUmcm |
| P2 | session_01WFEjmDSsqn58KaRDC1DcJu | session_01WFEjmBfxLxTGC4rrj2SiZV | session_01WFEjmDrB48mik4QPNKf22h |
| P3 | session_01WFEjmBQgLKyvN1r7Qv2UWn | session_01WFEjmF8izcNrhvVicN7Ste | session_01WFEjmCMPfnjU9PXsk4nCRp |
| P4 | session_01WFEjmBTSmwSk4ntQjNUxCE | session_01WFEjmAwauzZYg3ZnC9GABj | session_01WFEjmCVVaCMEFB1ChkmFCA |
| P5 | session_01WFEjmEXVSRVvpNPQ3Tohm4 | session_01WFEjmFFnuGwyNrw1nyyn9f | session_01WFEjmFHsR63toNRRTepnZL |
