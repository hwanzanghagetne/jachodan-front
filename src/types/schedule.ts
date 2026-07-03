export type AttendanceStatus = "none" | "checkedIn" | "checkedOut";

export interface AttendanceState {
    status: AttendanceStatus;
    startTime: string;
    endTime: string;
}

export interface AttendanceCard extends AttendanceState {
    employeeId: number;
    employeeName: string;
    employeeImageId?: number;
}

export interface Employee {
    id: number;
    name: string;
    position?: string;
    profileImage?: string;
}

export interface EmployeeAttendance extends Employee {
    attendance: AttendanceState;
}

export interface ScheduleAttendanceResponse {
    albaId: number;
    workId?: number | null;
    scheduleId?: number | null;
    workIn?: string | null;
    workOut?: string | null;
}

export interface WorkInOutPayload {
    albaId: number;
    workStatus?: string;
}
