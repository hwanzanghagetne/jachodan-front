import { api } from "./client";
import type { CreateRequestDto, GetRequestsParams, RequestDetailResponse, RequestListResponse, UpdateRequestDto, UpdateRequestStatusDto } from "@/types/item";

/**
 * 요청 목록 조회
 * GET /stores/requests
 */
export async function getRequests(params: Partial<GetRequestsParams> = {}) {
    const queryParams = new URLSearchParams();

    if (params.page !== undefined)
        queryParams.append("page", String(params.page));
    if (params.size !== undefined)
        queryParams.append("size", String(params.size));
    if (params.requestStatus)
        queryParams.append("requestStatus", params.requestStatus);
    if (params.type) queryParams.append("type", params.type);

    const queryString = queryParams.toString();
    const endpoint = `/stores/requests${queryString ? `?${queryString}` : ""}`;

    return api.get<RequestListResponse>(endpoint);
}

/**
 * 요청 상세 조회
 * GET /stores/requests/{requestId}
 */
export async function getRequestDetail(requestId: number) {
    return api.get<RequestDetailResponse>(`/stores/requests/${requestId}`);
}

/**
 * 요청 수정
 * PUT /stores/requests/{requestId}
 */
export async function updateRequest(requestId: number, dto: UpdateRequestDto) {
    return api.put(`/stores/requests/${requestId}`, dto, { asJson: true });
}

/**
 * 요청 삭제
 * DELETE /stores/requests/{requestId}
 */
export async function deleteRequest(requestId: number) {
    return api.delete(`/stores/requests/${requestId}`);
}

/**
 * 요청 상태 수정
 * PATCH /stores/requests/{requestId}/status
 */
export async function updateRequestStatus(
    requestId: number,
    dto: UpdateRequestStatusDto
) {
    return api.patch(`/stores/requests/${requestId}/status`, dto, {
        asJson: true,
    });
}

/**
 * 요청 생성
 * POST /stores/requests
 */
export async function createRequests(dto: CreateRequestDto) {
    return api.post<number>(`/stores/requests`, dto, { asJson: true });
}
