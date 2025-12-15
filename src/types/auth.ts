export interface LoginRequest {
  orgno: string;
  userid: string;
  dupleFlag: boolean;
  pwdObj: {
    encpwd: string;
    shapwd: string;
  };
  checkMediOCX: string;
  loginflag: string;
}

export interface LoginResponse {
  Result: string;
  ResultMessage: string;
  EMPLOYEEID: number;
  ORGID: number;
  OLDPASSWD: string;
}

export interface EmployeeInfo {
  employeeId: number;
  orgId: number;
  userId: string;
  orgNo: string;
}

