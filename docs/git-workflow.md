# Git 워크플로

이슈 → 작업 브랜치 또는 워크트리 → `develop` 대상 PR → CI → Rebase and merge → 이슈·로컬 정리.

## 이슈

- 제목 형식은 `[영역] type: 한국어 요약`이다. 영역은 BE·FE·INFRA·DOCS다.
- 담당자는 `shindonggeun`이다. 영역에는 `backend`·`frontend`·`infra`, 타입에는 `enhancement`·`bug`·`documentation`을 사용한다. 인증·세션·브로커 키 작업에는 `security`를 추가한다.
- 화면·기능 단위로 나눈다. FE에서 사용하는 API 등 선행 이슈를 먼저 만들고 실제 번호를 연결한다.
- `python -X utf8 scripts/check_github_template.py issue-feature <본문>` 또는 `issue-bug`로 검사한다. 게시와 갱신에는 검사한 UTF-8 파일을 `--body-file`로 넘긴다.

## 브랜치와 커밋

```bash
git fetch origin
git switch --no-track -c feat/be/2-price-overview origin/develop
# 별도 작업 공간이 필요한 경우 위 switch 대신 실행
git worktree add --no-track -b feat/be/2-price-overview ../market-desk-wt/2-price-overview origin/develop
```

- 브랜치 형식은 `<type>/<영역>/<번호>-<영문-kebab>`이다.
- 정확한 파일만 스테이징한다. `git diff --cached`로 검토하고 `git commit -F <UTF-8 메시지 파일>`로 커밋한다.
- 커밋 제목은 `[영역] type: 한국어 요약 (#번호)`이다. 본문에는 변경 동작과 검증을 한국어로 적고 AI를 사용했다면 실제 도구의 공동 작성자 트레일러를 남긴다. Codex는 `Co-Authored-By: Codex <noreply@openai.com>`을 사용한다.
- `git log -1 --format=%B`로 제목·본문·트레일러를 확인한다. 작업 브랜치는 필요할 때 `origin/develop`에 rebase하고 자신이 사용 중인 브랜치만 갱신한다.

## PR과 머지

- `develop`을 베이스로 한다. 일반 PR은 30파일 이내이며 30파일 또는 1,000줄을 넘으면 이유를 적는다.
- 실제 검증과 실패·미실행 항목, 배포 준비 사항을 기록한다. `Issue Number: #번호`를 연결하고 `python -X utf8 scripts/check_github_template.py pr <본문> --issue <번호>`로 검사한다.
- 검사한 UTF-8 파일을 `gh pr create` 또는 `gh pr edit`의 `--body-file`에 넘긴다. 이슈와 같은 제목을 사용하고 담당자와 변경 영역 라벨을 적용한다.
- 승인 후 CI가 통과하면 PR의 base가 `develop`이고 head가 해당 작업 브랜치인지 확인한 뒤 Rebase and merge 한다. GitHub는 머지된 PR의 작업 브랜치를 자동으로 정리한다. 머지된 변경이 `origin/develop`에 들어갔는지 확인하고 이슈 체크리스트를 갱신한다. 완료된 이슈만 닫으며 완료된 깨끗한 로컬 브랜치·워크트리만 정리한다.

## 기본 브랜치 갱신

`main`은 GitHub 기본 브랜치다. 승인된 `develop` SHA를 확인한 뒤 기본 브랜치를 fast-forward 한다.

```bash
git fetch origin
git merge-base --is-ancestor origin/main <승인된-develop-SHA>
git merge-base --is-ancestor <승인된-develop-SHA> origin/develop
# 위 두 확인이 모두 성공했을 때 실행
git push origin <승인된-develop-SHA>:refs/heads/main
```

운영 배포 준비는 [#8](https://github.com/shindonggeun/market-desk/issues/8)에서 추적한다.
