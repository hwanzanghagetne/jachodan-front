import { api } from "./client";
import type { ScheduleAttendanceResponse, WorkInOutPayload } from "@/types/schedule";

function ensureStoreId(storeId?: number) {
    if (!storeId) {
        throw new Error("storeId is required");
    }
    return storeId;
}

/**
 * 특정 날짜 근무 스케줄 + 출퇴근 기록 조회
 * GET /stores/{storeId}/schedules?date=yyyy-MM-dd
 */
export async function getSchedulesByDate(storeId: number, date: string) {
    return api.get<ScheduleAttendanceResponse[]>(
        `/stores/${ensureStoreId(storeId)}/schedules?date=${date}`
    );
}

interface WorkTimeResponse {
    albaId: number;
    workStatus?: string | null;
    workIn?: string | null;
    workOut?: string | null;
    workDate?: string | null;
}

/**
 * 특정 알바의 날짜별 출퇴근 기록 조회
 * GET /stores/{storeId}/schedules/worktime?albaId={albaId}&date=yyyy-MM-dd
 */
export async function getWorkTime(storeId: number, albaId: number, date: string) {
    return api.get<WorkTimeResponse[]>(
        `/stores/${ensureStoreId(storeId)}/schedules/worktime?albaId=${albaId}&date=${date}`
    );
}

/**
 * 출근 기록
 * POST /stores/{storeId}/schedules/workin
 */
export async function recordWorkIn(storeId: number, payload: WorkInOutPayload) {
    return api.post<void>(
        `/stores/${ensureStoreId(storeId)}/schedules/workin`,
        payload,
        { asJson: true }
    );
}

/**
 * 퇴근 기록
 * POST /stores/{storeId}/schedules/workout
 */
export async function recordWorkOut(storeId: number, payload: WorkInOutPayload) {
    return api.post<void>(
        `/stores/${ensureStoreId(storeId)}/schedules/workout`,
        payload,
        { asJson: true }
    );
}
