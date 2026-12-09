[English](README.md) · **한국어**

# 왕시훈 | AI Agent 개발자 포트폴리오

AI Agent 개발, Agentic RAG, Tool Routing, LLM 평가, HITL 검증, 데이터 파이프라인에 초점을 둔 왕시훈의 영어·한국어 이중 언어 포트폴리오 웹사이트입니다.

라이브 사이트: https://sihunwang-skala.github.io/sihunwang-portfolio/

## 대표 Case Study

[Health Agent: 개인 맞춤형 건강 코칭](https://sihunwang-skala.github.io/sihunwang-portfolio/health-agent/)에서 Agent workflow와 평가 결과를 확인할 수 있습니다. 같은 조건에서 비교한 네 가지 Agent/RAG 구조를 설명합니다.

## Case Study 기준

공개 Case Study는 [Case Study Evidence Standard](docs/CASE_STUDY_EVIDENCE_STANDARD.md)를 따릅니다. 문제, 본인 기여, 시스템 설계, 평가 근거, 한계를 구분해 공개 주장을 검토 가능하게 관리합니다.

## 로컬 미리보기

저장소 루트에서 정적 파일 서버를 실행합니다.

```bash
python3 -m http.server 8000
```

포트폴리오는 `http://localhost:8000/`, Health Agent Case Study는 `http://localhost:8000/health-agent/`에서 확인할 수 있습니다. 기술 보고서는 `http://localhost:8000/health-agent/report.pdf`에서 열립니다. 종료할 때는 `Ctrl+C`를 누릅니다.

## 미리보기 검증

저장소 루트에서 Python 3으로 smoke check를 실행합니다. 별도 패키지는 필요하지 않습니다.

```bash
python3 scripts/check_preview.py
```

스크립트는 loopback 포트에 임시 서버를 열어 `/`, `/resume/`, `/resume-viewer.js`, `/assets/Resume_Sihun_Wang.pdf`, `/assets/Resume_Sihun_Wang_KO.pdf`, `/health-agent/`, `/health-agent/report.pdf`의 일곱 경로에 대해 HTTP 200 응답과 예상 media type을 검사합니다. 뷰어 스크립트는 `text/javascript`와 `application/javascript`를 허용합니다. 이는 파일 제공 여부 검사이며 JavaScript 실행 검증은 아닙니다. 영어와 한국어 이력서를 포함한 세 PDF의 signature도 확인합니다. 성공하면 `PASS` 일곱 줄을 출력하고 종료 코드 0을 반환합니다. 필수 파일이나 응답이 올바르지 않으면 오류로 종료하며 서버를 정리합니다.

[Local preview smoke check](.github/workflows/preview.yml)는 `main` push, PR 및 수동 실행에서 같은 명령을 수행합니다. 통과 결과는 해당 로컬 경로의 응답을 확인한 것입니다. 브라우저 JavaScript, 화면 배치, 외부 서비스와 보고서 내용은 별도로 검토해야 합니다.

`resume/index.html`의 정적 PDF 링크도 `<base href>`를 기준으로 해석해 위 검사에 포함된 로컬 PDF 경로와 일치하는지 확인합니다. Query string과 fragment는 파일 경로에서 제외합니다. JavaScript로 생성하거나 변경하는 링크는 브라우저에서 별도 확인해야 합니다.

## 이력서 다운로드 개인정보 안내

이력서 다운로드 과정의 제한적 데이터 처리는 [Privacy Notice](PRIVACY.md)에 정리했습니다.

간편한 배포를 위해 정적 사이트 파일은 저장소 루트에 두었습니다.
