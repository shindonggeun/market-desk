---
name: issue
description: Market Desk 기능 또는 버그 이슈의 범위, 선행 작업, 담당자와 라벨을 정리해 게시한다.
---

# Issue

[Git 워크플로](../../../docs/git-workflow.md)와 [.github/ISSUE_TEMPLATE](../../../.github/ISSUE_TEMPLATE)를 읽는다.

1. 열린 이슈와 닫힌 이슈를 검색한다. 화면·기능 단위로 나누고 BE/FE 선행 이슈를 먼저 등록한다.
2. 제목은 `[BE|FE|INFRA|DOCS] type: 한국어 요약`으로 작성한다. 담당자는 `shindonggeun`이다.
3. `backend`, `frontend`, `infra` 중 적용 영역과 `enhancement`, `bug`, `documentation` 중 해당 타입을 지정한다. 인증·세션·브로커 키 작업에는 `security`를 추가한다.
4. 실제 템플릿의 제목과 순서대로 작성하고 자료 범위, 기준 시각, 오류 상태 및 검증할 조건을 적는다. 선행 이슈는 실제 번호로 연결한다.
5. UTF-8 본문 파일에 대해 `python -X utf8 scripts/check_github_template.py issue-feature <파일>` 또는 `issue-bug`를 실행한다.
6. 검사한 파일을 `gh issue create --assignee shindonggeun --label <라벨> --body-file <파일>`에 넘긴다. 갱신은 검증 후 `gh issue edit <번호> --body-file <파일>`을 사용한다. 이슈 URL과 의존성을 보고한다.
