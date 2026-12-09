# Notion 연동 설정

GitHub 저장소의 Settings → Secrets and variables → Actions에 두 Secret을 등록합니다. 개인 Notion 페이지 주소와 설정값은 공개 저장소에 올리지 않습니다.

- `NOTION_TOKEN`: 스터디 페이지에 접근할 수 있는 Notion API 토큰. 콘텐츠 읽기, 추가, 수정 권한이 필요합니다.
- `NOTION_SYNC_CONFIG`: 아래 형식의 JSON. ID는 각자 사용하는 Notion 데이터 소스, 사용자, 잔디 페이지의 값으로 바꿉니다. `members`의 키는 GitHub 풀이 폴더 이름입니다.

```json
{
  "dataSources": {
    "programming": "프로그래밍 데이터 소스 UUID",
    "sql": "SQL 데이터 소스 UUID"
  },
  "grassPageId": "전체 잔디 페이지 UUID",
  "members": {
    "github-folder-name": {
      "notionUserId": "Notion 사용자 UUID",
      "grassPageId": "참여자 잔디 페이지 UUID"
    }
  }
}
```

Notion 연결에 두 데이터베이스와 잔디 페이지의 접근 권한을 줍니다. 기존 속성 `문제 이름`, `링크`, `출처`, `난이도`, `날짜`, `참여자`, `잔디 집계`, `참여자 잔디`를 사용합니다. `링크`에 같은 문제를 가리키는 페이지가 둘 있으면 어느 쪽도 임의로 고르지 않고 멈춥니다.

main에 풀이가 올라오면 등록한 참여자의 전체 풀이를 확인합니다. 실행 중 새 업로드가 들어와도 취소하지 않고, 다음 실행에서 최신 main을 읽습니다. 처리한 문제도 다시 비교하므로 누락된 풀이를 복구할 수 있습니다. 원문 코드는 실행하지 않습니다.

처음 가져오거나 실패한 작업을 다시 실행할 때는 Actions → Sync solutions to Notion → Run workflow를 사용합니다. `저장하지 않고 반영할 내용만 확인`을 켜면 Notion을 수정하지 않고 대상과 접근 권한만 확인합니다.

문제는 링크로 찾습니다. 기존 페이지의 수동 기록을 바꾸지 않고 `GitHub 최신 풀이 (저장소, 참여자)` 토글만 추가하거나 갱신합니다. 이 토글에 따로 설명을 넣으면 자동 갱신이 멈추므로, 메모는 토글 밖에 작성하세요. 새 문제에는 제목, 링크, 난이도, 제출 날짜, 참여자와 잔디 관계를 채웁니다.

테스트는 `node --test`로 실행합니다. 실제 Notion 쓰기는 main의 동기화 작업에서만 실행하며, PR 검사에는 Secret을 전달하지 않습니다.
