import { api } from "./client";
import type { UserDetailResponse } from "@/types/user";

/**
 * 유저 정보 조회
 * GET /users/{userId}
 */
export async function getUserDetail(userId: number) {
    return api.get<UserDetailResponse>(`/users/${userId}`);
}
