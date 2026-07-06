"use client";

import { useState, useCallback, useEffect } from "react";
import { type RequestType, type RequestStatus, type RequestListItem } from "@/types/item";
import { getRequests, updateRequestStatus } from "@/lib/api";
import { toast } from "sonner";
import { useSession } from "next-auth/react";

const PAGE_SIZE = 10;

export function useRequestList() {
    const { data: session } = useSession();
    const storeId = session?.storeId;

    const [typeFilter, setTypeFilter] = useState<RequestType | "ALL">("ALL");
    const [searchValue, setSearchValue] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [requests, setRequests] = useState<RequestListItem[]>([]);
    const [totalPages, setTotalPages] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [updatingRequestIds, setUpdatingRequestIds] = useState<Set<number>>(new Set());

    const fetchRequests = useCallback(async () => {
        if (!storeId) {
            setRequests([]);
            setTotalPages(0);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const result = await getRequests({
                storeId,
                page: currentPage,
                size: PAGE_SIZE,
                type: typeFilter === "ALL" ? undefined : typeFilter,
            });

            if (result.data) {
                let filteredContent = result.data.content;

                // API에 검색 파라미터가 없으므로 클라이언트 사이드 필터링
                if (searchValue.trim()) {
                    const query = searchValue.toLowerCase();
                    filteredContent = filteredContent.filter((r) =>
                        r.itemName.toLowerCase().includes(query)
                    );
                }

                setRequests(filteredContent);
                setTotalPages(result.data.totalPages);
            } else {
                setError(result.error || "요청 목록을 불러오는데 실패했습니다.");
            }
        } catch {
            setError("네트워크 오류가 발생했습니다.");
        } finally {
            setIsLoading(false);
        }
    }, [storeId, currentPage, typeFilter, searchValue]);

    useEffect(() => {
        fetchRequests();
    }, [fetchRequests]);

    const handleTypeFilterChange = (value: RequestType | "ALL") => {
        setTypeFilter(value);
        setCurrentPage(1);
    };

    const handleSearchValueChange = (value: string) => {
        setSearchValue(value);
        setCurrentPage(1);
    };

    // TODO: 요청 수정 API 연결 시 구현
    const handleRequestTypeChange = (_requestId: number, _newType: RequestType) => {
        // updateRequest API 연결 예정
    };

    const handleRequestStatusChange = async (requestId: number, newStatus: RequestStatus) => {
        if (!storeId) {
            toast.error("매장 정보를 확인할 수 없습니다.");
            return;
        }
        if (updatingRequestIds.has(requestId)) return;

        setUpdatingRequestIds((prev) => new Set(prev).add(requestId));

        const result = await updateRequestStatus(requestId, {
            requestStatus: newStatus,
        }, storeId);

        setUpdatingRequestIds((prev) => {
            const next = new Set(prev);
            next.delete(requestId);
            return next;
        });

        if (result.error) {
            // 백엔드 에러 메시지는 "CODE: 메시지" 형태로 내려온다. 코드를 떼고 실제 상황에 맞는 메시지를 보여준다.
            const message = result.error.includes(": ")
                ? result.error.split(": ").slice(1).join(": ")
                : result.error;
            toast.error(message || "요청 상태 변경에 실패했습니다.");
            return;
        }

        toast.success("요청 상태가 변경되었습니다.");
        fetchRequests();
    };

    return {
        // 필터 상태
        typeFilter,
        setTypeFilter: handleTypeFilterChange,
        searchValue,
        setSearchValue: handleSearchValueChange,

        // 페이지네이션
        currentPage,
        setCurrentPage,
        totalPages,

        // 데이터
        requests,
        isLoading,
        error,
        updatingRequestIds,

        // 핸들러
        handleRequestTypeChange,
        handleRequestStatusChange,
        triggerUpdate: fetchRequests,
    };
}
