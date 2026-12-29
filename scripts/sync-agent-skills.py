"""Generate or check Market Desk agent instructions from the Claude sources."""

import argparse
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
NOTICE = "<!-- scripts/sync-agent-skills.py가 생성합니다. Claude 원본을 수정하세요. -->"
CALLS = re.compile(r"(?<![\w./])/(issue-start|issue|pr)(?![\w/.-])")


def adapt(markdown):
    return CALLS.sub(lambda match: "$" + match[1], markdown)


def expected_files():
    claude = (ROOT / "CLAUDE.md").read_text(encoding="utf-8").split("\n", 1)[1].strip()
    yield ROOT / "AGENTS.md", f"# AGENTS.md\n\n{NOTICE}\n\n{adapt(claude)}\n"
    yield ROOT / "GEMINI.md", (
        f"# GEMINI.md\n\n{NOTICE}\n\n"
        "공통 지침은 [AGENTS.md](AGENTS.md)를 읽으세요. "
        "이슈·착수·PR 절차는 [.agents/skills/](.agents/skills/)를 사용합니다.\n"
    )
    for source in sorted((ROOT / ".claude" / "skills").glob("*/SKILL.md")):
        original = source.read_text(encoding="utf-8")
        target = ROOT / ".agents" / "skills" / source.parent.name / source.name
        yield target, adapt(original).rstrip() + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    expected = dict(expected_files())
    stale = []
    for path, content in expected.items():
        if args.write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding="utf-8", newline="\n")
        elif not path.is_file() or path.read_text(encoding="utf-8") != content:
            stale.append(path)

    stale.extend(
        path for path in sorted((ROOT / ".agents" / "skills").glob("*/SKILL.md"))
        if path not in expected
    )
    for path in stale:
        print(f"동기화 확인 필요: {path.relative_to(ROOT)}")
    if not stale:
        print("에이전트 지침 동기화 완료")
    return int(bool(stale))


if __name__ == "__main__":
    raise SystemExit(main())
