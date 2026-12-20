# Evaluating Code-Graph Context for Coding Agents

## Why this matters

On 2026-12-19, Google Cloud introduced Spanner Code Graph (SpannerCG), an open-source code-graph indexer and MCP tool for coding agents. The design replaces repeated repository-wide file scanning with deterministic code navigation and graph traversal. Google reports up to 50% fewer tokens and up to 65% fewer tool calls on its large, multi-file repository benchmarks. These are vendor-reported upper-bound results, not an independently reproduced result in this portfolio.

Official sources:
- [Google Cloud announcement, 2026-12-19](https://cloud.google.com/blog/products/databases/cut-ai-coding-agent-token-costs-with-code-graphs-on-spanner)
- [SpannerCG source repository](https://github.com/cloudspannerecosystem/spannercg)

## Architecture to evaluate

1. Index a fixed repository revision into a code graph.
2. Expose graph queries to an MCP-compatible coding agent.
3. Ask the agent to locate symbols, trace call paths, and estimate change impact.
4. Compare its result with the same agent using its normal file-search workflow.
5. Keep source files in the repository environment; treat graph metadata as a separately governed index.

The Google implementation uses Cloud Spanner for shared graph metadata and also documents a local Spanner Omni option. Compiler-generated SCIP references are optional and are described as improving reference accuracy.

## Reproducible comparison protocol

Freeze the following before running either condition:
- Repository URL and immutable commit SHA.
- Language mix, repository size, and task set.
- Agent model, system prompt, context limit, tool permissions, and retry budget.
- Hardware/runtime configuration and cache state.
- Expected answers and source locations for every task.

Run two conditions on the same tasks:
- **Baseline:** agent-native repository search and file reading.
- **Code graph:** identical agent with the code-graph MCP tools enabled.

Use at least these task classes:
- Symbol definition and reference lookup.
- Caller/callee path tracing.
- Change-impact analysis for a named symbol.
- Cross-file dependency discovery.
- Evidence-backed explanation with file and line references.

Randomize task order and repeat each task enough times to expose variance. Report median and p95 rather than only the best run.

## Metrics

| Metric | Definition |
|---|---|
| Task success | Correct answer against a pre-written expected result |
| Evidence precision | Returned source references that directly support the answer / all returned references |
| Evidence recall | Expected supporting references retrieved / all expected references |
| Input tokens | Total input tokens per completed task |
| Output tokens | Total output tokens per completed task |
| Tool calls | Number of tool invocations per completed task |
| Latency | End-to-end wall-clock time, including indexing separately |
| Cost | Model and infrastructure cost per successful task |
| Failure rate | Tasks that time out, error, or return unsupported conclusions |

Do not combine indexing cost with query-time cost without reporting both. Include graph refresh latency and stale-index failures for changing repositories.

## Acceptance criteria

A code-graph approach should only be considered beneficial for this workload when it:
- Preserves or improves task success and evidence precision.
- Reduces median cost or latency after indexing and refresh costs are included.
- Does not increase stale-reference or missed-dependency errors.
- Provides reproducible file/line evidence.
- Fits the repository's data residency and access-control requirements.

No numerical acceptance threshold is assumed here. Set thresholds before measurement based on the target workload.

## Security and operational checks

- Enforce repository and tenant isolation in shared graph instances.
- Re-check source access permissions at query time; indexing must not widen access.
- Define secret and generated-file exclusion rules.
- Track index version against the source commit SHA.
- Fail closed or clearly label results when the index is stale or incomplete.
- Record MCP tool inputs, outputs, and authorization decisions without leaking source code or secrets into unrelated logs.

## Limitations

- This document is an evaluation protocol, not a benchmark result.
- Google's token and tool-call reductions are vendor claims; this repository has not reproduced them.
- Graph quality depends on language support, parser/compiler metadata, and repository build configuration.
- Graph retrieval can omit runtime behavior, dynamic dispatch, generated code, or dependencies not represented in the index.
- A graph result is navigation evidence, not proof that a proposed code change is correct.

## Next milestone

Choose one public, manageable repository and a small fixed task set. Run the baseline first, preserve raw traces, then add a code-graph condition without changing the model or task wording.
