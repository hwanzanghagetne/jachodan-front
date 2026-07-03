"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";

function LoginContent() {
    const searchParams = useSearchParams();
    const error = searchParams.get("error");

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [localError, setLocalError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleLocalLogin = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLocalError(null);

        if (!email.trim() || !password) {
            setLocalError("이메일과 비밀번호를 입력해주세요.");
            return;
        }

        try {
            setIsSubmitting(true);
            const result = await signIn("credentials", {
                email: email.trim(),
                password,
                redirect: false,
                callbackUrl: "/home",
            });

            if (!result || result.error) {
                setLocalError("이메일 또는 비밀번호가 올바르지 않습니다.");
                return;
            }

            window.location.href = result.url || "/home";
        } catch {
            setLocalError("로그인 중 오류가 발생했습니다.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex items-center justify-center p-6 pt-14">
            <div className="flex flex-col items-center w-full max-w-sm gap-4">
                <div className="mb-4 text-2xl font-bold">로그인</div>

                {error && (
                    <div className="w-full p-3 text-sm text-destructive bg-destructive/10 rounded-md">
                        {error === "OAuthCallback" && "소셜 로그인에 실패했습니다. 다시 시도해주세요."}
                        {error === "AccessDenied" && "접근이 거부되었습니다."}
                        {error === "KakaoConsentRequired" && "카카오 이메일 동의 후 다시 시도해주세요."}
                        {error === "CredentialsSignin" && "이메일 또는 비밀번호가 올바르지 않습니다."}
                        {![
                            "OAuthCallback",
                            "AccessDenied",
                            "KakaoConsentRequired",
                            "CredentialsSignin",
                        ].includes(error) && "로그인 중 오류가 발생했습니다."}
                    </div>
                )}

                <form className="flex flex-col w-full gap-2" onSubmit={handleLocalLogin}>
                    <Input
                        type="email"
                        placeholder="이메일"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                    />
                    <Input
                        type="password"
                        placeholder="비밀번호"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                    />
                    <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                        {isSubmitting ? "로그인 중..." : "이메일로 로그인"}
                    </Button>
                </form>

                {localError && (
                    <div className="w-full p-3 text-sm text-destructive bg-destructive/10 rounded-md">
                        {localError}
                    </div>
                )}

                <div className="w-full">
                    <Separator className="my-2" />
                    <p className="text-xs text-center text-muted-foreground">또는 소셜 로그인</p>
                </div>

                <div className="flex flex-col w-full gap-3">
                    <Button
                        type="button"
                        size="lg"
                        className="w-full bg-white hover:bg-gray-100 text-gray-700 border border-gray-300"
                        onClick={() => signIn("google", { callbackUrl: "/home" })}
                    >
                        구글로 로그인
                    </Button>

                    <Button
                        type="button"
                        size="lg"
                        className="w-full bg-[#FEE500] hover:bg-[#FDD800] text-[#191919]"
                        onClick={() => signIn("kakao", { callbackUrl: "/home" })}
                    >
                        카카오로 로그인
                    </Button>
                </div>

                <Separator />

                <Link href="/signup" className="text-sm text-muted-foreground hover:underline">
                    회원가입
                </Link>
            </div>
        </div>
    );
}

export default function Login() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center p-6 pt-14">로딩중...</div>}>
            <LoginContent />
        </Suspense>
    );
}

