# AGENTS.md

<!-- scripts/sync-agent-skills.py가 생성합니다. Claude 원본을 수정하세요. -->

Market Desk(마켓 데스크)는 시세·주말 추정·국내 투자자 수급을 읽는 화면이다. 작업 흐름은 [Git 워크플로](docs/git-workflow.md), 데이터 계약과 승인 범위는 [데이터 계약](docs/market-data.md)을 따른다.

## 개발과 검증

- 로컬 실행 명령과 환경 변수는 [README](README.md)에 있다. 프론트는 5174, 백엔드는 8001이다.
- 외부 계정 없이 고정 시나리오를 사용한다. 실제 원천은 권한, 표시, 비용, 보존 범위와 시각을 승인한 뒤 연결한다.
- 백엔드는 `python -m uv run --locked ruff check .`와 `python -m uv run --locked pytest`로 확인한다.
- 프론트는 `npm run typecheck`, `npm run build`, `npm run test:smoke`로 확인한다. 브라우저 스모크는 1440px와 390px를 검사한다.
- 정본은 이 파일과 `.claude/skills/`다. 변경 후 `python -X utf8 scripts/sync-agent-skills.py --write`로 `AGENTS.md`, `GEMINI.md`, `.agents/skills/`를 생성한다. 인자 없이 실행하면 생성본을 검사한다.

## 작업 규칙

- /issue에서 작업을 이슈로 나눈다. /issue-start에서 중복 브랜치와 소유권을 확인하고 작업 브랜치나 워크트리를 만든다. 검증 후 /pr로 `develop` 대상 PR을 준비한다.
- 원천 시각과 관측 시각, 집계 범위와 단위를 함께 남긴다. 공표된 0은 수치, 자료 없음과 지연 미확인은 별도 상태다.
- 추정 구간에는 기준 종가, 대체 상품과 통화, 산식, 적용 시각을 표시한다. 정규장 공식값을 판단 기준으로 사용한다.
- 운영 데이터는 승인된 세션이나 접근 제어를 적용한 뒤 연다. 키, 계좌 정보, 토큰, 실제 운영 설정 값은 GitHub에 기록하지 않는다.
- 작업 문서, 이슈, PR, 커밋 요약과 본문은 한국어로 쓴다. 명령과 식별자는 원문을 유지한다.
