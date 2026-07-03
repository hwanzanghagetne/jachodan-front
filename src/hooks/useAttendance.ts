import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { SCHEDULE_CONSTANTS } from "@/constants/schedule";
import { getAlbaList, getWorkTime, recordWorkIn, recordWorkOut } from "@/lib/api";
import type { AlbaListItemResponse } from "@/types/alba";
import type { AttendanceCard } from "@/types/schedule";
import type { ScheduleDays } from "@/types/work";
import { SCHEDULE_DAYS } from "@/types/work";
import { useBackendSession } from "./useBackendSession";
import { useDateFormat } from "./useDateFormat";
import { usePagination } from "./usePagination";

interface UseAttendanceOptions {
    selectedDate?: Date;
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

function toDateParam(date: Date): string {
    // 백엔드는 서버 로컬 시간(Asia/Seoul, LocalDate.now() 기준)으로 work_date를 기록하므로
    // 조회 날짜도 브라우저 로컬 날짜 기준으로 맞춘다(UTC로 변환하면 안 됨).
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function isSameLocalDay(a: Date, b: Date): boolean {
    // 캘린더에서 선택된 날짜는 브라우저 로컬 자정 기준이라, "오늘인지" 판단도 로컬 날짜로 비교한다.
    return (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
    );
}

function toDate(value?: string | null): Date | null {
    if (!value) return null;

    // 백엔드(LocalDateTime) 문자열은 타임존 정보 없이 서버 로컬 시간(Asia/Seoul)을 그대로 내려주므로,
    // 타임존 표기가 없으면 UTC로 강제 변환하지 않고 브라우저 로컬 시간 그대로 파싱한다.
    const normalized = value.includes("T") ? value : value.replace(" ", "T");
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function mapToCard(
    alba: AlbaListItemResponse,
    workInDate: Date | null,
    workOutDate: Date | null,
    formatShortTime: (date: Date) => string
): AttendanceCard {

    return {
        employeeId: alba.albaId,
        employeeName: alba.albaName,
        employeeImageId: alba.imageId ?? undefined,
        status: workOutDate ? "checkedOut" : workInDate ? "checkedIn" : "none",
        startTime: workInDate ? formatShortTime(workInDate) : SCHEDULE_CONSTANTS.DEFAULT_START_TIME,
        endTime: workOutDate ? formatShortTime(workOutDate) : SCHEDULE_CONSTANTS.DEFAULT_END_TIME,
    };
}

function getUniqueAlbas(albas: AlbaListItemResponse[]): AlbaListItemResponse[] {
    const byId = new Map<number, AlbaListItemResponse>();
    albas.forEach((alba) => {
        if (!byId.has(alba.albaId)) {
            byId.set(alba.albaId, alba);
        }
    });
    return Array.from(byId.values());
}

function normalizeDayToken(token: string): ScheduleDays | null {
    const trimmed = token.trim();
    if (!trimmed) return null;

    if (SCHEDULE_DAYS.includes(trimmed as ScheduleDays)) {
        return trimmed as ScheduleDays;
    }

    const upper = trimmed.toUpperCase();
    if (ENGLISH_TO_KOREAN_DAY[upper]) {
        return ENGLISH_TO_KOREAN_DAY[upper];
    }

    // work_date가 YYYY-MM-DD로 내려오면 요일로 변환
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        const date = new Date(`${trimmed}T00:00:00`);
        if (!Number.isNaN(date.getTime())) {
            return SCHEDULE_DAYS[date.getDay()];
        }
    }

    return null;
}

function parseScheduleDays(alba: AlbaListItemResponse): Set<ScheduleDays> {
    const source = alba.scheduleTimes?.trim()
        ? alba.scheduleTimes
        : alba.workDate?.trim()
        ? alba.workDate
        : "";

    const parsed = source
        .split(",")
        .map((token) => normalizeDayToken(token))
        .filter((day): day is ScheduleDays => day !== null);

    return new Set(parsed);
}

function getSelectedDay(date: Date): ScheduleDays {
    return SCHEDULE_DAYS[date.getDay()];
}

export function useAttendance(options: UseAttendanceOptions = {}) {
    const { selectedDate } = options;

    const { storeId } = useBackendSession();
    const { formatShortTime } = useDateFormat();

    const [currentPage, setCurrentPage] = useState(1);
    const [cardStates, setCardStates] = useState<AttendanceCard[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const selectedDateTime = selectedDate?.getTime();

    const fetchAttendanceCards = useCallback(async () => {
        if (!storeId) return;

        setIsLoading(true);
        const baseDate = selectedDateTime ? new Date(selectedDateTime) : new Date();
        const date = toDateParam(baseDate);
        const selectedDay = getSelectedDay(baseDate);

        const albaResult = await getAlbaList(storeId);

        if (!albaResult.data) {
            setCardStates([]);
            setCurrentPage(1);
            setIsLoading(false);
            return;
        }

        const activeAlbas = getUniqueAlbas(
            albaResult.data.filter((alba) => alba.albaStatus !== "RESIGN")
        );

        const filteredByDay = activeAlbas.filter((alba) => {
            const workDays = parseScheduleDays(alba);
            // 근무요일 정보가 전혀 없으면 우선 노출 유지(기존 데이터 호환)
            if (workDays.size === 0) return true;
            return workDays.has(selectedDay);
        });

        const workTimeResults = await Promise.all(
            filteredByDay.map(async (alba) => {
                const result = await getWorkTime(storeId, alba.albaId, date);
                const records = result.data ?? [];

                const openRecord = records.find((record) => record.workIn && !record.workOut);
                if (openRecord) {
                    return {
                        alba,
                        workInDate: toDate(openRecord.workIn),
                        workOutDate: null,
                    };
                }

                const closedRecord = records
                    .filter((record) => record.workIn && record.workOut)
                    .sort((a, b) => {
                        const aTime = toDate(a.workOut ?? a.workIn)?.getTime() ?? 0;
                        const bTime = toDate(b.workOut ?? b.workIn)?.getTime() ?? 0;
                        return bTime - aTime;
                    })[0];

                return {
                    alba,
                    workInDate: toDate(closedRecord?.workIn),
                    workOutDate: toDate(closedRecord?.workOut),
                };
            })
        );

        const nextCards = workTimeResults.map(({ alba, workInDate, workOutDate }) =>
            mapToCard(alba, workInDate, workOutDate, formatShortTime)
        );

        setCardStates(nextCards);
        setCurrentPage(1);
        setIsLoading(false);
    }, [storeId, formatShortTime, selectedDateTime]);

    useEffect(() => {
        if (!storeId) return;
        const timer = setTimeout(() => {
            fetchAttendanceCards();
        }, 0);
        return () => clearTimeout(timer);
    }, [storeId, fetchAttendanceCards]);

    // 다른 탭/화면에 갔다가 돌아왔을 때 출퇴근 기록을 최신 상태로 재조회
    useEffect(() => {
        if (!storeId) return;

        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                fetchAttendanceCards();
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("focus", handleVisibilityChange);

        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.removeEventListener("focus", handleVisibilityChange);
        };
    }, [storeId, fetchAttendanceCards]);

    const { paginatedItems, totalPages, handlePageChange } = usePagination({
        items: cardStates,
        itemsPerPage: SCHEDULE_CONSTANTS.ITEMS_PER_PAGE,
        currentPage,
        setCurrentPage,
        scrollToTop: false,
    });

    const handleCardClick = useCallback(
        async (index: number) => {
            if (!storeId || isSaving) return;

            const baseDate = selectedDateTime ? new Date(selectedDateTime) : new Date();
            if (!isSameLocalDay(baseDate, new Date())) {
                toast.error("출퇴근 등록은 오늘 날짜에서만 가능합니다.");
                return;
            }

            const current = cardStates[index];
            if (!current || current.status === "checkedOut") return;

            setIsSaving(true);
            const payload = {
                albaId: current.employeeId,
                workStatus: current.status === "none" ? "ON" : "OFF",
            };

            const result = current.status === "none"
                ? await recordWorkIn(storeId, payload)
                : await recordWorkOut(storeId, payload);

            if (result.error) {
                toast.error(`출퇴근 기록 저장 실패: ${result.error}`);
                setIsSaving(false);
                return;
            }

            await fetchAttendanceCards();
            setIsSaving(false);
        },
        [storeId, cardStates, fetchAttendanceCards, isSaving, selectedDateTime]
    );

    const getActualIndex = useCallback(
        (index: number) => (currentPage - 1) * SCHEDULE_CONSTANTS.ITEMS_PER_PAGE + index,
        [currentPage]
    );

    const hasCards = useMemo(() => cardStates.length > 0, [cardStates.length]);

    return {
        cardStates,
        paginatedCards: paginatedItems,
        currentPage,
        totalPages,
        handleCardClick,
        handlePageChange,
        getActualIndex,
        hasCards,
        isLoading,
    };
}
