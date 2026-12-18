# Case Study Evidence Standard

This guide defines the public documentation standard for portfolio case studies in this repository.

## Purpose

A case study should make it possible to understand what was built, which design choices were made, and what evidence supports the outcome. It should not read as a task list or make claims beyond the evaluated scope.

## Required sections

Each published case study should clearly distinguish:

1. **Problem and users**: the practical problem, target user, and relevant constraints.
2. **Scope and contribution**: the work included in the project and the author's specific role.
3. **System design**: the workflow, components, tool or data boundaries, and material trade-offs.
4. **Evaluation evidence**: the test set or scenario, metric definition, comparison condition, and measured result.
5. **Limitations and safeguards**: known failure modes, safety constraints, human review, or unresolved work.

## Evidence policy

- Label measured results, design targets, and future work separately.
- State the denominator and evaluation condition for a percentage or benchmark result.
- Do not describe a prototype, mockup, or limited evaluation as a deployed product.
- Keep implementation details reproducible when they can be shared safely.
- Exclude credentials, customer data, internal documents, and non-public implementation details.

## Workflow and agent decision evidence

For each case study that uses agents, document the boundary between fixed workflow steps and model-selected actions:

- Name the deterministic baseline and explain which decision requires an agent.
- State what each worker may decide, which tools it may call, and which state it may change.
- Separate task delegation from autonomy: assigning work does not by itself grant permission to take external actions.
- Record approval conditions, execution limits, stop conditions, and recovery behavior.
- Support the choice with comparable quality, latency, and cost evidence where available; label an unevaluated choice as a design hypothesis.
- Do not use a branch count or lines-of-code threshold as the sole justification for adding an agent.

For automated improvements, distinguish candidate generation from acceptance. Record the evaluation version, baseline, regression criteria, and review or rollback step. Link an execution trace or reproducible example when it is public; otherwise describe the evidence limitation without exposing private data.

These are review requirements for case-study documentation, not claims that every listed capability is implemented in the portfolio projects.

## Single-agent versus multi-agent comparisons

When a case study claims that multiple agents improve a result, provide a paired comparison rather than only a multi-agent score. This protocol is a documentation requirement, not a benchmark result or a claim of implemented routing.

| Evidence | What to record |
| --- | --- |
| Comparison scope | The task categories, case IDs, dataset version, and held-out cases. Run both architectures on the same inputs and tool/data snapshots. |
| Controlled conditions | Exact provider/model IDs, prompts or their versions, decoding settings, retry rules, execution limits, and tool permissions. Hold these constant where possible; disclose differences as confounders. |
| Outcomes | Per-case success/failure and denominators by category, including timeouts, errors, and partial results. Report repeated-run variability for stochastic outputs rather than treating one run as a stable advantage. |
| Resource use | End-to-end latency, total model/tool calls, tokens, and cost across all workers and retries. State the pricing basis and aggregation method. |
| Acceptance rule | Quality floor, allowed regressions, and latency/cost budgets chosen before selecting a winner. Report trade-offs when quality improves but resource use exceeds the budget. |
| Scope limitation | Which model and task categories were actually evaluated. Do not transfer an advantage to another provider, model, or category without evidence. |

Keep evaluation cases used to tune the routing policy separate from cases used to evaluate the final policy. Record the baseline and candidate commit/config versions so a result can be reproduced or rolled back.

### Connect evaluation evidence to runtime routing

A favorable offline comparison does not prove that the runtime selects the corresponding architecture. To claim that the evaluation informs routing, provide:

1. A versioned mapping from evaluated task categories to the selected architecture, linked to the comparison evidence and its acceptance rule. Label unsupported categories and their fallback explicitly.
2. A routing trace with the policy version, task category, selected architecture, reason, and actual worker execution. Keep private inputs out of public traces.
3. Checks for cases assigned to each supported architecture and for unknown-category fallback. Verify the selected route and actual execution agree; record overrides, execution-limit fallbacks, and their reasons.
4. A held-out evaluation of the routed system against the baseline, including routing mistakes and fallback costs. Separate a correct routing decision from successful task completion.

For example, an offline comparison favoring multiple agents for category A supports only that measured comparison. A routing test for A must also show the multi-agent path actually ran. A provider change, missing policy entry, or single-agent fallback leaves the runtime claim unverified until checked.

### Runnable synthetic trace example

Run `python3 examples/routing_trace_demo.py` from the repository root with Python 3 and no additional packages. The [example](../examples/routing_trace_demo.py) calls local mock workers and checks six cases: single route, multi route, unknown-category fallback, a worker-limit override, first-worker failure, and failure after one worker completes. Successful output is JSON with `synthetic_cases_checked: 6`, policy version, selected/executed routes, override reason, and completed mock worker events; the command exits with status 0. CI runs the same command.

This checks internal consistency of a synthetic trace, not model quality, real agent execution, production routing, cost, latency, or live failure recovery. The category policy is illustrative, not derived from benchmark results. An override is explicit so a multi-agent selection cannot silently be reported as multi-agent execution after falling back to a single worker.

Failure injection is local and deterministic. Execution stops at the first failed worker: failure before any worker completes yields `failed`, while failure after a completed worker yields `partial`. Traces retain the completed events and an explicit failed event with a synthetic error code. There is no retry, rollback, or claim of a successful business outcome after partial execution.

## Clean-checkout verification evidence

For a reproducibility claim, record a run from a fresh checkout of the stated commit without relying on untracked local files:

- Identify the commit SHA, runtime version, dependency installation command, and required configuration variable names; never publish secret values.
- Give the working directory, exact commands, exit status, and expected output so another reader can repeat the check.
- Label the execution mode: fixture/mock, live model, or live external integration. A passing mock test does not establish that a live service works.
- Link a public CI run or a redacted result artifact. If a live run is blocked by credentials, quota, or an unavailable service, report it as blocked rather than passed.
- Distinguish automated checks, browser interaction checks, deployment, and submission; evidence for one does not prove the others.

For this static portfolio, `python3 scripts/check_preview.py` from the repository root checks seven local HTTP routes and three PDF signatures with Python's standard library. Record its exit status and `PASS` output alongside the tested commit. It does not run the viewer's JavaScript or verify live deployment; those require separate evidence.

## Publication checklist

Before publishing an update:

- Verify that technical claims match a source artifact or recorded evaluation.
- Confirm that English and Korean portfolio content remain consistent where both are shown.
- Check links and visible numerical claims.
- Review the content for confidential or personal information.
