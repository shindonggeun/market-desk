---
name: issue-start
description: Market Desk 이슈의 선행 조건과 작업 소유권을 확인하고 develop에서 작업을 시작한다.
---

# Issue Start

[Git 워크플로](../../../docs/git-workflow.md)를 읽는다.

1. `gh issue view <번호>`로 상태, 내용, 담당자, 선행 이슈를 확인한다.
2. `git status --short --branch`, `git worktree list`, 원격 브랜치와 열린 PR을 대조한다. 기존 변경이 있는 작업 트리와 다른 사람의 브랜치를 보존한다.
3. `git fetch origin` 뒤 `origin/develop`에서 `<type>/<영역>/<이슈번호>-<영문-kebab>` 브랜치를 만든다. 현재 경로를 공유하거나 수정 중이면 별도 워크트리를 사용한다.
4. 합의된 완료 조건과 로컬 검증을 기준으로 작업한다. PR 준비는 /pr을 따른다.
