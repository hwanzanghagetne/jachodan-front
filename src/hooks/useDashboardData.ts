import { useState, useEffect, useMemo } from "react";
import { getItemDetail, getItems, getRequests } from "@/lib/api";
import { fromBoardApiType } from "@/lib/utils/board";
import { Board } from "@/types/board";
import { RequestStatus, RequestType, type RequestListItem } from "@/types/item";
import { useBackendSession } from "./useBackendSession";

export interface DashboardItem {
    itemId: number;
    itemName: string;
    stockAmount: number;
    bufferAmount?: number;
    isPinned: boolean;
}

export interface DashboardPendingRequest {
    requestId: number;
    itemName: string;
    requestAmount: number;
    requestDate: string;
    requestStatus: RequestStatus;
}

interface UseDashboardDataReturn {
    notices: Board[];
    isLoading: boolean;
    lowStockItems: DashboardItem[];
    favoriteItems: DashboardItem[];
    pendingRequests: DashboardPendingRequest[];
}

interface BoardListResponse {
    content: Board[];
}

const ACTIVE_REQUEST_STATUSES: RequestStatus[] = ["WAIT", "WORKING", "CONFIRM"];

function toDashboardItem(item: {
    itemId: number;
    itemName: string;
    stockAmount: number;
    isPinned: boolean;
    bufferAmount?: number;
}): DashboardItem {
    return {
        itemId: item.itemId,
        itemName: item.itemName,
        stockAmount: item.stockAmount,
        bufferAmount: item.bufferAmount,
        isPinned: item.isPinned,
    };
}

async function fetchNotices(storeId: number): Promise<Board[]> {
    const params = new URLSearchParams({
        page: "1",
        size: "10",
        type: "NOTICE",
    });

    const response = await fetch(`/api/backend/stores/${storeId}/boards?${params.toString()}`, {
        cache: "no-store",
    });

    if (!response.ok) {
        throw new Error("공지 조회에 실패했습니다.");
    }

    const data = (await response.json()) as BoardListResponse;
    return (data.content ?? []).map((board) => ({
        ...board,
        boardType: fromBoardApiType(board.boardType as unknown as string),
    }));
}

function toPendingRequest(request: RequestListItem): DashboardPendingRequest {
    return {
        requestId: request.requestId,
        itemName: request.itemName,
        requestAmount: request.requestAmount,
        requestDate: request.requestDate,
        requestStatus: request.requestStatus,
    };
}

export function useDashboardData(): UseDashboardDataReturn {
    const { storeId, isLoading: isSessionLoading } = useBackendSession();

    const [notices, setNotices] = useState<Board[]>([]);
    const [favoriteItems, setFavoriteItems] = useState<DashboardItem[]>([]);
    const [lowStockItems, setLowStockItems] = useState<DashboardItem[]>([]);
    const [pendingRequests, setPendingRequests] = useState<DashboardPendingRequest[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let active = true;

        const loadData = async () => {
            if (!storeId) {
                if (!isSessionLoading && active) {
                    setNotices([]);
                    setFavoriteItems([]);
                    setLowStockItems([]);
                    setPendingRequests([]);
                    setIsLoading(false);
                }
                return;
            }

            setIsLoading(true);

            try {
                const [favoriteResult, lowStockResult, requestResult, noticeList] = await Promise.all([
                    getItems({ storeId, filter: "FAVORITE", page: 1, size: 5 }),
                    getItems({ storeId, filter: "LOW_STOCK", page: 1, size: 5 }),
                    getRequests({ storeId, page: 1, size: 30, type: "ORDER" as RequestType }),
                    fetchNotices(storeId),
                ]);

                const favorite = (favoriteResult.data?.content ?? []).map((item) =>
                    toDashboardItem({
                        itemId: item.itemId,
                        itemName: item.itemName,
                        stockAmount: item.stockAmount,
                        isPinned: item.isPinned,
                    })
                );

                const lowStockBase = lowStockResult.data?.content ?? [];
                const lowStockWithBuffer = await Promise.all(
                    lowStockBase.map(async (item) => {
                        const detailResult = await getItemDetail(item.itemId, storeId);
                        return toDashboardItem({
                            itemId: item.itemId,
                            itemName: item.itemName,
                            stockAmount: item.stockAmount,
                            isPinned: item.isPinned,
                            bufferAmount: detailResult.data?.bufferAmount,
                        });
                    })
                );

                const requests = (requestResult.data?.content ?? [])
                    .filter((req) => ACTIVE_REQUEST_STATUSES.includes(req.requestStatus))
                    .slice(0, 5)
                    .map(toPendingRequest);

                if (!active) return;

                setFavoriteItems(favorite);
                setLowStockItems(lowStockWithBuffer);
                setPendingRequests(requests);
                setNotices(noticeList);
            } catch (error) {
                if (!active) return;
                console.error("대시보드 데이터 로딩 실패:", error);
                setFavoriteItems([]);
                setLowStockItems([]);
                setPendingRequests([]);
                setNotices([]);
            } finally {
                if (active) {
                    setIsLoading(false);
                }
            }
        };

        loadData();

        return () => {
            active = false;
        };
    }, [storeId, isSessionLoading]);

    const sortedNotices = useMemo(
        () => [...notices].sort((a, b) => Number(b.isPin) - Number(a.isPin)),
        [notices]
    );

    return {
        notices: sortedNotices,
        isLoading,
        lowStockItems,
        favoriteItems,
        pendingRequests,
    };
}
