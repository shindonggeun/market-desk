---
name: pr
description: Market Desk 이슈에 연결된 develop 대상 PR을 템플릿에 맞춰 게시하거나 갱신한다.
---

# PR

[Git 워크플로](../../../docs/git-workflow.md)와 [PR 템플릿](../../../.github/PULL_REQUEST_TEMPLATE.md)을 읽는다.

1. 작업 브랜치의 이슈 번호와 제목을 확인한다. `origin/develop...HEAD`의 파일 목록, 커밋, 변경 줄 수를 검사한다. 30파일 또는 1,000줄을 넘으면 범위가 큰 이유를 적는다.
2. 검증 명령과 결과, 실패·미실행 항목, 운영 확인 사항을 실제 템플릿에 적는다. 해당 없는 DB 마이그레이션 항목에는 `해당 없음`을 적는다. `Issue Number: #번호`를 채운다.
3. UTF-8 파일을 `python -X utf8 scripts/check_github_template.py pr <파일> --issue <번호>`로 검사한다.
4. 작업 브랜치를 푸시한다. 열린 PR은 `gh pr edit <번호> --body-file <파일>`로 갱신한다. 새 PR은 `gh pr create --base develop --assignee shindonggeun --title "<이슈 제목>" --body-file <파일>`로 만들고 변경 영역·타입·보안 라벨을 적용한다.
5. PR URL과 검사 결과를 보고한다. 머지는 별도 승인을 받은 뒤 CI 성공을 확인해 Rebase and merge로 진행한다.
