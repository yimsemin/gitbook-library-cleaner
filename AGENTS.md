# AGENTS.md

## 프로젝트

- **의도**: GitBook 스페이스의 Library에서 검사 범위 안에 참조가 없는 이미지를 찾아, 승인받은 파일만 Change Request 안에서 삭제하고 검증하는 에이전트 스킬. 사용자 안내는 [README.md](README.md), 검사 범위와 실행 절차는 [skill/SKILL.md](skill/SKILL.md).
- **사용자**: 에이전트에게 정리를 맡기는 GitBook 편집자. 다른 사람에게 배포한다. 지원 우선순위는 Codex이며, 안 되면 Claude. ChatGPT Work는 지원 대상이 아니다.
- **성공 기준**: 사용 중인 이미지를 하나도 지우지 않고 미사용 이미지를 정리하며, 사용자는 추가 로그인을 최소한으로 한다.
- **하지 않을 것**: Change Request 병합, 승인 없는 삭제, 이미지가 아닌 파일의 삭제, Playwright 같은 별도 브라우저 자동화 의존성.

## 사용자 설치 요청을 받았을 때

1. 사용자가 지정한 빈 폴더에 저장소를 받는다. 현재 폴더가 대상이면 `git clone https://github.com/yimsemin/gitbook-library-cleaner .`로 복제한 뒤 이 파일을 읽는다. 이미 이 저장소가 열려 있으면 그 폴더를 사용한다. 다른 파일이 있는 폴더에 덮어쓰지 않는다.
2. 저장소 루트의 `.agents/skills/gitbook-library-cleaner`(Codex) 또는 `.claude/skills/gitbook-library-cleaner`(Claude Code)가 같은 저장소의 `skill/`을 가리키도록 링크를 만든다. Windows에서는 junction, macOS·Linux에서는 디렉터리 심볼릭 링크를 사용한다. 올바른 기존 링크는 재사용한다. 사용자 전역 스킬 폴더는 건드리지 않는다.
3. `skill/package.json`의 `engines`에 맞는 Node.js 환경에서 `skill/`을 작업 폴더로 `npm ci`를 실행한다. 설치가 끝나면 링크에서 `SKILL.md`를 읽을 수 있는지와 `skill/node_modules/@gitbook/cli/cli.js`가 있는지 확인한다. 설치 요청만 받았다면 GitBook 로그인이나 검사를 시작하지 않는다.
4. 사용자는 같은 폴더에서 검사 요청을 이어간다. 그 요청을 받았는데 스킬이 목록에 보이지 않으면 현재 저장소의 [skill/SKILL.md](skill/SKILL.md)를 직접 읽고 실행한다. 사용자가 스킬 목록에서도 선택하려면 같은 폴더에서 새 채팅을 열고, 그래도 보이지 않으면 앱을 다시 시작하도록 안내한다.

## 개발과 검증

- `skill` 폴더가 배포 단위다. 테스트는 `skill/`에서 `npm test`로 실행한다.
- 사용자는 저장소의 최신본을 복제해 설치하므로 버전별 릴리스를 발행하지 않는다.
- Node.js 버전은 `.node-version`을 따른다. 배포 대상이 지원해야 하는 최소 버전은 `skill/package.json`의 `engines`다.
- 판정 로직(`skill/scripts/lib.mjs`)이나 삭제 스크립트를 바꾸면 테스트에 더해 [docs/maintenance.md](docs/maintenance.md)의 확인을 따른다.
- 실제 스페이스의 삭제는 사용자가 대상 목록을 승인한 뒤에만 한다.
- `gblc-reports/`는 실제 문서에서 나온 결과다. 커밋하거나 배포본에 넣지 않는다.
- 스킬을 시험할 때도 위 설치 절차를 쓴다. 로컬에서 만든 스킬 링크는 커밋하지 않는다.

## 작업 방식

- 커밋과 PR 제목은 한국어 작성을 권장한다.

### 사용자 문구

한국어 CLI 출력·오류 안내와 에이전트에게 보내는 문구에 적용한다. 개발자용 로그·진단 문구, 테스트, 에이전트 지침 파일은 제외한다.

- 한 개념에는 한 단어를 쓰고, 한 단어는 한 뜻으로 쓴다. 혼동된 용어만 `docs/`의 용어집 한 곳에 정리한다. 버튼·메뉴·명령은 실제 이름을 인용하고, 에이전트용 문구는 받는 에이전트에 맞는 언어로 쓴다.
- 분기·재시도·화면 선택은 표시 문구와 분리한다. 오류는 안정적인 영문 종류 코드나 종료 코드로 구분한다.
- 두 번째 언어가 있거나 추가가 확정되면 사용자 문구 전체를 카탈로그에 둔다. 반복 문구가 여러 곳에서 어긋난 경우에는 해당 문구만 옮긴다. 그 외에는 코드에 직접 쓴다.

<!-- ysm-baseline:start rev=2270854182 -->
## 공통 작업 규칙

이 구역은 [`ysm-skills` 프로젝트 적용 표준](https://github.com/yimsemin/ysm-skills/blob/main/baseline/project-standard.md)에 따라 갱신한다. 프로젝트 고유 규칙과 채택한 [조건부 기준](https://github.com/yimsemin/ysm-skills/blob/main/baseline/conditional-rules.md)은 관리 구역 밖에 둔다.

- Git 훅은 `core.hooksPath=.githooks`로 활성화한다. 커밋 메시지와 PR 제목·본문에는 기여자와 봇 모두 AI 표식·트레일러를 넣지 않는다. PR이 필요한 보호 브랜치에서는 GitHub 기여 검사를 필수로 둔다.
- 저장소 내부 작업 브랜치는 `feat/`, `fix/`, `docs/`, `chore/`, `ci/` 뒤에 kebab-case를 권장한다. 커밋·PR 제목은 `<type>(<선택 scope>): <요약>` 형식을 따른다.
- `main`과 `develop`은 PR로 갱신한다. `main`의 첫 커밋과 쓰기 권한자가 한 명인 저장소의 직행 선언은 예외다. 보호 브랜치와 태그의 강제 변경은 팀의 승인과 [표준에 명시된 보호 절차](https://github.com/yimsemin/ysm-skills/blob/main/baseline/project-standard.md#git-예외와-프로젝트별-설정)를 따른다.
- Dependabot이 지원하는 의존성 또는 외부 GitHub Actions를 실제로 사용하는 활성 저장소에는 Dependabot을 설정한다. Dependabot PR은 유지관리자가 검토 후 승인해 병합하고 작업 브랜치를 정리한다. 자동 병합은 금지한다.
- 프로젝트 전용 의존성, 가상환경, 캐시와 생성물을 프로젝트 폴더에 둔다. 폴더를 삭제하면 프로젝트 전용 설치물과 파일도 함께 삭제되는 구성을 유지한다.
- 비밀값과 개인·운영 데이터는 Git에 넣지 않는다. GitHub Actions는 기본 읽기 권한을 쓰고 필요한 작업에만 쓰기 권한을 준다. 포크 PR에 시크릿을 노출하지 않는다.
<!-- ysm-baseline:end -->
