import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createMenuSchema = z.object({
  title: z.string().trim().min(1).max(100),
  isActive: z.boolean().optional(),
});

export async function GET(_request: Request) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN' || !user.restaurantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const menus = await prisma.menu.findMany({
      where: { restaurantId: user.restaurantId },
      include: { _count: { select: { categories: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(menus);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Failed to fetch menus:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN' || !user.restaurantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = createMenuSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid menu data' }, { status: 400 });
    }

    const menu = await prisma.$transaction(async (tx) => {
      if (parsed.data.isActive === true) {
        await tx.menu.updateMany({
          where: { restaurantId: user.restaurantId!, isActive: true },
          data: { isActive: false },
        });
      }
      return tx.menu.create({
        data: {
          title: parsed.data.title,
          isActive: parsed.data.isActive ?? false,
          restaurantId: user.restaurantId!,
        },
      });
    });

    return NextResponse.json(menu, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Failed to create menu:', error);
    return NextResponse.json({ error: 'Failed to create menu' }, { status: 500 });
  }
}
