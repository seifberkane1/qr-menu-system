import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

async function verifyEdgeJwt(token: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return payload;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminRoute = pathname.startsWith('/admin');
  const isLoginPage = pathname.startsWith('/admin/login');
  const isRegisterPage = pathname.startsWith('/admin/register');
  const isApiRoute = pathname.startsWith('/api');

  // Read token from cookies using NextRequest's cookie API
  const token = request.cookies.get('auth-token')?.value || null;
  const payload = token ? await verifyEdgeJwt(token) : null;

  // Allow public routes
  if (!isAdminRoute || isLoginPage || isRegisterPage) {
    return NextResponse.next();
  }

  // Check authentication for admin routes

  if (!token) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin/login';
    return NextResponse.redirect(url);
  }

  if (!payload) {
    const url = request.nextUrl.clone();
    url.pathname = '/admin/login';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|.*\\.png$).*)'],
};
