import { NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const sessionUrl = new URL("/api/auth/get-session", request.url);

  try {
    const response = await fetch(sessionUrl, {
      headers: {
        cookie: request.headers.get("cookie") || "",
      },
    });

    if (!response.ok) {
      return redirectToAuth(request);
    }

    const session = await response.json();

    if (!session || !session.user) {
      return redirectToAuth(request);
    }

    return NextResponse.next();
  } catch {
    return redirectToAuth(request);
  }
}

function redirectToAuth(request: NextRequest) {
  const authUrl = new URL("/auth", request.url);
  const callbackUrl = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  authUrl.searchParams.set("callbackUrl", callbackUrl);
  return NextResponse.redirect(authUrl);
}

export const config = {
  matcher: ["/plan", "/plan/:path*", "/plans", "/plans/:path*"],
};
