"use client";

import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useLayout } from "@/components/layouts/provider/LayoutProvider";
import { signOut, useSession } from "next-auth/react";
import { LogOut } from "lucide-react";
import { useState } from "react";

type WorkspaceHeaderProps = {
    defaultTitle?: string;
};

export function WorkspaceHeader({ defaultTitle }: WorkspaceHeaderProps) {
    const { headerTitle } = useLayout();
    const { status } = useSession();
    const [isSigningOut, setIsSigningOut] = useState(false);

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

    return (
        <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height) bg-sidebar">
            <div className="flex w-full items-center justify-between px-4 lg:px-4">
                <div className="flex items-center gap-1 lg:gap-2">
                    <SidebarTrigger className="-ml-1" />
                    <Separator orientation="vertical" className="mx-2 data-[orientation=vertical]:h-4" />
                    {headerTitle || defaultTitle}
                </div>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={status === "loading" || isSigningOut}
                    onClick={handleLogout}
                    className="gap-1"
                >
                    <LogOut className="h-4 w-4" />
                    로그아웃
                </Button>
            </div>
        </header>
    );
}
