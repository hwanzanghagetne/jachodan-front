import { useState, useEffect, useCallback } from "react";
import type { AlbaListItem, AlbaListItemResponse } from "@/types/alba";
import type { ScheduleDays } from "@/types/work";
import { SCHEDULE_DAYS } from "@/types/work";
import { getAlbaList } from "@/lib/api";

interface UseAlbaDataParams {
    storeId?: number;
}

interface UseAlbaDataReturn {
    albaList: AlbaListItem[];
    isLoading: boolean;
    error: string | null;
    refetch: () => Promise<void>;
}

const ENGLISH_TO_KOREAN_DAY: Record<string, ScheduleDays> = {
    SUNDAY: "일",
    MONDAY: "월",
    TUESDAY: "화",
    WEDNESDAY: "수",
    THURSDAY: "목",
    FRIDAY: "금",
    SATURDAY: "토",
};

const DAY_ORDER: Record<ScheduleDays, number> = {
    일: 0,
    월: 1,
    화: 2,
    수: 3,
    목: 4,
    금: 5,
    토: 6,
};

/**
 * workDate 문자열을 workDays 배열로 변환
 * - "월,화,수" -> ["월", "화", "수"]
 * - "MONDAY,TUESDAY" -> ["월", "화"]
 * - "2026-04-13" -> ["월"]
 */
function parseWorkDate(workDate: string): ScheduleDays[] {
    if (!workDate) return [];

    const normalized = workDate
        .split(",")
        .map((token) => token.trim())
        .filter(Boolean)
        .map((token) => normalizeDayToken(token))
        .filter((day): day is ScheduleDays => day !== null);

    return uniqueSortedDays(normalized);
}

function parseScheduleTimes(scheduleTimes?: string | null): ScheduleDays[] {
    if (!scheduleTimes) return [];

    const parsed = scheduleTimes
        .split(",")
        .map((token) => token.trim())
        .filter(Boolean)
        .map((token) => normalizeDayToken(token))
        .filter((day): day is ScheduleDays => day !== null);

    return uniqueSortedDays(parsed);
}

function normalizeDayToken(token: string): ScheduleDays | null {
    if (SCHEDULE_DAYS.includes(token as ScheduleDays)) {
        return token as ScheduleDays;
    }

    const upper = token.toUpperCase();
    if (ENGLISH_TO_KOREAN_DAY[upper]) {
        return ENGLISH_TO_KOREAN_DAY[upper];
    }

    // work_date가 YYYY-MM-DD로 내려오면 요일로 변환
    if (/^\d{4}-\d{2}-\d{2}$/.test(token)) {
        const date = new Date(`${token}T00:00:00`);
        if (!Number.isNaN(date.getTime())) {
            return SCHEDULE_DAYS[date.getDay()];
        }
    }

    return null;
}

function uniqueSortedDays(days: ScheduleDays[]): ScheduleDays[] {
    return Array.from(new Set(days)).sort((a, b) => DAY_ORDER[a] - DAY_ORDER[b]);
}

/**
 * API 응답을 클라이언트 타입으로 변환
 */
function transformAlbaResponse(response: AlbaListItemResponse): AlbaListItem {
    const scheduleDays = parseScheduleTimes(response.scheduleTimes);
    return {
        ...response,
        workDays: scheduleDays.length > 0 ? scheduleDays : parseWorkDate(response.workDate ?? ""),
    };
}

/**
 * 알바 목록 데이터 훅
 * GET /stores/{storeId}/albas
 */
export function useAlbaData({ storeId }: UseAlbaDataParams = {}): UseAlbaDataReturn {
    const [albaList, setAlbaList] = useState<AlbaListItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchAlbaList = useCallback(async () => {
        if (!storeId) {
            setAlbaList([]);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const result = await getAlbaList(storeId);

            if (result.data) {
                const transformedData = result.data.map(transformAlbaResponse);
                setAlbaList(transformedData);
            } else {
                setError(result.error || "데이터를 불러오는데 실패했습니다.");
            }
        } catch (err) {
            setError("네트워크 오류가 발생했습니다.");
            console.error("Failed to fetch alba list:", err);
        } finally {
            setIsLoading(false);
        }
    }, [storeId]);

    useEffect(() => {
        fetchAlbaList();
    }, [fetchAlbaList]);

    return {
        albaList,
        isLoading,
        error,
        refetch: fetchAlbaList,
    };
}
