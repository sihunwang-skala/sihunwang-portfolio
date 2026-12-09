**English** · [한국어](README.ko.md)

# Sihun Wang | AI Agent Engineer Portfolio

Bilingual portfolio website for Sihun Wang, focused on AI Agent development, Agentic RAG, Tool Routing, LLM Evaluation, HITL validation, and data pipelines.

Live site: https://sihunwang-skala.github.io/sihunwang-portfolio/

## Featured case study

[Health Agent: personalized health coaching](https://sihunwang-skala.github.io/sihunwang-portfolio/health-agent/) documents the agent workflow and evaluation. The case study compares four Agent and RAG configurations under the same conditions.

## Case study standard

Portfolio case studies follow the [Case Study Evidence Standard](docs/CASE_STUDY_EVIDENCE_STANDARD.md). Each case study separates the problem, personal contribution, system design, evaluation evidence, and limitations so that public claims remain reviewable.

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

## Resume download privacy

The resume-download flow and its limited data handling are described in the [Privacy Notice](PRIVACY.md).

The static site files are kept in the repository root for simple deployment.
