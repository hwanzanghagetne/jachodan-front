import { api } from "./client";
import type { AlbaListItemResponse, RegisterAlbaRequest, RegisterAlbaResponse } from "@/types/alba";

/**
 * 스토어별 알바 리스트 조회
 * GET /stores/{storeId}/albas
 */
export async function getAlbaList(storeId: number) {
    const endpoint = `/stores/${storeId}/albas`;
    return api.get<AlbaListItemResponse[]>(endpoint);
}

/**
 * 스토어별 알바 등록
 * POST /stores/{storeId}/albas
 */
export async function registerAlba(data: RegisterAlbaRequest) {
    const endpoint = `/stores/${data.storeId}/albas`;

    const formData = new FormData();
    formData.append("albaName", data.albaName);
    formData.append("albaPhone", data.albaPhone);
    formData.append("albaStatus", data.albaStatus);
    if (data.albaEmail?.trim()) {
        formData.append("albaEmail", data.albaEmail.trim());
    }
    if (data.scheduleTimes?.length) {
        data.scheduleTimes.forEach((scheduleTime) => {
            formData.append("scheduleTimes", scheduleTime);
        });
    }

    if (data.file) {
        formData.append("file", data.file);
    }

    return api.post<RegisterAlbaResponse>(endpoint, formData);
}

/**
 * 스토어별 알바 삭제 (소프트 삭제)
 * DELETE /stores/{storeId}/albas/{albaId}
 */
export async function deleteAlba(storeId: number, albaId: number) {
    return api.delete<void>(`/stores/${storeId}/albas/${albaId}`);
}
