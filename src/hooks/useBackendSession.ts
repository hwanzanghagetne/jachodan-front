import { useEffect, useState } from "react";

interface BackendSessionMeResponse {
    userId: number;
    storeId: number;
    userName: string;
    redirectUrl: string | null;
    provider: string;
}

export function useBackendSession() {
    const [data, setData] = useState<BackendSessionMeResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let active = true;

        const fetchSessionMe = async () => {
            try {
                const response = await fetch("/api/backend/auth/session/me", {
                    method: "GET",
                    cache: "no-store",
                });

                if (!response.ok) {
                    if (active) setData(null);
                    return;
                }

                const json = (await response.json()) as BackendSessionMeResponse;
                if (active) setData(json);
            } catch {
                if (active) setData(null);
            } finally {
                if (active) setIsLoading(false);
            }
        };

        fetchSessionMe();

        return () => {
            active = false;
        };
    }, []);

    return {
        sessionMe: data,
        storeId: data?.storeId,
        userId: data?.userId,
        isLoading,
    };
}
