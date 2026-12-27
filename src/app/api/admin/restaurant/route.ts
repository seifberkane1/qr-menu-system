import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const updateRestaurantSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().max(2000).nullable().optional(),
  logo: z.string().url().max(2048).nullable().optional(),
  coverImage: z.string().url().max(2048).nullable().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one valid field is required',
});

export async function GET(_request: Request) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN' || !user.restaurantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: user.restaurantId },
    });
    if (!restaurant) {
      return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });
    }
    return NextResponse.json(restaurant);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Get restaurant settings failed:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN' || !user.restaurantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = updateRestaurantSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid settings' }, { status: 400 });
    }

    const updated = await prisma.restaurant.update({
      where: { id: user.restaurantId },
      data: parsed.data,
    });
    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Update settings failed:', error);
    return NextResponse.json({ error: 'Update failed' }, { status: 500 });
  }
}
