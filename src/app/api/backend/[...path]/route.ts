import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { authOptions } from "../../auth/[...nextauth]/route";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://localhost:8080";

async function proxyRequest(
    request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> }
) {
    const { path } = await params;
    const session = await getServerSession(authOptions);
    const token = await getToken({
        req: request,
        secret: process.env.NEXTAUTH_SECRET,
    });
    const backendSessionId =
        session?.backendSessionId ??
        (typeof token?.backendSessionId === "string" ? token.backendSessionId : undefined);
    const targetPath = path.join("/");
    const url = new URL(`${BACKEND_URL}/${targetPath}`);

    request.nextUrl.searchParams.forEach((value, key) => {
        url.searchParams.set(key, value);
    });

    const contentType = request.headers.get("Content-Type") || "application/json";
    const isMultipart = contentType.includes("multipart/form-data");

    const headers: HeadersInit = {};
    headers["Content-Type"] = contentType;

    if (backendSessionId) {
        headers["Cookie"] = `JSESSIONID=${backendSessionId}`;
    }

    const fetchOptions: RequestInit = {
        method: request.method,
        headers,
        cache: "no-store",
    };

    if (request.method !== "GET" && request.method !== "HEAD") {
        try {
            if (isMultipart) {
                fetchOptions.body = Buffer.from(await request.arrayBuffer());
            } else {
                fetchOptions.body = await request.text();
            }
        } catch {
            // body가 없는 경우
        }
    }

    try {
        const res = await fetch(url.toString(), fetchOptions);
        const resContentType = res.headers.get("Content-Type") || "application/json";

        if (resContentType.startsWith("image/") || resContentType === "application/octet-stream") {
            const buffer = await res.arrayBuffer();
            return new NextResponse(buffer, {
                status: res.status,
                headers: {
                    "Content-Type": resContentType,
                    "Cache-Control": "no-store",
                },
            });
        }

        if (res.status === 204 || res.status === 205 || res.status === 304 || request.method === "HEAD") {
            return new NextResponse(null, {
                status: res.status,
                headers: { "Cache-Control": "no-store" },
            });
        }

        const data = await res.text();
        return new NextResponse(data, {
            status: res.status,
            headers: {
                "Content-Type": resContentType,
                "Cache-Control": "no-store",
            },
        });
    } catch {
        return NextResponse.json(
            { error: "Backend unavailable" },
            { status: 502, headers: { "Cache-Control": "no-store" } }
        );
    }
}

export async function GET(
    request: NextRequest,
    context: { params: Promise<{ path: string[] }> }
) {
    return proxyRequest(request, context);
}

export async function POST(
    request: NextRequest,
    context: { params: Promise<{ path: string[] }> }
) {
    return proxyRequest(request, context);
}

export async function PUT(
    request: NextRequest,
    context: { params: Promise<{ path: string[] }> }
) {
    return proxyRequest(request, context);
}

export async function DELETE(
    request: NextRequest,
    context: { params: Promise<{ path: string[] }> }
) {
    return proxyRequest(request, context);
}

export async function PATCH(
    request: NextRequest,
    context: { params: Promise<{ path: string[] }> }
) {
    return proxyRequest(request, context);
}
