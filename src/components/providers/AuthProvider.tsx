"use client";

import { SessionProvider, signOut, useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useRef } from "react";

const PROTECTED_PATHS = [
    "/home",
    "/items",
    "/settings",
    "/schedule",
    "/board",
    "/request",
    "/alba",
];

function AuthGuard({ children }: { children: ReactNode }) {
    const { data: session, status } = useSession();
    const router = useRouter();
    const pathname = usePathname();
    const validatingRef = useRef(false);

    useEffect(() => {
        const isProtectedPath = PROTECTED_PATHS.some((path) => pathname.startsWith(path));
        if (!isProtectedPath) return;
        if (status === "loading") return;

        if (status === "unauthenticated") {
            router.replace("/login");
            return;
        }

        // NextAuth는 인증 상태지만 백엔드 세션이 없으면 즉시 정리
        if (!session?.backendSessionId) {
            signOut({ callbackUrl: "/login" });
            return;
        }

        // backendSessionId가 있어도 실제 백엔드 세션이 만료됐을 수 있으므로 검증
        if (validatingRef.current) return;
        validatingRef.current = true;

        fetch("/api/backend/auth/session/me", { method: "GET", cache: "no-store" })
            .then((res) => {
                if (!res.ok) {
                    signOut({ callbackUrl: "/login" });
                }
            })
            .catch(() => {
                signOut({ callbackUrl: "/login" });
            })
            .finally(() => {
                validatingRef.current = false;
            });
    }, [status, session, pathname, router]);

    return <>{children}</>;
}

export function AuthProvider({ children }: { children: ReactNode }) {
    return (
        <SessionProvider>
            <AuthGuard>{children}</AuthGuard>
        </SessionProvider>
    );
}

