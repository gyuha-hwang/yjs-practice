# Yjs Collaboration Context

## Goal

- Vegas(또는 유사한 EMR/차트 시스템)에 **실시간 공동 편집 기능**을 추가하기 위한 표준 레이어를 만든다.
- 차트(스케줄, 시술 내용 등)를 여러 클라이언트에서 동시에 열었을 때:
  - 충돌 없이 수정 가능
  - 누가 어떤 차트를 보고/수정 중인지 표시
  - 기존 "차트락" 기능과 자연스럽게 연동

## Tech Stack

- Runtime: Node.js 20+
- Language: TypeScript
- Client: React (Vite 기반) + Yjs
- Realtime Sync: `y-websocket` (초기 단계), 추후 커스텀 서버/Redis/DB 연동 예정
- Protocol: WebSocket 기반, 인증은 JWT/세션 시스템과 연동 예정

## Document Model

### 1. Document ID 규칙

- 환자 차트 단위로 도큐먼트를 구분한다.
- 기본 규칙(예시):

  - `chart:{ORGID}:{CUSTOMERID}:{SCHEDULEID}`

  예:
  - `chart:h00026:12345:98765`

- 에이전트는 새로운 기능을 설계할 때 **위 규칙을 따르거나, 확장하더라도 이 규칙을 기반으로** 확장한다.

### 2. Y.Doc 구조 (초기 버전)

- 한 Y.Doc 안에 다음과 같은 구조를 사용한다:

  - `Y.Text("content")`  
    - 차트의 주요 텍스트(메모, 상담 내용, 시술 기록 등)
  - `Y.Map("meta")`  
    - `orgId`: string
    - `customerId`: string
    - `scheduleId`: string
    - `updatedAt`: number (unix timestamp, ms)
  - `Y.Map("flags")`
    - `readOnly`: boolean
    - `lockedBy`: string | null (직원 ID)
    - `lockReason`: string | null

- 나중에 구조가 커져도, **최상위 루트에는 의미 있는 이름의 Y.Text/Y.Map만 둔다.**

## Awareness (Presence)

- Awareness는 "누가 이 문서를 보고 있는지 / 커서 위치가 어디인지" 표현한다.
- 기본 필드 예시:

  ```ts
  interface UserAwareness {
    userId: string;
    displayName: string;
    role: "doctor" | "assistant" | "esth" | "admin" | "unknown";
    color: string; // UI 하이라이트 색
    cursor?: {
      from: number;
      to: number;
    };
  }