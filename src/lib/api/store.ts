import { api } from "./client";
import type { StoreDetailResponse } from "@/types/store";

/**
 * 점포 정보 조회
 * GET /stores/{storeId}
 */
export async function getStoreDetail(storeId: number) {
    return api.get<StoreDetailResponse>(`/stores/${storeId}`);
}
