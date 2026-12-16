"""Synthetic routing trace demo. Standard library only; no model or API calls.

Worker events below come from local mock functions, not a production agent.
The policy is illustrative and has no benchmark-backed quality claim.
"""

import json


POLICY_VERSION = "synthetic-v1"
POLICY = {"lookup": "single", "comparison": "multi"}
WORKERS = {"single": ["primary"], "multi": ["primary", "reviewer"]}


def mock_worker(name: str, fail_worker: str = "") -> dict:
    """Run a local stub with optional failure; no task or model is evaluated."""
    if name == fail_worker:
        raise RuntimeError("synthetic_worker_failure")
    return {"worker": name, "event": "completed", "mode": "mock"}


def run_case(category: str, max_workers: int = 2, fail_worker: str = "") -> dict:
    if max_workers < 1:
        raise ValueError("max_workers must allow at least one worker")
    selected = POLICY.get(category, "single")
    reason = "category_policy" if category in POLICY else "unknown_category_fallback"
    executed = selected
    override = None
    if len(WORKERS[selected]) > max_workers:
        executed = "single"
        override = "worker_limit"
    if fail_worker and fail_worker not in WORKERS[executed]:
        raise ValueError("Failure target must belong to the executed route")
    events = []
    status = "completed"
    for name in WORKERS[executed]:
        try:
            events.append(mock_worker(name, fail_worker))
        except RuntimeError:
            status = "partial" if events else "failed"
            events.append({"worker": name, "event": "failed", "mode": "mock",
                           "error_code": "synthetic_worker_failure"})
            break
    return {
        "mode": "synthetic",
        "policy_version": POLICY_VERSION,
        "category": category,
        "selected_route": selected,
        "selection_reason": reason,
        "executed_route": executed,
        "override_reason": override,
        "status": status,
        "worker_events": events,
    }


def check_trace(trace: dict) -> None:
    """Check completed or fail-fast mock traces, including partial execution."""
    selected, executed = trace["selected_route"], trace["executed_route"]
    if selected not in WORKERS or executed not in WORKERS:
        raise ValueError("Unknown route")
    if selected != executed and not trace["override_reason"]:
        raise ValueError("Route change requires an override reason")
    events = trace["worker_events"]
    names = [event["worker"] for event in events]
    if not events or names != WORKERS[executed][:len(events)]:
        raise ValueError("Executed route does not match worker events")
    if any(event["mode"] != "mock" for event in events):
        raise ValueError("Expected mock worker events")
    if events[-1]["event"] == "failed":
        expected_status = "partial" if len(events) > 1 else "failed"
        if events[-1].get("error_code") != "synthetic_worker_failure":
            raise ValueError("Missing synthetic failure code")
        completed_events = events[:-1]
    else:
        expected_status = "completed"
        completed_events = events
        if names != WORKERS[executed]:
            raise ValueError("Completed trace is missing workers")
    if trace["status"] != expected_status:
        raise ValueError("Terminal status does not match worker outcomes")
    if any(event["event"] != "completed" for event in completed_events):
        raise ValueError("Execution must stop at the first failed worker")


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
    for worker, status in (("primary", "failed"), ("reviewer", "partial")):
        trace = run_case("comparison", fail_worker=worker)
        check_trace(trace)
        if trace["status"] != status or trace["worker_events"][-1]["worker"] != worker:
            raise RuntimeError(f"Unexpected failure trace: {worker}")
        traces.append(trace)
    print(json.dumps({"synthetic_cases_checked": len(traces), "traces": traces}, indent=2))


if __name__ == "__main__":
    main()
