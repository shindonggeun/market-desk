# Market Desk · 마켓 데스크

주요 지수와 관심 종목의 가격, 주말·휴장 흐름, 국내 투자자 순매수를 확인하는 읽기 전용 시장 화면입니다. 초기 버전은 고정 시각의 가짜 데이터로 실행합니다.

## 로컬 실행

Node.js 24 LTS, npm, Python 3.13을 사용하는 것이 기본입니다. 실제 버전은 [npm 잠금 파일](frontend/package-lock.json)과 [Python 잠금 파일](backend/uv.lock)에 기록합니다.

첫 번째 터미널에서 API를 실행합니다.

```bash
cd backend
python -m pip install --user uv==0.14.0
python -m uv sync --locked
```

PowerShell에서는 `Copy-Item ../.env.example .env`, Bash에서는 `cp ../.env.example .env`로 로컬 설정을 만든 뒤 실행합니다.

```bash
python -m uv run --locked --env-file .env uvicorn market_api:app --host 127.0.0.1 --port 8001
```

저장소 루트에서 연 두 번째 터미널에서 프론트를 실행합니다.

```bash
cd frontend
npm ci
npm run dev
```

[화면](http://127.0.0.1:5174)에서 가격·주말·수급을 확인합니다. Vite는 `/api`를 [백엔드](http://127.0.0.1:8001/api/health)로 프록시합니다.

| 변수 | 설정 |
| --- | --- |
| `MARKET_DESK_MODE` | 백엔드의 `demo` 설정을 명시하면 모의 시장 API와 OpenAPI 문서를 엽니다. 기본 상태에서는 시장 API가 503을 반환합니다. |
| `VITE_API_PROXY_TARGET` | 기본값은 `http://127.0.0.1:8001`입니다. 포트 변경 시 `frontend/.env`에서 설정합니다. |

SOXX는 주말 추정, 다른 주말 대상은 자료 없음으로 표시됩니다. 수급은 2026-12-21 요청의 잠정값과 2026-12-18 요청의 확정값을 제공하며 모의 KOSDAQ 당일 응답에 공표한 0을 포함합니다. 화면 기준 시각은 KST입니다.

## 테스트

저장소 루트에서 지침·템플릿을 검사합니다.

```bash
python -X utf8 scripts/sync-agent-skills.py
python -X utf8 -m unittest discover -s scripts
```

`backend/`에서 `python -m uv run --locked ruff check .`와 `python -m uv run --locked pytest`를 실행합니다. `frontend/`에서는 다음 명령을 실행합니다. Playwright가 5174와 8001에서 두 서버를 기동하므로 미리 띄운 서버가 있으면 먼저 종료합니다.

```bash
npm run typecheck
npm run build
npx playwright install chromium
npm run test:smoke
```

[Git 워크플로](docs/git-workflow.md) · [데이터 계약과 승인 범위](docs/market-data.md) · [운영 배포 준비 이슈 #8](https://github.com/shindonggeun/market-desk/issues/8)

실행 조건은 [Vite 시작 가이드](https://vite.dev/guide/), [FastAPI 테스트](https://fastapi.tiangolo.com/tutorial/testing/), [uv 잠금·동기화](https://docs.astral.sh/uv/concepts/projects/sync/), [Playwright CI](https://playwright.dev/docs/ci), [Lightweight Charts](https://tradingview.github.io/lightweight-charts/) 문서를 참고했습니다.
