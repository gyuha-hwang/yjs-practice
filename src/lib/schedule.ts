import type { Schedule } from "../types/schedule";

// Vite 프록시를 통해 같은 origin으로 요청
const API_HOST = "/api";

/**
 * 스케줄 목록 조회
 */
export async function fetchSchedules(limit: number = 100, offset: number = 0): Promise<Schedule[]> {
  const response = await fetch(`${API_HOST}/schedules?limit=${limit}&offset=${offset}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`스케줄 조회 실패: ${response.status} ${response.statusText}`);
  }

  const data: Schedule[] = await response.json();
  return data;
}

/**
 * 스케줄 데이터로 차트 도큐먼트 ID 생성
 * 형식: chart:{ORGID}:{CUSTOMERID}:{SCHEDULEID}
 */
export function createChartDocId(orgId: number, schedule: Schedule): string {
  return `chart:h${String(orgId).padStart(5, "0")}:${schedule.CUSTOMERID}:${schedule.SCHEDULEID}`;
}

/**
 * 스케줄 표시용 텍스트 포맷
 */
export function formatScheduleDisplay(schedule: Schedule): string {
  const date = schedule.SCHEDULEDATE;
  const time = schedule.SCHEDULETIME;
  const formattedDate = date.length === 8 
    ? `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`
    : date;
  const formattedTime = time.length === 6
    ? `${time.slice(0, 2)}:${time.slice(2, 4)}:${time.slice(4, 6)}`
    : time;
  return `${schedule.CUSTNAME} (${schedule.CUSTNO}) - ${formattedDate} ${formattedTime}`;
}

/**
 * 스케줄 단일 조회 (최신 데이터 가져오기)
 */
export async function fetchSchedule(scheduleId: number): Promise<Schedule | null> {
  const response = await fetch(`${API_HOST}/schedules/${scheduleId}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json"
    }
  });

  if (!response.ok) {
    if (response.status === 404) {
      return null;
    }
    throw new Error(`스케줄 조회 실패: ${response.status} ${response.statusText}`);
  }

  const data: Schedule = await response.json();
  return data;
}

/**
 * 상담노트 저장
 */
export async function saveConsultNote(scheduleId: number, consultNote: string): Promise<boolean> {
  const response = await fetch(`${API_HOST}/schedules/${scheduleId}/consult-note`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      consultNote: consultNote
    })
  });

  if (!response.ok) {
    throw new Error(`상담노트 저장 실패: ${response.status} ${response.statusText}`);
  }

  const result: boolean = await response.json();
  return result;
}

