"""Synthetic routing trace demo. Standard library only; no model or API calls.

Worker events below come from local mock functions, not a production agent.
The policy is illustrative and has no benchmark-backed quality claim.
"""

import json


POLICY_VERSION = "synthetic-v1"
POLICY = {"lookup": "single", "comparison": "multi"}
WORKERS = {"single": ["primary"], "multi": ["primary", "reviewer"]}


def mock_worker(name: str) -> dict:
    """Record one completed local stub call; no task or model is evaluated."""
    return {"worker": name, "event": "completed", "mode": "mock"}


def run_case(category: str, max_workers: int = 2) -> dict:
    if max_workers < 1:
        raise ValueError("max_workers must allow at least one worker")
    selected = POLICY.get(category, "single")
    reason = "category_policy" if category in POLICY else "unknown_category_fallback"
    executed = selected
    override = None
    if len(WORKERS[selected]) > max_workers:
        executed = "single"
        override = "worker_limit"
    return {
        "mode": "synthetic",
        "policy_version": POLICY_VERSION,
        "category": category,
        "selected_route": selected,
        "selection_reason": reason,
        "executed_route": executed,
        "override_reason": override,
        "worker_events": [mock_worker(name) for name in WORKERS[executed]],
    }


def check_trace(trace: dict) -> None:
    """Detect route/event mismatches in this demo's completed mock traces."""
    selected, executed = trace["selected_route"], trace["executed_route"]
    if selected not in WORKERS or executed not in WORKERS:
        raise ValueError("Unknown route")
    if selected != executed and not trace["override_reason"]:
        raise ValueError("Route change requires an override reason")
    events = trace["worker_events"]
    if [event["worker"] for event in events] != WORKERS[executed]:
        raise ValueError("Executed route does not match worker events")
    if any(event["event"] != "completed" or event["mode"] != "mock" for event in events):
        raise ValueError("Expected completed mock worker events")


def main() -> None:
    cases = [
        ("lookup", 2, "single", "single", "category_policy", None),
        ("comparison", 2, "multi", "multi", "category_policy", None),
        ("unknown", 2, "single", "single", "unknown_category_fallback", None),
        ("comparison", 1, "multi", "single", "category_policy", "worker_limit"),
    ]
    traces = []
    for category, limit, selected, executed, reason, override in cases:
        trace = run_case(category, limit)
        actual = tuple(trace[key] for key in (
            "selected_route", "executed_route", "selection_reason", "override_reason"
        ))
        if actual != (selected, executed, reason, override):
            raise RuntimeError(f"Unexpected routing result: {category}, limit={limit}")
        check_trace(trace)
        traces.append(trace)
    print(json.dumps({"synthetic_cases_checked": len(traces), "traces": traces}, indent=2))


if __name__ == "__main__":
    main()
