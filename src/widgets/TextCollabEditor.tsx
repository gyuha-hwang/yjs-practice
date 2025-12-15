import React from "react";
import * as Y from "yjs";
import { AwarenessAvatars } from "../components/collab/AwarenessAvatars";
import { ConnectionBanner } from "../components/collab/ConnectionBanner";
import { CursorOverlay } from "../components/collab/CursorOverlay";
import { fetchSchedule, saveConsultNote } from "../lib/schedule";
import type { EmployeeInfo } from "../types/auth";
import { CollabClient } from "../yjs/CollabClient";
import type { UserAwareness } from "../yjs/types";

const demoColors = ["#ff6b6b", "#4dabf7", "#63e6be", "#ffd43b", "#845ef7", "#e599f7"] as const;

function pick<T>(arr: readonly T[]): T {
  if (arr.length === 0) {
    throw new Error("Cannot pick from empty array");
  }
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function makeSelfAwareness(employee: EmployeeInfo): UserAwareness {
  return {
    userId: String(employee.employeeId),
    displayName: employee.userId,
    role: "unknown",
    color: pick(demoColors)
  };
}

interface TextCollabEditorProps {
  docId: string;
  employee: EmployeeInfo;
  placeholder?: string;
  initialContent?: string;
  scheduleId?: number;
  onSaveSuccess?: () => void;
}

export function TextCollabEditor(props: TextCollabEditorProps): React.JSX.Element {
  const { docId, employee, placeholder = "차트 내용을 입력하세요…", initialContent, scheduleId, onSaveSuccess } = props;
  const [isSaving, setIsSaving] = React.useState<boolean>(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = React.useState<boolean>(false);
  const [client] = React.useState(() => new CollabClient(docId, makeSelfAwareness(employee)));
  const [status, setStatus] = React.useState(client.getConnectionStatus());
  const [users, setUsers] = React.useState<UserAwareness[]>([]);
  const yTextRef = React.useRef<Y.Text>(client.doc.getText("content"));
  const [content, setContent] = React.useState<string>(yTextRef.current.toString());
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const selfAwareness = React.useMemo(() => makeSelfAwareness(employee), [employee]);
  const [updatedAt, setUpdatedAt] = React.useState<number>(
    Number(client.doc.getMap("meta").get("updatedAt") ?? Date.now())
  );
  const isInitializedRef = React.useRef<string | null>(null);
  const lastSyncedServerContentRef = React.useRef<string | null>(null);
  const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);

  // 연결 상태 구독
  React.useEffect(() => {
    return client.onConnectionStatusChange(() => setStatus(client.getConnectionStatus()));
  }, [client]);

  // Awareness 구독
  React.useEffect(() => {
    const awareness = client.provider.awareness;
    const handleChange = () => {
      const states = Array.from(awareness.getStates().values()) as UserAwareness[];
      setUsers(states);
      // 디버깅: Awareness 상태 출력
      console.log("[TextCollabEditor] Awareness 변경:", states.map(s => ({
        userId: s.userId,
        displayName: s.displayName,
        cursor: s.cursor
      })));
    };
    awareness.on("change", handleChange);
    handleChange();
    return () => {
      awareness.off("change", handleChange);
    };
  }, [client]);

  // docId가 변경되면 초기화 플래그 리셋
  React.useEffect(() => {
    isInitializedRef.current = null;
    lastSyncedServerContentRef.current = null;
  }, [docId]);

  // 서버에서 최신 CONSULTNOTE 가져와서 동기화 (scheduleId 변경 시마다 실행)
  React.useEffect(() => {
    if (!scheduleId) return;

    let isMounted = true;
    let syncTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let retryCount = 0;
    const MAX_RETRIES = 5;

    const syncFromServer = async (): Promise<void> => {
      if (!isMounted) return;

      try {
        console.log(`[TextCollabEditor] 서버에서 최신 내용 가져오기 시작 (시도 ${retryCount + 1}/${MAX_RETRIES}), scheduleId:`, scheduleId);
        const schedule = await fetchSchedule(scheduleId);
        if (!schedule || !isMounted) {
          console.log("[TextCollabEditor] 스케줄을 찾을 수 없음 또는 컴포넌트 언마운트됨");
          return;
        }

        const serverContent = schedule.CONSULTNOTE || "";
        const currentContent = yTextRef.current.toString();
        const lastSynced = lastSyncedServerContentRef.current;

        console.log("[TextCollabEditor] 동기화 비교:", {
          serverContent: serverContent.substring(0, 100) + (serverContent.length > 100 ? "..." : ""),
          currentContent: currentContent.substring(0, 100) + (currentContent.length > 100 ? "..." : ""),
          lastSynced: lastSynced ? lastSynced.substring(0, 100) + (lastSynced.length > 100 ? "..." : "") : null,
          serverLength: serverContent.length,
          currentLength: currentContent.length,
          status,
          isMounted
        });

        // 동기화 완료 후 업데이트
        if (status === "connected" && isMounted) {
          // 스케줄 선택 시마다 서버 값을 우선 적용 (서버가 진실의 원천)
          // 마지막 동기화 값과 다르거나, 아직 동기화하지 않았으면 무조건 업데이트
          const shouldUpdate = lastSynced === null || serverContent !== lastSynced;
          
          if (shouldUpdate) {
            // 현재 내용과 서버 내용이 다르면 무조건 서버 값으로 덮어쓰기
            if (serverContent !== currentContent) {
              console.log("[TextCollabEditor] 서버 내용으로 강제 업데이트 시작");
              yTextRef.current.doc?.transact(() => {
                // 현재 내용을 서버 내용으로 완전히 교체
                const current = yTextRef.current.toString();
                if (current.length > 0) {
                  yTextRef.current.delete(0, current.length);
                }
                if (serverContent.length > 0) {
                  yTextRef.current.insert(0, serverContent);
                }
                client.doc.getMap("meta").set("updatedAt", Date.now());
              });
              console.log("[TextCollabEditor] ✅ 서버에서 최신 내용 동기화 완료");
            } else {
              console.log("[TextCollabEditor] 서버 내용과 현재 내용이 동일함");
            }
            lastSyncedServerContentRef.current = serverContent;
            retryCount = 0; // 성공 시 재시도 카운트 리셋
          } else {
            console.log("[TextCollabEditor] 이미 동기화된 내용임 (서버 값과 동일)");
          }
        } else if (!isMounted) {
          console.log("[TextCollabEditor] 컴포넌트가 언마운트되어 동기화 취소");
        } else {
          console.log("[TextCollabEditor] 아직 연결되지 않음, status:", status);
          // 연결 대기 중이면 나중에 재시도
          if (status === "connecting" && retryCount < MAX_RETRIES) {
            retryCount++;
            syncTimeoutId = setTimeout(() => {
              if (isMounted) syncFromServer();
            }, 1000 * retryCount); // 지수 백오프
          } else if (retryCount >= MAX_RETRIES) {
            console.error("[TextCollabEditor] 최대 재시도 횟수 초과");
          }
        }
      } catch (error) {
        console.error("[TextCollabEditor] 서버 동기화 실패:", error);
        // 에러 발생 시 재시도
        if (retryCount < MAX_RETRIES && isMounted) {
          retryCount++;
          syncTimeoutId = setTimeout(() => {
            if (isMounted) syncFromServer();
          }, 1000 * retryCount);
        }
      }
    };

    // 즉시 실행 (연결 상태와 무관하게 서버에서 값을 가져옴)
    syncFromServer();

    // 연결 완료 후에도 한 번 더 확인
    if (status === "connected") {
      syncTimeoutId = setTimeout(() => {
        if (isMounted) syncFromServer();
      }, 1000);
    }

    return () => {
      isMounted = false;
      if (syncTimeoutId) clearTimeout(syncTimeoutId);
    };
  }, [scheduleId, status, client]);

  // 초기 콘텐츠 설정 (동기화 완료 후, 해당 docId에 대해 아직 초기화하지 않았을 때만)
  // 주의: 서버 동기화가 우선이므로, 서버 동기화가 완료된 후에만 실행
  React.useEffect(() => {
    if (!initialContent || isInitializedRef.current === docId) return;
    // 서버 동기화가 아직 완료되지 않았으면 초기화하지 않음
    if (lastSyncedServerContentRef.current === null) return;

    const initializeContent = () => {
      const currentContent = yTextRef.current.toString();
      // 동기화가 완료되고 내용이 비어있고, 서버 동기화가 완료된 경우에만 초기값 설정
      if (status === "connected" && currentContent === "" && initialContent.trim() !== "") {
        yTextRef.current.doc?.transact(() => {
          yTextRef.current.insert(0, initialContent);
          client.doc.getMap("meta").set("updatedAt", Date.now());
        });
        isInitializedRef.current = docId;
        lastSyncedServerContentRef.current = initialContent;
        console.log("[TextCollabEditor] 초기 콘텐츠 설정 완료");
      }
    };

    // 상태가 "connected"가 되면 초기화 시도
    if (status === "connected") {
      // 약간의 지연을 두어 동기화가 완전히 완료되도록 함
      const timeoutId = setTimeout(initializeContent, 100);
      return () => clearTimeout(timeoutId);
    }
  }, [status, initialContent, docId, client]);

  // Y.Text 변경 구독 -> React 상태 반영
  React.useEffect(() => {
    const handleText = () => {
      const currentContent = yTextRef.current.toString();
      setContent(currentContent);
      
      // 동기화 완료 후 내용이 비어있고 초기값이 있고, 아직 초기화하지 않았으면 설정
      if (
        isInitializedRef.current !== docId &&
        status === "connected" &&
        currentContent === "" &&
        initialContent &&
        initialContent.trim() !== ""
      ) {
        yTextRef.current.doc?.transact(() => {
          yTextRef.current.insert(0, initialContent);
          client.doc.getMap("meta").set("updatedAt", Date.now());
        });
        isInitializedRef.current = docId;
      }
    };
    yTextRef.current.observe(handleText);
    const metaMap = client.doc.getMap("meta");
    const handleMeta = () => setUpdatedAt(Number(metaMap.get("updatedAt") ?? Date.now()));
    metaMap.observe(handleMeta);
    return () => {
      yTextRef.current.unobserve(handleText);
      metaMap.unobserve(handleMeta);
    };
  }, [client, initialContent, docId, status]);

  const updateUpdatedAt = React.useCallback(() => {
    client.doc.getMap("meta").set("updatedAt", Date.now());
  }, [client]);

  // 서버에서 최신 값 가져오기 (수동 새로고침)
  const handleRefresh = React.useCallback(async () => {
    if (!scheduleId) return;

    setIsRefreshing(true);
    try {
      console.log("[TextCollabEditor] 수동 새로고침 시작, scheduleId:", scheduleId);
      const schedule = await fetchSchedule(scheduleId);
      if (!schedule) {
        console.log("[TextCollabEditor] 스케줄을 찾을 수 없음");
        return;
      }

      const serverContent = schedule.CONSULTNOTE || "";
      const currentContent = yTextRef.current.toString();

      console.log("[TextCollabEditor] 새로고침 비교:", {
        serverContent: serverContent.substring(0, 100) + (serverContent.length > 100 ? "..." : ""),
        currentContent: currentContent.substring(0, 100) + (currentContent.length > 100 ? "..." : ""),
        serverLength: serverContent.length,
        currentLength: currentContent.length
      });

      // 서버 내용과 현재 내용이 다르면 업데이트
      if (serverContent !== currentContent) {
        console.log("[TextCollabEditor] 서버 내용으로 강제 업데이트 시작");
        yTextRef.current.doc?.transact(() => {
          const current = yTextRef.current.toString();
          if (current.length > 0) {
            yTextRef.current.delete(0, current.length);
          }
          if (serverContent.length > 0) {
            yTextRef.current.insert(0, serverContent);
          }
          client.doc.getMap("meta").set("updatedAt", Date.now());
        });
        lastSyncedServerContentRef.current = serverContent;
        console.log("[TextCollabEditor] ✅ 새로고침 완료");
      } else {
        console.log("[TextCollabEditor] 서버 내용과 현재 내용이 동일함");
        lastSyncedServerContentRef.current = serverContent;
      }
    } catch (error) {
      console.error("[TextCollabEditor] 새로고침 실패:", error);
    } finally {
      setIsRefreshing(false);
    }
  }, [scheduleId, client]);

  // 저장 기능
  const handleSave = React.useCallback(async () => {
    if (!scheduleId) {
      setSaveError("스케줄 ID가 없습니다.");
      return;
    }

    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      const currentContent = yTextRef.current.toString();
      const success = await saveConsultNote(scheduleId, currentContent);
      
      if (success) {
        setSaveSuccess(true);
        // 저장 성공 시 서버 값과 동기화
        lastSyncedServerContentRef.current = currentContent;
        onSaveSuccess?.();
        // 3초 후 성공 메시지 숨기기
        setTimeout(() => setSaveSuccess(false), 3000);
      } else {
        setSaveError("저장에 실패했습니다.");
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "저장 중 오류가 발생했습니다.");
    } finally {
      setIsSaving(false);
    }
  }, [scheduleId, onSaveSuccess]);

  // textarea 입력 -> 최소 변경분 계산하여 Y.Text에 반영
  const onChange = React.useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const next = e.target.value;
      const prev = yTextRef.current.toString();
      
      // 커서 위치 업데이트
      const from = e.target.selectionStart ?? 0;
      const to = e.target.selectionEnd ?? from;
      client.provider.awareness.setLocalStateField("cursor", { from, to });

      if (next === prev) return;

      // 공통 prefix
      let start = 0;
      while (start < next.length && start < prev.length && next[start] === prev[start]) {
        start++;
      }
      // 공통 suffix
      let end = 0;
      while (
        end < next.length - start &&
        end < prev.length - start &&
        next[next.length - 1 - end] === prev[prev.length - 1 - end]
      ) {
        end++;
      }
      const delCount = prev.length - start - end;
      const insText = next.slice(start, next.length - end);

      yTextRef.current.doc?.transact(() => {
        if (delCount > 0) {
          yTextRef.current.delete(start, delCount);
        }
        if (insText.length > 0) {
          yTextRef.current.insert(start, insText);
        }
        updateUpdatedAt();
      });
    },
    [updateUpdatedAt, client]
  );

  // 커서 위치 Awareness 업데이트
  const onSelect = React.useCallback(
    (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
      const target = e.currentTarget;
      const from = target.selectionStart ?? 0;
      const to = target.selectionEnd ?? from;
      client.provider.awareness.setLocalStateField("cursor", { from, to });
      // 디버깅: 커서 위치 업데이트 로그
      console.log("[TextCollabEditor] 커서 위치 업데이트:", { from, to });
    },
    [client]
  );

  React.useEffect(() => {
    return () => {
      client.destroy();
    };
  }, [client]);

  const meta = client.doc.getMap("meta");
  const orgId = String(meta.get("orgId") ?? "");
  const customerId = String(meta.get("customerId") ?? "");
  const metaScheduleId = String(meta.get("scheduleId") ?? "");

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <ConnectionBanner status={status} />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <div style={{ fontSize: 13, color: "#555" }}>
          ORG: <b>{orgId}</b> · CUST: <b>{customerId}</b> · SCHED: <b>{metaScheduleId}</b> · 업데이트:{" "}
          <b>{new Date(updatedAt).toLocaleString()}</b>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {scheduleId && (
            <>
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                style={{
                  padding: "6px 16px",
                  backgroundColor: isRefreshing ? "#ccc" : "#f3f4f6",
                  color: "#374151",
                  border: "1px solid #d1d5db",
                  borderRadius: 6,
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: isRefreshing ? "not-allowed" : "pointer",
                  transition: "background-color 0.2s",
                  minWidth: 80
                }}
                title="서버에서 최신 내용 가져오기"
              >
                {isRefreshing ? "새로고침 중..." : "새로고침"}
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                style={{
                  padding: "6px 16px",
                  backgroundColor: isSaving ? "#ccc" : saveSuccess ? "#63e6be" : "#4dabf7",
                  color: "white",
                  border: "none",
                  borderRadius: 6,
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: isSaving ? "not-allowed" : "pointer",
                  transition: "background-color 0.2s",
                  minWidth: 80
                }}
              >
                {isSaving ? "저장 중..." : saveSuccess ? "저장됨" : "저장"}
              </button>
            </>
          )}
          <AwarenessAvatars users={users} />
        </div>
      </div>

      {saveError && (
        <div
          style={{
            padding: 12,
            backgroundColor: "#fee",
            border: "1px solid #fcc",
            borderRadius: 6,
            color: "#c33",
            fontSize: 14
          }}
        >
          {saveError}
        </div>
      )}

      <div style={{ position: "relative" }}>
        <textarea
          ref={textareaRef}
          value={content}
          onChange={onChange}
          onSelect={onSelect}
          onKeyUp={onSelect}
          onMouseUp={onSelect}
          placeholder={placeholder}
          style={{
            width: "100%",
            minHeight: 280,
            padding: 12,
            lineHeight: 1.5,
            border: "1px solid #e5e7eb",
            borderRadius: 12,
            outline: "none",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
            fontSize: 14,
            position: "relative",
            zIndex: 0,
            backgroundColor: "white"
          }}
        />
        <CursorOverlay
          textareaRef={textareaRef}
          content={content}
          users={users}
          currentUserId={selfAwareness.userId}
        />
      </div>
      <div style={{ fontSize: 12, color: "#666" }}>
        글자 수: <b>{content.length}</b>
      </div>
    </div>
  );
}


