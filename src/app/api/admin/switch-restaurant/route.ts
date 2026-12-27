import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/jwt';
import { cookies } from 'next/headers';
import { z } from 'zod';

const switchSchema = z.object({
  restaurantId: z.string().uuid(),
});

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    if (user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = switchSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'A valid restaurant ID is required' }, { status: 400 });
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: parsed.data.restaurantId },
      select: { id: true, name: true, slug: true, logo: true },
    });

    if (!restaurant) {
      return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });
    }

    // Keep the selected tenant in this session's signed token only.
    // Do not mutate User.restaurantId: other sessions remain unchanged.
    const newToken = signToken({
      userId: user.userId,
      email: user.email,
      role: user.role,
      restaurantId: restaurant.id,
    });

    const cookieStore = await cookies();
    cookieStore.set('auth-token', newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return NextResponse.json({ success: true, restaurant });
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Switch restaurant error:', error);
    return NextResponse.json({ error: 'Failed to switch restaurant' }, { status: 500 });
  }
}
