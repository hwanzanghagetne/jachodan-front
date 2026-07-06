import NextAuth from "next-auth";
import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import KakaoProvider from "next-auth/providers/kakao";
import CredentialsProvider from "next-auth/providers/credentials";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://localhost:8080";

export const authOptions: NextAuthOptions = {
    providers: [
        CredentialsProvider({
            name: "credentials",
            credentials: {
                email: { label: "Email", type: "text" },
                password: { label: "Password", type: "password" },
                mode: { label: "Mode", type: "text" },
                signupToken: { label: "Signup Token", type: "text" },
                provider: { label: "Provider", type: "text" },
                userName: { label: "User Name", type: "text" },
                userPhone: { label: "User Phone", type: "text" },
                storeName: { label: "Store Name", type: "text" },
                storeTel: { label: "Store Tel", type: "text" },
                storeAdd1: { label: "Store Address 1", type: "text" },
                storeAdd2: { label: "Store Address 2", type: "text" },
            },
            async authorize(credentials) {
                if (credentials?.mode === "social-signup") {
                    return authorizeSocialSignup(credentials as Record<string, string>);
                }

                const email = credentials?.email?.trim();
                const password = credentials?.password;

                if (!email || !password) {
                    return null;
                }

                try {
                    const localRes = await fetch(`${BACKEND_URL}/auth/local/login`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email, password }),
                    });

                    if (!localRes.ok) {
                        const errorBody = await localRes.text();
                        console.error("local/login failed:", localRes.status, errorBody);
                        return null;
                    }

                    const localData = await localRes.json();
                    const sessionId = extractSessionIdFromHeaders(localRes.headers);
                    if (!sessionId || !localData?.storeId) {
                        console.error("local/login succeeded but session/store is missing");
                        return null;
                    }

                    return {
                        id: String(localData.userId),
                        name: localData.userName,
                        email,
                        provider: "LOCAL",
                        userId: localData.userId,
                        storeId: localData.storeId,
                        backendSessionId: sessionId,
                    };
                } catch (error) {
                    console.error("local/login error:", error);
                    return null;
                }
            },
        }),
        KakaoProvider({
            clientId: process.env.KAKAO_CLIENT_ID!,
            clientSecret: process.env.KAKAO_CLIENT_SECRET!,
            authorization: {
                params: {
                    scope: "profile_nickname account_email",
                },
            },
        }),
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        }),
    ],
    callbacks: {
        async signIn({ account }) {
            if (!account?.access_token || !account?.provider) {
                return true;
            }

            try {
                const completeRes = await fetch(
                    `${BACKEND_URL}/auth/social/complete`,
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            provider: account.provider.toUpperCase(),
                            accessToken: account.access_token,
                        }),
                    }
                );

                if (completeRes.status === 202) {
                    const signupData = await completeRes.json();
                    const params = new URLSearchParams({
                        provider: account.provider,
                        socialToken: signupData.signupToken ?? "",
                    });

                    if (signupData.email) params.set("email", signupData.email);
                    if (signupData.displayName) params.set("name", signupData.displayName);

                    return `/signup?${params.toString()}`;
                }

                if (!completeRes.ok) {
                    const errorBody = await completeRes.text();
                    console.error("social/complete failed:", completeRes.status, errorBody);
                    if (account.provider === "kakao" && completeRes.status === 400) {
                        return "/login?error=KakaoConsentRequired";
                    }
                    return false;
                }

                const completeData = await completeRes.json();

                const sessionId = extractSessionIdFromHeaders(completeRes.headers);
                if (!sessionId) {
                    console.error("social/complete succeeded but JSESSIONID is missing");
                    return false;
                }
                if (!completeData?.storeId) {
                    console.error("social/complete succeeded but storeId is missing");
                    return "/signup?reason=store_required";
                }

                (account as Record<string, unknown>).backendSessionId = sessionId;
                (account as Record<string, unknown>).storeId = completeData.storeId;
                (account as Record<string, unknown>).userId = completeData.userId;

                return true;
            } catch (error) {
                console.error("Backend auth error:", error);
                return false;
            }
        },

        async jwt({ token, account, user }) {
            if (account) {
                token.accessToken = account.access_token;
                if (account.provider === "credentials") {
                    const authUser = user as unknown as Record<string, unknown> | undefined;
                    token.provider = (authUser?.provider as string | undefined) ?? "LOCAL";
                    token.backendSessionId = authUser?.backendSessionId as string | undefined;
                    token.storeId = authUser?.storeId as number | undefined;
                    token.userId = authUser?.userId as number | undefined;
                } else {
                    token.provider = account.provider;
                    token.backendSessionId = (account as Record<string, unknown>).backendSessionId as string | undefined;
                    token.storeId = (account as Record<string, unknown>).storeId as number | undefined;
                    token.userId = (account as Record<string, unknown>).userId as number | undefined;
                }
            }
            return token;
        },

        async session({ session, token }) {
            session.provider = token.provider;
            const hasBackendSession =
                typeof token.backendSessionId === "string" &&
                token.backendSessionId.length > 0;
            session.backendSessionId = hasBackendSession ? token.backendSessionId : undefined;
            session.storeId = hasBackendSession ? token.storeId : undefined;
            session.userId = hasBackendSession ? token.userId : undefined;
            return session;
        },

        async redirect({ url, baseUrl }) {
            if (url.startsWith("/")) return `${baseUrl}${url}`;
            if (url.startsWith(baseUrl)) return url;
            return `${baseUrl}/home`;
        },
    },
    pages: {
        signIn: "/login",
        error: "/login",
    },
    events: {
        async signOut(message) {
            const backendSessionId =
                typeof message.token?.backendSessionId === "string"
                    ? message.token.backendSessionId
                    : undefined;

            if (!backendSessionId) return;

            try {
                await fetch(`${BACKEND_URL}/auth/session/logout`, {
                    method: "POST",
                    headers: {
                        Cookie: `JSESSIONID=${backendSessionId}`,
                    },
                });
            } catch (error) {
                console.error("backend logout failed:", error);
            }
        },
    },
};

function extractSessionId(setCookie: string | null): string | undefined {
    if (!setCookie) return undefined;
    const match = setCookie.match(/JSESSIONID=([^;,\s]+)/);
    return match?.[1];
}

function extractSessionIdFromHeaders(headers: Headers): string | undefined {
    const extendedHeaders = headers as Headers & {
        getSetCookie?: () => string[];
    };

    if (typeof extendedHeaders.getSetCookie === "function") {
        const cookies = extendedHeaders.getSetCookie();
        for (const cookie of cookies) {
            const sessionId = extractSessionId(cookie);
            if (sessionId) return sessionId;
        }
    }

    return extractSessionId(headers.get("set-cookie"));
}

async function authorizeSocialSignup(credentials: Record<string, string> | undefined) {
    const signupToken = credentials?.signupToken;
    const provider = credentials?.provider;

    if (!signupToken || !provider) {
        return null;
    }

    try {
        const res = await fetch(`${BACKEND_URL}/onboarding/social-owner-signup`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                signupToken,
                account: {
                    userName: credentials.userName,
                    userPhone: credentials.userPhone,
                },
                store: {
                    storeName: credentials.storeName,
                    storeTel: credentials.storeTel,
                    storeAdd1: credentials.storeAdd1,
                    storeAdd2: credentials.storeAdd2,
                },
            }),
        });

        if (!res.ok) {
            const errorBody = await res.text();
            console.error("social-owner-signup failed:", res.status, errorBody);
            return null;
        }

        const data = await res.json();
        const sessionId = extractSessionIdFromHeaders(res.headers);
        if (!sessionId || !data?.storeId) {
            console.error("social-owner-signup succeeded but session/store is missing");
            return null;
        }

        return {
            id: String(data.userId),
            name: data.userName,
            email: credentials.email,
            provider: provider.toUpperCase(),
            userId: data.userId,
            storeId: data.storeId,
            backendSessionId: sessionId,
        };
    } catch (error) {
        console.error("social-owner-signup error:", error);
        return null;
    }
}

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };

