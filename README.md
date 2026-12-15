# GitBook 미사용 이미지 정리

GitBook의 Library에서 검사 범위 내 참조가 없는 이미지를 삭제 후보로 표시하고 개수와 용량을 알려주는 AI 에이전트 스킬입니다. 승인한 파일은 Change Request에서 삭제합니다.

<img src="docs/images/gitbook-library.png" alt="GitBook Library의 Images 목록. 이미지마다 미리보기, 파일 이름, 용량, 형식이 보인다." width="305">

## 1. 설치하기

빈 폴더를 만들고 Codex 또는 Claude Code로 엽니다. 채팅에 아래 한 줄을 보냅니다.

```text
https://github.com/yimsemin/gitbook-library-cleaner 를 지금 열어 둔 빈 폴더에 설치해 줘.
```

## 2. 삭제 후보 찾기

1. 같은 폴더에서 새 채팅을 열고 아래처럼 요청하세요. 주소는 검사할 스페이스의 `app.gitbook.com` 화면에서 복사합니다.

   ```text
   GitBook 이미지를 검사하고 삭제 후보만 알려줘. 스페이스 주소는 [복사한 주소]야.
   ```

   열린 Change Request 중 가장 최근에 생성된 항목을 검사합니다. 열린 항목이 없으면 가장 최근 초안을 사용하고, 초안도 없으면 검사만 요청한 경우에도 새 초안을 만듭니다.

2. **GitBook CLI 로그인(읽기 권한 필요)**. 에이전트가 로그인을 요청하면 브라우저에서 계정과 권한을 확인하고 승인하세요.
3. 에이전트가 안내하는 삭제 후보를 확인하세요. 전체 목록은 `candidates.tsv`에서 볼 수 있습니다.

검사는 계정이 볼 수 있는 GitBook 범위에서 이뤄집니다. GitBook 밖이나 다른 조직에서 사용 중인 이미지, 과거 버전에서만 쓰는 이미지도 후보가 될 수 있습니다.

## 3. 삭제 요청하기

1. 에이전트가 사용하는 브라우저에서 **GitBook 웹사이트에 로그인**하세요. 대상 스페이스의 편집 권한이 필요합니다.

   Codex에서 삭제하려면 **설정 → Browser → Developer mode → Enable full CDP access**를 켜세요.

2. 후보를 확인한 채팅에서 아래처럼 삭제를 요청하세요.

   **전체 삭제**

   ```text
   삭제 후보 이미지를 모두 삭제해 줘.
   ```

   **일부 삭제**

   ```text
   banner-old.png만 삭제해 줘.
   ```

   에이전트는 검사에 사용한 Change Request에서 승인한 이미지를 삭제합니다.

3. 삭제와 검증이 끝날 때까지 대상 GitBook 스페이스와 Change Request를 수정하지 마세요.
4. 검증이 통과하면 Change Request에서 변경 내용을 확인하고 직접 병합하세요.

## 스킬 제거하기

설치한 폴더를 삭제하면 스킬과 검사 보고서가 함께 지워집니다.

## 참고

- 기본 CLI 로그인은 검사에 필요한 읽기 권한 외에 쓰기·병합·게시 권한도 부여합니다. [읽기 전용 토큰으로 로그인하는 방법](skill/SKILL.md#1-준비-설치와-로그인)도 있습니다.
- Full CDP access를 켜면 Codex가 연결된 브라우저의 페이지와 데이터에 더 넓게 접근할 수 있습니다. 삭제가 끝나면 끄세요.

## 라이선스

[MIT](LICENSE)
