import { api } from "./client";
import type {
    GetItemsParams,
    ItemListResponse,
    CreateItemRequest,
    CreateItemResponse,
    ItemDetailResponse,
    UpdateItemRequest,
    StockInOutRequest,
    StockInOutResponse,
    StockAdjustRequest,
    StockAdjustResponse,
} from "@/types/item";

/**
 * 아이템 목록 조회
 * GET /stores/items
 */
export async function getItems(params: Partial<GetItemsParams> = {}) {
    const queryParams = new URLSearchParams();

    if (params.excludeZero) queryParams.append("excludeZero", "true");
    if (params.filter) queryParams.append("filter", params.filter);
    if (params.keyword) queryParams.append("keyword", params.keyword);
    if (params.page !== undefined)
        queryParams.append("page", String(params.page));
    if (params.size !== undefined)
        queryParams.append("size", String(params.size));

    const queryString = queryParams.toString();
    const endpoint = `/stores/items${queryString ? `?${queryString}` : ""}`;

    return api.get<ItemListResponse>(endpoint);
}

/**
 * 아이템 생성
 * POST /stores/items
 */
export async function createItem(data: CreateItemRequest) {
    return api.post<CreateItemResponse>(`/stores/items`, data);
}

/**
 * 아이템 상세 조회
 * GET /stores/items/{itemId}
 */
export async function getItemDetail(itemId: number) {
    return api.get<ItemDetailResponse>(`/stores/items/${itemId}`);
}

/**
 * 아이템 수정
 * PUT /stores/items/{itemId}
 */
export async function updateItem(itemId: number, data: UpdateItemRequest) {
    return api.put<void>(`/stores/items/${itemId}`, data);
}

/**
 * 아이템 삭제
 * DELETE /stores/items/{itemId}
 */
export async function deleteItem(itemId: number) {
    return api.delete<void>(`/stores/items/${itemId}`);
}

/**
 * 아이템 즐겨찾기 토글
 * PATCH /stores/items/{itemId}/pin
 */
export async function toggleItemPin(itemId: number) {
    return api.patch<void>(`/stores/items/${itemId}/pin`);
}

/**
 * 재고 입고 처리
 * POST /stores/items/{itemId}/stock/in
 */
export async function stockIn(itemId: number, data: StockInOutRequest) {
    return api.post<StockInOutResponse>(
        `/stores/items/${itemId}/stock/in`,
        data,
        { asJson: true }
    );
}

/**
 * 재고 출고 처리
 * POST /stores/items/{itemId}/stock/out
 */
export async function stockOut(itemId: number, data: StockInOutRequest) {
    return api.post<StockInOutResponse>(
        `/stores/items/${itemId}/stock/out`,
        data,
        { asJson: true }
    );
}

/**
 * 재고 직접 조정
 * POST /stores/items/{itemId}/stock/adjust
 */
export async function stockAdjust(itemId: number, data: StockAdjustRequest) {
    return api.post<StockAdjustResponse>(
        `/stores/items/${itemId}/stock/adjust`,
        data,
        { asJson: true }
    );
}
