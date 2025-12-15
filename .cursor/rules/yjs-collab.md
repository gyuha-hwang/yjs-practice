# Rule: Yjs Collaboration Layer

## Scope
- 이 규칙은 다음 경로의 파일에 우선 적용된다:
  - `src/yjs/**`
  - `src/collab/**`
  - `src/components/collab/**`
- Yjs, CRDT, 실시간 협업 기능을 수정하거나 추가할 때 이 규칙을 따른다.

## Tech & Style

- 언어: TypeScript (strict 모드 가정)
- `any`는 정말 불가피한 경우에만 사용하고, 가능하면 제네릭 또는 유니온 타입으로 모델링한다.
- async/await 사용, Promise 체이닝은 지양.
- 함수는 가능한 한 **순수(pure) + 단일 책임**으로 작성한다.
- 주석/설명/커밋 메시지 등 사람을 위한 텍스트는 한국어 우선, 코드/타입 이름은 영어 사용.

## Yjs 사용 규칙

- `Y.Doc`는 **논리적 리소스 단위**로 사용한다.
  - 예: 환자 차트 1개 = Y.Doc 1개 (`chart:{ORGID}:{CUSTOMERID}:{SCHEDULEID}`)
- 텍스트는 `Y.Text`, 구조화 데이터는 `Y.Map` / `Y.Array`를 사용한다.
- 문자열 덩어리를 매번 통째로 삭제/삽입하지 말고, `Y.Text`의 위치 기반 연산을 우선 고려한다.
- 새 기능을 만들 때는 항상 `docs/yjs-collab-context.md`를 먼저 읽고, 거기에 정의된
  - 도큐먼트 ID 규칙
  - awareness 사용 방식
  - 락/권한 연동 방식
  을 최대한 따른다.

## WebSocket / Provider

- 기본 프로토타입에서는 `y-websocket`을 사용하되, 추후 교체 가능하도록
  - 클라이언트: `CollabClient` 같은 추상화 레이어를 두고 그 내부에서 `WebsocketProvider` 사용.
  - 서버: y-websocket을 직접 커스터마이징하더라도, 외부에 노출되는 API는 최소화.
- 하드코딩된 URL 대신 `import.meta.env`(Vite) 또는 환경변수 기반 설정을 사용한다.

## Error Handling & Logging

- 네트워크/연결 오류가 나더라도 UI가 죽지 않도록:
  - Provider 연결 상태를 표현하는 `connectionStatus`(e.g. `"connecting" | "connected" | "disconnected" | "error"`)를 구현.
  - 사용자에게 최소한의 토스트/배너 표시 정도는 가능하도록 설계.
- 로그는 `console.log`보다 프로젝트의 로거(예: `@lib/logger` 등)가 있다면 그걸 사용.

## Vegas / 차트락 관련 (추후 본격 연동 시)

- 실제 Vegas 연동 시에는:
  - "차트 수정 권한"은 JWT/세션에서 판단하고,
  - Yjs는 **동기화 + 충돌 해결 레이어**로만 사용한다.
- "차트락" 같은 도메인 개념은
  - Yjs awareness 혹은 별도의 Redis/DB 락에 매핑하되,
  - 프런트/에이전트 코드에서 **직접 DB 락 로직을 구현하지 않는다.**
- 락/권한에 대한 비즈니스 로직은 가능하면 별도의 서비스 레이어(예: `ChartLockService`)에 캡슐화하고,
  Yjs 쪽에서는 이를 소비하는 형태로 만든다.

## 테스트

- 도메인 로직(예: 도큐먼트 ID 생성, permission 체크, 데이터 변환)은
  - React 컴포넌트 밖의 순수 함수로 분리하여 테스트 가능하게 만든다.
- 단위 테스트가 필요한 경우, CUD(생성/수정/삭제)마다 최소 1개씩 시나리오를 만든다.