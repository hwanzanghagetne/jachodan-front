"use client";

import { useLayout } from "@/components/layouts/provider/LayoutProvider";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getUserDetail, getStoreDetail } from "@/lib/api";
import type { UserDetailResponse } from "@/types/user";
import type { StoreDetailResponse } from "@/types/store";
import { LogOut } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useState } from "react";

const PROVIDER_LABEL: Record<string, string> = {
    LOCAL: "이메일",
    GOOGLE: "구글",
    KAKAO: "카카오",
};

export default function SettingsPage() {
    const { setHeaderTitle } = useLayout();
    const { data: session, status } = useSession();

    const [user, setUser] = useState<UserDetailResponse | null>(null);
    const [store, setStore] = useState<StoreDetailResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isSigningOut, setIsSigningOut] = useState(false);

    useEffect(() => {
        setHeaderTitle("마이페이지");
    }, [setHeaderTitle]);

    useEffect(() => {
        if (status === "loading") return;

        const userId = session?.userId;
        const storeId = session?.storeId;

        if (!userId || !storeId) {
            setIsLoading(false);
            setError("로그인 정보를 확인할 수 없습니다.");
            return;
        }

        (async () => {
            setIsLoading(true);
            setError(null);

            const [userRes, storeRes] = await Promise.all([
                getUserDetail(userId),
                getStoreDetail(storeId),
            ]);

            if (userRes.data) setUser(userRes.data);
            if (storeRes.data) setStore(storeRes.data);
            if (!userRes.data || !storeRes.data) {
                setError(userRes.error || storeRes.error || "정보를 불러오지 못했습니다.");
            }

            setIsLoading(false);
        })();
    }, [session?.userId, session?.storeId, status]);

    const handleLogout = async () => {
        if (isSigningOut) return;

        setIsSigningOut(true);
        try {
            await fetch("/api/backend/auth/session/logout", {
                method: "POST",
                cache: "no-store",
            });
        } catch {
            // 백엔드 로그아웃 실패여도 프론트 세션은 정리
        } finally {
            await signOut({ callbackUrl: "/login" });
        }
    };

    if (isLoading) {
        return <div className="p-6 text-muted-foreground">불러오는 중...</div>;
    }

    if (error || !user || !store) {
        return <div className="p-6 text-destructive">{error || "정보를 불러오지 못했습니다."}</div>;
    }

    const address = [store.storeAdd1, store.storeAdd2].filter(Boolean).join(" ");

    return (
        <div className="p-6 space-y-6 max-w-2xl">
            <section className="rounded-lg border p-5 space-y-4">
                <h2 className="text-lg font-semibold">계정 정보</h2>
                <dl className="space-y-3 text-sm">
                    <div className="flex justify-between">
                        <dt className="text-muted-foreground">이름</dt>
                        <dd>{user.userName}</dd>
                    </div>
                    <div className="flex justify-between">
                        <dt className="text-muted-foreground">이메일</dt>
                        <dd>{user.userMail}</dd>
                    </div>
                    <div className="flex justify-between">
                        <dt className="text-muted-foreground">전화번호</dt>
                        <dd>{user.userPhone || "-"}</dd>
                    </div>
                    <div className="flex justify-between items-center">
                        <dt className="text-muted-foreground">연동된 로그인</dt>
                        <dd className="flex gap-1">
                            {user.providers.map((provider) => (
                                <span
                                    key={provider}
                                    className="rounded bg-muted px-2 py-0.5 text-xs font-medium"
                                >
                                    {PROVIDER_LABEL[provider] ?? provider}
                                </span>
                            ))}
                        </dd>
                    </div>
                </dl>
            </section>

            <section className="rounded-lg border p-5 space-y-4">
                <h2 className="text-lg font-semibold">매장 정보</h2>
                <dl className="space-y-3 text-sm">
                    <div className="flex justify-between">
                        <dt className="text-muted-foreground">매장명</dt>
                        <dd>{store.storeName}</dd>
                    </div>
                    <div className="flex justify-between">
                        <dt className="text-muted-foreground">매장 연락처</dt>
                        <dd>{store.storeTel || "-"}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                        <dt className="text-muted-foreground shrink-0">주소</dt>
                        <dd className="text-right">{address || "-"}</dd>
                    </div>
                </dl>
            </section>

            <Separator />

            <Button
                type="button"
                variant="outline"
                disabled={isSigningOut}
                onClick={handleLogout}
                className="gap-2"
            >
                <LogOut className="h-4 w-4" />
                로그아웃
            </Button>
        </div>
    );
}
