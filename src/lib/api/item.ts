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

function ensureStoreId(storeId?: number) {
    if (!storeId) {
        throw new Error("storeId is required");
    }
    return storeId;
}

/**
 * 아이템 목록 조회
 * GET /stores/{storeId}/items
 */
export async function getItems(params: Partial<GetItemsParams> = {}) {
    const storeId = ensureStoreId(params.storeId);
    const queryParams = new URLSearchParams();

    if (params.excludeZero) queryParams.append("excludeZero", "true");
    if (params.filter) queryParams.append("filter", params.filter);
    if (params.keyword) queryParams.append("keyword", params.keyword);
    if (params.page !== undefined)
        queryParams.append("page", String(params.page));
    if (params.size !== undefined)
        queryParams.append("size", String(params.size));

    const queryString = queryParams.toString();
    const endpoint = `/stores/${storeId}/items${queryString ? `?${queryString}` : ""}`;

    return api.get<ItemListResponse>(endpoint);
}

/**
 * 아이템 생성
 * POST /stores/{storeId}/items
 */
export async function createItem(
    data: CreateItemRequest,
    storeId: number
) {
    return api.post<CreateItemResponse>(`/stores/${ensureStoreId(storeId)}/items`, data);
}

/**
 * 아이템 상세 조회
 * GET /stores/{storeId}/items/{itemId}
 */
export async function getItemDetail(
    itemId: number,
    storeId: number
) {
    return api.get<ItemDetailResponse>(`/stores/${ensureStoreId(storeId)}/items/${itemId}`);
}

/**
 * 아이템 수정
 * PUT /stores/{storeId}/items/{itemId}
 */
export async function updateItem(
    itemId: number,
    data: UpdateItemRequest,
    storeId: number
) {
    return api.put<void>(`/stores/${ensureStoreId(storeId)}/items/${itemId}`, data);
}

/**
 * 아이템 삭제
 * DELETE /stores/{storeId}/items/{itemId}
 */
export async function deleteItem(
    itemId: number,
    storeId: number
) {
    return api.delete<void>(`/stores/${ensureStoreId(storeId)}/items/${itemId}`);
}

/**
 * 아이템 즐겨찾기 토글
 * PATCH /stores/{storeId}/items/{itemId}/pin
 */
export async function toggleItemPin(
    itemId: number,
    storeId: number
) {
    return api.patch<void>(`/stores/${ensureStoreId(storeId)}/items/${itemId}/pin`);
}

/**
 * 재고 입고 처리
 * POST /stores/{storeId}/items/{itemId}/stock/in
 */
export async function stockIn(
    itemId: number,
    data: StockInOutRequest,
    storeId: number
) {
    return api.post<StockInOutResponse>(
        `/stores/${ensureStoreId(storeId)}/items/${itemId}/stock/in`,
        data,
        { asJson: true }
    );
}

/**
 * 재고 출고 처리
 * POST /stores/{storeId}/items/{itemId}/stock/out
 */
export async function stockOut(
    itemId: number,
    data: StockInOutRequest,
    storeId: number
) {
    return api.post<StockInOutResponse>(
        `/stores/${ensureStoreId(storeId)}/items/${itemId}/stock/out`,
        data,
        { asJson: true }
    );
}

/**
 * 재고 직접 조정
 * POST /stores/{storeId}/items/{itemId}/stock/adjust
 */
export async function stockAdjust(
    itemId: number,
    data: StockAdjustRequest,
    storeId: number
) {
    return api.post<StockAdjustResponse>(
        `/stores/${ensureStoreId(storeId)}/items/${itemId}/stock/adjust`,
        data,
        { asJson: true }
    );
}
