## Yjs Chart Collaboration (Prototype)

이 프로젝트는 `docs/yjs-collab-context.md`의 규칙을 따르는 "의무기록(차트) 텍스트 협업 에디터" 예제입니다.

### Tech
- React + Vite + TypeScript
- Yjs + y-websocket

### Document ID
- 형식: `chart:{ORGID}:{CUSTOMERID}:{SCHEDULEID}`
- 예: `chart:h00026:12345:98765`

### Y.Doc 구조
- `Y.Text("content")`
- `Y.Map("meta")`: `orgId`, `customerId`, `scheduleId`, `updatedAt`
- `Y.Map("flags")`: `readOnly`, `lockedBy`, `lockReason`

### 환경변수
- `VITE_YJS_WS_URL`: WebSocket Provider URL (기본값: `ws://localhost:1234`)
- `.env`를 만들기 어렵다면 `ENV.sample` 내용을 참고해 값을 설정 후 Vite dev 서버 실행 시 전달하세요.

### 설치 및 실행
1) 의존성 설치
```bash
npm i
```

2) y-websocket 서버 실행(로컬)
```bash
npm run server
```

3) 프런트엔드 실행
```bash
# 필요 시 URL 지정: VITE_YJS_WS_URL=ws://localhost:1234 npm run dev
npm run dev
```

브라우저에서 `http://localhost:5173` 접속 후, 다른 브라우저 탭/기기에서 동일한 주소를 열면 협업을 확인할 수 있습니다.

### 주요 기능
- Y.Text로 텍스트(차트 내용) 공동편집
- Awareness로 현재 접속자 목록 표시, 로컬 커서 범위 공유
- 연결 상태 배너로 연결/재연결/오류 상태 표시



