import React from "react";
import { login } from "../../lib/auth";
import type { EmployeeInfo } from "../../types/auth";

interface LoginFormProps {
  onLoginSuccess: (employee: EmployeeInfo) => void;
}

export function LoginForm(props: LoginFormProps): React.JSX.Element {
  const { onLoginSuccess } = props;
  const [userId, setUserId] = React.useState<string>("임시은");
  const [orgNo, setOrgNo] = React.useState<string>("14145687");
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = React.useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setIsLoading(true);

      try {
        const employee = await login(userId, orgNo);
        onLoginSuccess(employee);
      } catch (err) {
        setError(err instanceof Error ? err.message : "로그인에 실패했습니다.");
      } finally {
        setIsLoading(false);
      }
    },
    [userId, orgNo, onLoginSuccess]
  );

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        padding: 16,
        backgroundColor: "#f5f5f5"
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 400,
          padding: 32,
          backgroundColor: "white",
          borderRadius: 12,
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
        }}
      >
        <h1 style={{ marginTop: 0, marginBottom: 24, textAlign: "center" }}>차트 협업 시스템</h1>
        <h2 style={{ marginTop: 0, marginBottom: 24, fontSize: 18, fontWeight: 500, textAlign: "center", color: "#666" }}>
          로그인
        </h2>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label htmlFor="orgno" style={{ display: "block", marginBottom: 4, fontSize: 14, fontWeight: 500 }}>
              기관번호
            </label>
            <input
              id="orgno"
              type="text"
              value={orgNo}
              onChange={(e) => setOrgNo(e.target.value)}
              required
              disabled={isLoading}
              style={{
                width: "100%",
                padding: 10,
                border: "1px solid #ddd",
                borderRadius: 6,
                fontSize: 14,
                outline: "none",
                boxSizing: "border-box"
              }}
            />
          </div>

          <div>
            <label htmlFor="userid" style={{ display: "block", marginBottom: 4, fontSize: 14, fontWeight: 500 }}>
              사용자 ID
            </label>
            <input
              id="userid"
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              required
              disabled={isLoading}
              style={{
                width: "100%",
                padding: 10,
                border: "1px solid #ddd",
                borderRadius: 6,
                fontSize: 14,
                outline: "none",
                boxSizing: "border-box"
              }}
            />
          </div>

          {error && (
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
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: "100%",
              padding: 12,
              backgroundColor: isLoading ? "#ccc" : "#4dabf7",
              color: "white",
              border: "none",
              borderRadius: 6,
              fontSize: 16,
              fontWeight: 500,
              cursor: isLoading ? "not-allowed" : "pointer",
              transition: "background-color 0.2s"
            }}
          >
            {isLoading ? "로그인 중..." : "로그인"}
          </button>
        </form>

        <div style={{ marginTop: 16, padding: 12, backgroundColor: "#f0f9ff", borderRadius: 6, fontSize: 12, color: "#666" }}>
          <strong>테스트 모드:</strong> 패스워드는 동일한 값으로 전송됩니다.
        </div>
      </div>
    </div>
  );
}

