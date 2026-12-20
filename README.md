**English** · [한국어](README.ko.md)

# Sihun Wang | AI Agent Engineer Portfolio

Bilingual portfolio website for Sihun Wang, focused on AI Agent development, Agentic RAG, Tool Routing, LLM Evaluation, HITL validation, and data pipelines.

Live site: https://sihunwang-skala.github.io/sihunwang-portfolio/

## Featured case study

[Health Agent: personalized health coaching](https://sihunwang-skala.github.io/sihunwang-portfolio/health-agent/) documents the agent workflow and evaluation. The case study compares four Agent and RAG configurations under the same conditions.

## Case study standard

Portfolio case studies follow the [Case Study Evidence Standard](docs/CASE_STUDY_EVIDENCE_STANDARD.md). Each case study separates the problem, personal contribution, system design, evaluation evidence, and limitations so that public claims remain reviewable.

## Agent engineering research notes

[Evaluating Code-Graph Context for Coding Agents](docs/AGENT_CODEBASE_CONTEXT_EVALUATION.md) records a reproducible protocol for comparing code-graph MCP retrieval with baseline repository search. It distinguishes Google's published SpannerCG benchmark claims from measurements that still need to be run in this portfolio.

## Local preview

From the repository root, start a local static server:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/` for the portfolio and `http://localhost:8000/health-agent/` for the Health Agent case study. The case study's report is available at `http://localhost:8000/health-agent/report.pdf`. Stop the server with `Ctrl+C`.

## Preview validation

Run the smoke check from the repository root with Python 3; no third-party packages are required:

```bash
python3 scripts/check_preview.py
```

The script starts a temporary server on a loopback port and checks HTTP 200 and the expected media type for seven routes: `/`, `/resume/`, `/resume-viewer.js`, `/assets/Resume_Sihun_Wang.pdf`, `/assets/Resume_Sihun_Wang_KO.pdf`, `/health-agent/`, and `/health-agent/report.pdf`. For the viewer script, both `text/javascript` and `application/javascript` media types are accepted. This checks asset availability, not JavaScript execution. It verifies all three PDF signatures, including both English and Korean resumes. A successful run prints seven `PASS` lines and exits with status 0. It exits with an error if a required file or response is invalid, then shuts down the server.

[Local preview smoke check](.github/workflows/preview.yml) runs the same command on pushes to `main`, pull requests, and manual dispatches. Passing this check confirms these local routes only; browser JavaScript, visual layout, external services, and report contents require separate review.

The check also resolves static PDF links in `resume/index.html` using its `<base href>` and requires each target to be a local PDF route covered above. Query strings and fragments do not change the file path. Links generated or changed by JavaScript still require a browser check.

It also requires both `index.html` and `resume/index.html` to reference the local `/resume-viewer.js`, resolving relative script URLs against each page and its first `<base href>`. A missing, mistyped, or external viewer reference fails even when the script file itself exists. This does not execute the viewer.

## Different views across devices

Use this order to distinguish deployment, layout, saved preferences, and caching:

1. Open the same full URL on both devices, including the path and query string. Compare the intended commit with the commit of the latest successful **pages build and deployment** run in this repository's Actions tab; a push or a passing smoke check alone does not confirm deployment.
2. Compare viewport width and input type. The resume's custom desktop zoom requires a width of at least 821px and a fine pointer; mobile uses native browser pinch. Different controls at those sizes do not by themselves indicate an old version.
3. Match the language and theme settings. `app.js` saves `portfolio-language` and `portfolio-theme` in each browser's local storage; theme also falls back to the device's color-scheme preference. A fresh browser can therefore differ from an existing browser on the same deployed version.
4. If the version still differs, use the browser's Network panel with cache disabled, reload, and compare the HTML and script URLs with the deployed commit. Record the URL, commit, browser, viewport, settings, and response headers before attributing the difference to cache. A hard reload does not reset saved language or theme.

This is a diagnostic procedure, not confirmation that a reported device-specific issue has been reproduced or fixed.

## Resume download privacy

The resume-download flow and its limited data handling are described in the [Privacy Notice](PRIVACY.md).

The static site files are kept in the repository root for simple deployment.
