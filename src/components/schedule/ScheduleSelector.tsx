import React from "react";
import type { Schedule } from "../../types/schedule";
import { fetchSchedules, formatScheduleDisplay } from "../../lib/schedule";

interface ScheduleSelectorProps {
  onSelect: (schedule: Schedule) => void;
  disabled?: boolean;
}

export function ScheduleSelector(props: ScheduleSelectorProps): React.JSX.Element {
  const { onSelect, disabled = false } = props;
  const [schedules, setSchedules] = React.useState<Schedule[]>([]);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);
  const [selectedId, setSelectedId] = React.useState<number | null>(null);

  React.useEffect(() => {
    setIsLoading(true);
    setError(null);
    fetchSchedules(100, 0)
      .then((data) => {
        setSchedules(data);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "스케줄 조회에 실패했습니다.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const handleChange = React.useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const scheduleId = Number(e.target.value);
      if (scheduleId && !isNaN(scheduleId)) {
        const schedule = schedules.find((s) => s.SCHEDULEID === scheduleId);
        if (schedule) {
          setSelectedId(scheduleId);
          onSelect(schedule);
        }
      }
    },
    [schedules, onSelect]
  );

  if (isLoading) {
    return (
      <div style={{ padding: 16, textAlign: "center", color: "#666" }}>
        스케줄 목록을 불러오는 중...
      </div>
    );
  }

  if (error) {
    return (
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
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <label htmlFor="schedule-select" style={{ fontSize: 14, fontWeight: 500 }}>
        스케줄 선택
      </label>
      <select
        id="schedule-select"
        value={selectedId ?? ""}
        onChange={handleChange}
        disabled={disabled || schedules.length === 0}
        style={{
          width: "100%",
          padding: 10,
          border: "1px solid #ddd",
          borderRadius: 6,
          fontSize: 14,
          outline: "none",
          backgroundColor: disabled || schedules.length === 0 ? "#f5f5f5" : "white",
          cursor: disabled || schedules.length === 0 ? "not-allowed" : "pointer"
        }}
      >
        <option value="">-- 스케줄을 선택하세요 --</option>
        {schedules.map((schedule) => (
          <option key={schedule.SCHEDULEID} value={schedule.SCHEDULEID}>
            {formatScheduleDisplay(schedule)}
          </option>
        ))}
      </select>
      {schedules.length > 0 && (
        <div style={{ fontSize: 12, color: "#666" }}>
          총 {schedules.length}개의 스케줄이 있습니다.
        </div>
      )}
    </div>
  );
}

