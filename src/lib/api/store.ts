import { api } from "./client";
import type { StoreDetailResponse } from "@/types/store";

/**
 * 점포 정보 조회
 * GET /stores/me
 */
export async function getStoreDetail() {
    return api.get<StoreDetailResponse>(`/stores/me`);
}
