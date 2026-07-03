export interface Store {
    storeId: number;
    storeName: string;
    storeAdd?: string;
    storeTel?: string;
    createdAt: string;
    updatedAt?: string;
}

// GET /stores/{storeId}
export interface StoreDetailResponse {
    storeId: number;
    storeName: string;
    storeAdd1?: string;
    storeAdd2?: string;
    storeTel?: string;
}