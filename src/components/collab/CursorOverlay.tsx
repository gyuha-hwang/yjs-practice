import React from "react";
import type { UserAwareness } from "../../yjs/types";

interface CursorOverlayProps {
  textareaRef: React.RefObject<HTMLTextAreaElement>;
  content: string;
  users: UserAwareness[];
  currentUserId: string;
}

/**
 * 텍스트 에디터 위에 다른 사용자들의 커서 위치를 표시하는 오버레이
 */
export function CursorOverlay(props: CursorOverlayProps): React.JSX.Element {
  const { textareaRef, content, users, currentUserId } = props;
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const [cursorPositions, setCursorPositions] = React.useState<
    Array<{
      user: UserAwareness;
      top: number;
      left: number;
      height: number;
      selectionStart?: number;
      selectionEnd?: number;
    }>
  >([]);

  // 커서 위치 계산 (더 안정적인 방법)
  React.useEffect(() => {
    if (!textareaRef.current) return;

    const textarea = textareaRef.current;
    const computedStyle = window.getComputedStyle(textarea);
    const lineHeight = parseFloat(computedStyle.lineHeight) || parseFloat(computedStyle.fontSize) * 1.5;
    const paddingTop = parseFloat(computedStyle.paddingTop);
    const paddingLeft = parseFloat(computedStyle.paddingLeft);
    const fontSize = parseFloat(computedStyle.fontSize);
    const fontFamily = computedStyle.fontFamily;

    const positions: Array<{
      user: UserAwareness;
      top: number;
      left: number;
      height: number;
      selectionStart?: number;
      selectionEnd?: number;
    }> = [];

    // 다른 사용자들의 커서 위치 계산
    for (const user of users) {
      if (user.userId === currentUserId || !user.cursor) continue;

      const { from, to } = user.cursor;
      const cursorPos = Math.min(from, content.length);
      
      // 텍스트를 줄 단위로 분할
      const textBeforeCursor = content.slice(0, cursorPos);
      const lines = textBeforeCursor.split("\n");
      const lineNumber = lines.length - 1;
      const columnInLine = lines[lineNumber]?.length || 0;

      // 텍스트 너비 측정을 위한 캔버스 사용
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) continue;
      
      context.font = `${fontSize}px ${fontFamily}`;
      
      // 현재 줄의 텍스트 너비 측정
      const lineText = lines[lineNumber] || "";
      const textWidth = context.measureText(lineText).width;
      
      // 커서 위치 계산
      const left = paddingLeft + textWidth;
      const top = paddingTop + lineNumber * lineHeight - textarea.scrollTop;

      positions.push({
        user,
        top,
        left,
        height: lineHeight,
        selectionStart: from !== to ? from : undefined,
        selectionEnd: from !== to ? to : undefined
      });
    }

    setCursorPositions(positions);
    
    // 디버깅: 커서 위치 정보 출력
    if (positions.length > 0) {
      console.log("[CursorOverlay] 커서 위치:", positions.map(p => ({
        user: p.user.displayName,
        from: p.user.cursor?.from,
        top: p.top,
        left: p.left,
        lineNumber: Math.floor((p.top - paddingTop + textarea.scrollTop) / lineHeight)
      })));
    }
    
    // 사용자 정보 디버깅
    console.log("[CursorOverlay] 사용자 목록:", users.map(u => ({
      userId: u.userId,
      displayName: u.displayName,
      cursor: u.cursor,
      isCurrent: u.userId === currentUserId
    })));
  }, [textareaRef, content, users, currentUserId]);

  return (
    <div
      ref={overlayRef}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: "none",
        zIndex: 10,
        overflow: "hidden"
      }}
    >
      {cursorPositions.map(({ user, top, left, height, selectionStart, selectionEnd }) => {
        const hasSelection = selectionStart !== undefined && selectionEnd !== undefined && selectionStart !== selectionEnd;
        
        return (
          <React.Fragment key={user.userId}>
            {/* 선택 영역 하이라이트 */}
            {hasSelection && (
              <div
                style={{
                  position: "absolute",
                  top: `${top}px`,
                  left: `${left}px`,
                  width: "100px", // 실제로는 선택 영역 너비 계산 필요
                  height: `${height}px`,
                  backgroundColor: user.color,
                  opacity: 0.2,
                  pointerEvents: "none"
                }}
              />
            )}
            {/* 커서 */}
            <div
              style={{
                position: "absolute",
                top: `${top}px`,
                left: `${left}px`,
                width: "2px",
                height: `${height}px`,
                backgroundColor: user.color,
                boxShadow: `0 0 0 1px rgba(255,255,255,0.8)`,
                animation: "blink 1s infinite"
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: "-20px",
                  left: "0",
                  transform: "translateX(-50%)",
                  backgroundColor: user.color,
                  color: "white",
                  padding: "2px 6px",
                  borderRadius: 4,
                  fontSize: 11,
                  fontWeight: 500,
                  whiteSpace: "nowrap",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.2)"
                }}
              >
                {user.displayName}
              </div>
            </div>
          </React.Fragment>
        );
      })}
      <style>
        {`
          @keyframes blink {
            0%, 50% { opacity: 1; }
            51%, 100% { opacity: 0.3; }
          }
        `}
      </style>
    </div>
  );
}

