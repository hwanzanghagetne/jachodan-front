"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { signupSchema, SignupValues } from "@/lib/schemas/user.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import Link from "next/link";
import Script from "next/script";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { UserFormField } from "../_components/UserFormField";
import { toast } from "sonner";
import { useUserFormError } from "@/hooks/useUserFormError";
import { formatPhoneNumber } from "@/lib/utils/phone";

interface DaumPostcodeData {
    address: string;
    roadAddress: string;
    jibunAddress: string;
    zonecode: string;
}

declare global {
    interface Window {
        daum?: {
            Postcode: new (options: { oncomplete: (data: DaumPostcodeData) => void }) => { open: () => void };
        };
    }
}

function SignupForm() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const socialToken = searchParams.get("socialToken") || "";
    const socialProvider = searchParams.get("provider") || "";
    const socialEmail = searchParams.get("email") || "";
    const socialName = searchParams.get("name") || "";
    const isSocialSignup = Boolean(socialToken);

    const {
        register,
        handleSubmit,
        setValue,
        setFocus,
        getValues,
        formState: { errors },
    } = useForm<SignupValues>({
        resolver: zodResolver(signupSchema),
        shouldFocusError: true,
        defaultValues: {
            email: "",
            password: "",
            userName: "",
            userPhone: "",
            storeName: "",
            storeCall: "",
            storeAdd: "",
            storeDetailAdd: "",
        },
    });

    useEffect(() => {
        if (isSocialSignup) {
            if (socialEmail) setValue("email", socialEmail);
            if (socialName) setValue("userName", socialName);
        }
    }, [isSocialSignup, socialEmail, socialName, setValue]);

    const [isCodeSent, setIsCodeSent] = useState(false);
    const [verificationCode, setVerificationCode] = useState("");
    const [isVerified, setIsVerified] = useState(false);
    const [remainingTime, setRemainingTime] = useState(0);
    const [canResend, setCanResend] = useState(false);
    const [hasSentBefore, setHasSentBefore] = useState(false);
    const [isSendingCode, setIsSendingCode] = useState(false);
    const [isVerifyingCode, setIsVerifyingCode] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const resendTimerRef = useRef<NodeJS.Timeout | null>(null);

    const clearTimers = useCallback(() => {
        if (timerRef.current) clearInterval(timerRef.current);
        if (resendTimerRef.current) clearTimeout(resendTimerRef.current);
    }, []);

    useEffect(() => {
        return () => clearTimers();
    }, [clearTimers]);

    const startTimers = useCallback(() => {
        clearTimers();
        setRemainingTime(180);
        setCanResend(false);
        setIsVerified(false);
        setVerificationCode("");

        timerRef.current = setInterval(() => {
            setRemainingTime((prev) => {
                if (prev <= 1) {
                    if (timerRef.current) clearInterval(timerRef.current);
                    toast.error("인증 유효시간이 종료되었습니다. 인증코드를 재발송해주세요.");
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        resendTimerRef.current = setTimeout(() => {
            setCanResend(true);
        }, 10000);
    }, [clearTimers]);

    const handleSendCode = async () => {
        if (isSendingCode) return;

        const email = getValues("email");
        if (!email) {
            toast.error("이메일을 입력해주세요.");
            return;
        }

        setIsSendingCode(true);
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/email/send`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => null);
                toast.error(data?.message || "인증코드 발송에 실패했습니다.");
                return;
            }

            const isResend = hasSentBefore;
            setIsCodeSent(true);
            setHasSentBefore(true);
            startTimers();
            toast.success(isResend ? "인증코드가 재발송되었습니다." : "인증코드가 발송되었습니다.");
        } catch {
            toast.error("서버 연결에 실패했습니다.");
        } finally {
            setIsSendingCode(false);
        }
    };

    const handleVerifyCode = async () => {
        if (isVerifyingCode) return;

        if (remainingTime <= 0) {
            toast.error("인증 유효시간이 종료되었습니다. 인증코드를 재발송해주세요.");
            return;
        }

        setIsVerifyingCode(true);
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/email/verify`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: getValues("email"), code: verificationCode }),
            });

            if (!res.ok) {
                toast.error("인증코드가 일치하지 않습니다.");
                return;
            }

            clearTimers();
            setIsVerified(true);
            toast.success("인증코드가 확인되었습니다.");
        } catch {
            toast.error("서버 연결에 실패했습니다.");
        } finally {
            setIsVerifyingCode(false);
        }
    };

    const handleSearchAddress = () => {
        if (!window.daum?.Postcode) {
            toast.error("주소 검색을 불러오는 중입니다. 잠시 후 다시 시도해주세요.");
            return;
        }

        new window.daum.Postcode({
            oncomplete: (data) => {
                setValue("storeAdd", data.roadAddress || data.address, { shouldValidate: true });
                setFocus("storeDetailAdd");
            },
        }).open();
    };

    const { showErrors } = useUserFormError<SignupValues>({
        title: "입력 정보를 확인해주세요",
        duration: 5000,
    });

    const onSubmit = async (values: SignupValues) => {
        if (!isSocialSignup && !values.password) {
            toast.error("비밀번호를 입력해주세요.");
            return;
        }
        if (isSubmitting) return;

        setIsSubmitting(true);
        try {
            if (isSocialSignup && socialProvider) {
                const result = await signIn("credentials", {
                    mode: "social-signup",
                    signupToken: socialToken,
                    provider: socialProvider,
                    email: socialEmail,
                    userName: values.userName,
                    userPhone: values.userPhone,
                    storeName: values.storeName,
                    storeTel: values.storeCall,
                    storeAdd1: values.storeAdd,
                    storeAdd2: values.storeDetailAdd,
                    redirect: false,
                });

                if (!result || result.error) {
                    toast.error("회원가입에 실패했습니다.");
                    return;
                }

                toast.success("가입이 완료되었습니다.");
                router.push("/home");
                return;
            }

            const res = await fetch("/api/backend/onboarding/owner-signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    account: {
                        email: values.email,
                        password: values.password,
                        userName: values.userName,
                        userPhone: values.userPhone,
                    },
                    store: {
                        storeName: values.storeName,
                        storeTel: values.storeCall,
                        storeAdd1: values.storeAdd,
                        storeAdd2: values.storeDetailAdd,
                    },
                }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => null);
                toast.error(data?.message || "회원가입에 실패했습니다.");
                return;
            }

            toast.success("회원가입 성공");
            router.push("/login");
        } catch {
            toast.error("서버 연결에 실패했습니다.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex items-center justify-center p-6 pt-14">
            <Script src="https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js" strategy="afterInteractive" />
            <div className="flex flex-col items-center w-full max-w-sm gap-4">
                <div className="text-2xl font-bold">{isSocialSignup ? "추가 정보 입력" : "회원가입"}</div>

                {isSocialSignup && (
                    <p className="text-sm text-center text-muted-foreground">
                        소셜 로그인 인증이 완료되었습니다. 서비스 이용에 필요한 점주/매장 정보를 입력해주세요.
                    </p>
                )}

                <form className="flex flex-col w-full gap-4" autoComplete="off" onSubmit={handleSubmit(onSubmit, showErrors)}>
                    <input type="text" name="fake-username" autoComplete="username" tabIndex={-1} className="hidden" aria-hidden="true" />
                    <input type="password" name="fake-password" autoComplete="current-password" tabIndex={-1} className="hidden" aria-hidden="true" />

                    <div className="flex flex-col gap-1">
                        <label htmlFor="email" className="text-sm font-medium">
                            이메일<span className="pl-1 text-destructive">*</span>
                        </label>
                        <div className="flex gap-2">
                            <Input
                                id="email"
                                type="email"
                                placeholder="email@mail.com"
                                disabled={isSocialSignup}
                                autoComplete="section-signup email"
                                {...register("email")}
                            />
                            {!isSocialSignup && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="shrink-0"
                                    disabled={isSendingCode || isVerified || (isCodeSent && !canResend)}
                                    onClick={handleSendCode}
                                >
                                    {hasSentBefore ? "재발송" : "인증 요청"}
                                </Button>
                            )}
                        </div>
                        {isSocialSignup && (
                            <p className="text-xs text-muted-foreground">
                                소셜 계정에서 인증된 이메일입니다.
                            </p>
                        )}
                        {errors.email?.message && (
                            <p className="text-sm text-destructive">{errors.email.message}</p>
                        )}
                    </div>

                    {!isSocialSignup && (
                        <UserFormField
                            label="비밀번호"
                            type="password"
                            register={register("password")}
                            placeholder="8자 이상 입력"
                            error={errors.password?.message}
                            autoComplete="section-signup new-password"
                            required
                        />
                    )}

                    {!isSocialSignup && isCodeSent && (
                        <div className="flex flex-col gap-2">
                            {!isVerified && remainingTime > 0 && (
                                <p className="text-sm text-muted-foreground">
                                    인증코드 유효시간{" "}
                                    <span className={remainingTime <= 30 ? "text-destructive font-medium" : "font-medium"}>
                                        {String(Math.floor(remainingTime / 60)).padStart(2, "0")}:
                                        {String(remainingTime % 60).padStart(2, "0")}
                                    </span>
                                </p>
                            )}
                            {!isVerified && remainingTime <= 0 && (
                                <p className="text-sm text-destructive">
                                    인증 유효시간이 종료되었습니다.
                                </p>
                            )}
                            <div className="flex gap-2">
                                <Input
                                    placeholder="인증코드를 입력하세요"
                                    autoComplete="section-signup one-time-code"
                                    value={verificationCode}
                                    onChange={(e) => setVerificationCode(e.target.value)}
                                    disabled={isVerified || remainingTime <= 0}
                                />
                                <Button
                                    type="button"
                                    variant="secondary"
                                    className="shrink-0"
                                    disabled={isVerifyingCode || isVerified || remainingTime <= 0 || !verificationCode}
                                    onClick={handleVerifyCode}
                                >
                                    {isVerified ? "인증 완료" : "확인"}
                                </Button>
                            </div>
                        </div>
                    )}

                    <UserFormField
                        label="이름"
                        type="text"
                        register={register("userName")}
                        placeholder="홍길동"
                        error={errors.userName?.message}
                        autoComplete="section-profile name"
                        required
                    />
                    <UserFormField
                        label="개인번호"
                        type="tel"
                        register={register("userPhone")}
                        placeholder="010-0000-0000"
                        error={errors.userPhone?.message}
                        autoComplete="section-profile tel"
                        formatter={formatPhoneNumber}
                        maxLength={13}
                        required
                    />

                    <Separator />

                    <UserFormField
                        label="상호"
                        type="text"
                        register={register("storeName")}
                        placeholder="OO치킨 OO점"
                        error={errors.storeName?.message}
                        autoComplete="section-store organization"
                        required
                    />
                    <UserFormField
                        label="매장 연락처"
                        type="tel"
                        register={register("storeCall")}
                        placeholder="02-0000-0000"
                        error={errors.storeCall?.message}
                        autoComplete="section-store tel"
                        formatter={formatPhoneNumber}
                        maxLength={13}
                        required
                    />
                    <div className="flex flex-col gap-1">
                        <label htmlFor="storeAdd" className="text-sm font-medium">
                            주소
                        </label>
                        <div className="flex gap-2">
                            <Input
                                id="storeAdd"
                                placeholder="주소 검색을 눌러주세요"
                                autoComplete="section-store address-line1"
                                readOnly
                                {...register("storeAdd")}
                            />
                            <Button type="button" variant="outline" className="shrink-0" onClick={handleSearchAddress}>
                                주소 검색
                            </Button>
                        </div>
                        {errors.storeAdd?.message && (
                            <p className="text-sm text-destructive">{errors.storeAdd.message}</p>
                        )}
                    </div>
                    <UserFormField
                        label="상세 주소"
                        type="text"
                        register={register("storeDetailAdd")}
                        placeholder="0층 0호"
                        autoComplete="section-store address-line2"
                    />

                    <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                        {isSocialSignup ? "가입 완료" : "회원가입"}
                    </Button>
                </form>

                <Link href="/login" className="pt-3 text-sm text-muted-foreground hover:underline">
                    로그인
                </Link>
            </div>
        </div>
    );
}

export default function JoinPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center p-6 pt-14">로딩중...</div>}>
            <SignupForm />
        </Suspense>
    );
}
