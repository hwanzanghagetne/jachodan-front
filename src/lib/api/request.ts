import { api } from "./client";
import type { CreateRequestDto, GetRequestsParams, RequestDetailResponse, RequestListResponse, UpdateRequestDto, UpdateRequestStatusDto } from "@/types/item";

function ensureStoreId(storeId?: number) {
    if (!storeId) {
        throw new Error("storeId is required");
    }
    return storeId;
}

/**
 * 요청 목록 조회
 * GET /stores/{storeId}/requests
 */
export async function getRequests(params: Partial<GetRequestsParams> = {}) {
    const storeId = ensureStoreId(params.storeId);
    const queryParams = new URLSearchParams();

    if (params.page !== undefined)
        queryParams.append("page", String(params.page));
    if (params.size !== undefined)
        queryParams.append("size", String(params.size));
    if (params.requestStatus)
        queryParams.append("requestStatus", params.requestStatus);
    if (params.type) queryParams.append("type", params.type);

    const queryString = queryParams.toString();
    const endpoint = `/stores/${storeId}/requests${queryString ? `?${queryString}` : ""}`;

    return api.get<RequestListResponse>(endpoint);
}

/**
 * 요청 상세 조회
 * GET /stores/{storeId}/requests/{requestId}
 */
export async function getRequestDetail(
    requestId: number,
    storeId: number
) {
    return api.get<RequestDetailResponse>(
        `/stores/${ensureStoreId(storeId)}/requests/${requestId}`
    );
}

/**
 * 요청 수정
 * PUT /stores/{storeId}/requests/{requestId}
 */
export async function updateRequest(
    requestId: number,
    dto: UpdateRequestDto,
    storeId: number
) {
    return api.put(
        `/stores/${ensureStoreId(storeId)}/requests/${requestId}`,
        dto,
        { asJson: true }
    );
}

/**
 * 요청 삭제
 * DELETE /stores/{storeId}/requests/{requestId}
 */
export async function deleteRequest(
    requestId: number,
    storeId: number
) {
    return api.delete(`/stores/${ensureStoreId(storeId)}/requests/${requestId}`);
}

/**
 * 요청 상태 수정
 * PATCH /stores/{storeId}/requests/{requestId}/status
 */
export async function updateRequestStatus(
    requestId: number,
    dto: UpdateRequestStatusDto,
    storeId: number
) {
    return api.patch(
        `/stores/${ensureStoreId(storeId)}/requests/${requestId}/status`,
        dto,
        { asJson: true }
    );
}

/**
 * 요청 생성
 * POST /stores/{storeId}/requests
 */
export async function createRequests(
    dto: CreateRequestDto,
    storeId: number
) {
    return api.post<number>(
        `/stores/${ensureStoreId(storeId)}/requests`,
        dto,
        { asJson: true }
    );
}
