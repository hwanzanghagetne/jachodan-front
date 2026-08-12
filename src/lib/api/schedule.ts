import { api } from "./client";
import type { ScheduleAttendanceResponse, WorkInOutPayload } from "@/types/schedule";

interface WorkTimeResponse {
    albaId: number;
    workStatus?: string | null;
    workIn?: string | null;
    workOut?: string | null;
    workDate?: string | null;
}

/**
 * 특정 날짜 근무 스케줄 + 출퇴근 기록 조회
 * GET /stores/schedules?date=yyyy-MM-dd
 */
export async function getSchedulesByDate(date: string) {
    return api.get<ScheduleAttendanceResponse[]>(
        `/stores/schedules?date=${date}`
    );
}

/**
 * 특정 알바의 날짜별 출퇴근 기록 조회
 * GET /stores/schedules/worktime?albaId={albaId}&date=yyyy-MM-dd
 */
export async function getWorkTime(albaId: number, date: string) {
    return api.get<WorkTimeResponse[]>(
        `/stores/schedules/worktime?albaId=${albaId}&date=${date}`
    );
}

/**
 * 출근 기록
 * POST /stores/schedules/workin
 */
export async function recordWorkIn(payload: WorkInOutPayload) {
    return api.post<void>(`/stores/schedules/workin`, payload, {
        asJson: true,
    });
}

/**
 * 퇴근 기록
 * POST /stores/schedules/workout
 */
export async function recordWorkOut(payload: WorkInOutPayload) {
    return api.post<void>(`/stores/schedules/workout`, payload, {
        asJson: true,
    });
}
