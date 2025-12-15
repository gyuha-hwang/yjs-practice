import type { EmployeeInfo, LoginRequest, LoginResponse } from "../types/auth";

// Vite 프록시를 통해 같은 origin으로 요청 (CORS 프리플라이트 방지)
const API_HOST = "/api";

/**
 * 로그인 API 호출
 * 테스트용: 패스워드는 동일한 값 사용
 */
export async function login(userId: string, orgNo: string = "14145687"): Promise<EmployeeInfo> {
  // 테스트용: 동일한 패스워드 값 사용
  const testPwd = "e5768ace40674f0a98b2a1f2dd14e563";
  const testShaPwd = "b0d107a1cb94cd60c513a8636f99b8d700154887e2a96f0310a1b5f3e60a6ddd";

  const request: LoginRequest = {
    orgno: orgNo,
    userid: userId,
    dupleFlag: true,
    pwdObj: {
      encpwd: testPwd,
      shapwd: testShaPwd
    },
    checkMediOCX: "false",
    loginflag: "false"
  };

  const response = await fetch(`${API_HOST}/index.html`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(request)
  });

  if (!response.ok) {
    throw new Error(`로그인 실패: ${response.status} ${response.statusText}`);
  }

  const data: LoginResponse = await response.json();

  if (data.Result !== "SUCCESS") {
    throw new Error(`로그인 실패: ${data.ResultMessage || "알 수 없는 오류"}`);
  }

  return {
    employeeId: data.EMPLOYEEID,
    orgId: data.ORGID,
    userId: userId,
    orgNo: orgNo
  };
}

