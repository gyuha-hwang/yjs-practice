import React from "react";
import { LoginForm } from "../components/auth/LoginForm";
import { ScheduleSelector } from "../components/schedule/ScheduleSelector";
import { TextCollabEditor } from "../widgets/TextCollabEditor";
import type { EmployeeInfo } from "../types/auth";
import type { Schedule } from "../types/schedule";
import { createChartDocId } from "../lib/schedule";

export function App(): React.JSX.Element {
  const [employee, setEmployee] = React.useState<EmployeeInfo | null>(() => {
    // 세션 스토리지에서 직원 정보 복원
    const stored = sessionStorage.getItem("employee");
    return stored ? JSON.parse(stored) : null;
  });

  const [selectedSchedule, setSelectedSchedule] = React.useState<Schedule | null>(null);

  const handleLoginSuccess = React.useCallback((emp: EmployeeInfo) => {
    setEmployee(emp);
    sessionStorage.setItem("employee", JSON.stringify(emp));
  }, []);

  const handleLogout = React.useCallback(() => {
    setEmployee(null);
    setSelectedSchedule(null);
    sessionStorage.removeItem("employee");
  }, []);

  const handleScheduleSelect = React.useCallback(
    (schedule: Schedule) => {
      setSelectedSchedule(schedule);
    },
    []
  );

  if (!employee) {
    return <LoginForm onLoginSuccess={handleLoginSuccess} />;
  }

  const docId = selectedSchedule ? createChartDocId(employee.orgId, selectedSchedule) : null;

  return (
    <div style={{ padding: 16, fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <h1 style={{ marginTop: 0, marginBottom: 4 }}>Yjs Chart Collaboration</h1>
          <p style={{ marginTop: 0, color: "#555", fontSize: 14 }}>
            직원: <b>{employee.userId}</b> (ID: {employee.employeeId}) · 기관: <b>{employee.orgNo}</b>
          </p>
        </div>
        <button
          onClick={handleLogout}
          style={{
            padding: "8px 16px",
            backgroundColor: "#f3f4f6",
            border: "1px solid #d1d5db",
            borderRadius: 6,
            cursor: "pointer",
            fontSize: 14,
            fontWeight: 500
          }}
        >
          로그아웃
        </button>
      </div>

      <div style={{ marginBottom: 24 }}>
        <ScheduleSelector onSelect={handleScheduleSelect} />
      </div>

      {selectedSchedule && docId && (
        <>
          <div style={{ marginBottom: 16, padding: 12, backgroundColor: "#f0f9ff", borderRadius: 6 }}>
            <div style={{ fontSize: 14, color: "#666", marginBottom: 4 }}>
              <strong>선택된 스케줄:</strong>
            </div>
            <div style={{ fontSize: 13, color: "#555" }}>
              환자: <b>{selectedSchedule.CUSTNAME}</b> ({selectedSchedule.CUSTNO}) · 스케줄 ID:{" "}
              <b>{selectedSchedule.SCHEDULEID}</b>
            </div>
            <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>
              도큐먼트 ID: <code>{docId}</code>
            </div>
          </div>
          <TextCollabEditor
            key={docId}
            docId={docId}
            employee={employee}
            initialContent={selectedSchedule.CONSULTNOTE || ""}
            scheduleId={selectedSchedule.SCHEDULEID}
          />
        </>
      )}

      {!selectedSchedule && (
        <div
          style={{
            padding: 32,
            textAlign: "center",
            color: "#999",
            backgroundColor: "#f9fafb",
            borderRadius: 8,
            border: "1px dashed #d1d5db"
          }}
        >
          위에서 스케줄을 선택하면 차트 에디터가 표시됩니다.
        </div>
      )}
    </div>
  );
}


