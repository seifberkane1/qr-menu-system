import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

type Context = { params: Promise<{ menuId: string }> };

const updateMenuSchema = z.object({
  isActive: z.boolean().optional(),
  title: z.string().trim().min(1).max(100).optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one valid field is required',
});

export async function GET(_request: Request, { params }: Context) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN' || !user.restaurantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { menuId } = await params;
    const menu = await prisma.menu.findFirst({
      where: { id: menuId, restaurantId: user.restaurantId },
      include: {
        categories: {
          orderBy: { order: 'asc' },
          include: { items: true },
        },
      },
    });

    if (!menu) return NextResponse.json({ error: 'Menu not found' }, { status: 404 });
    return NextResponse.json(menu);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Get Menu Error', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: Context) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN' || !user.restaurantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { menuId } = await params;
    const parsed = updateMenuSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid menu data' }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.menu.findFirst({
        where: { id: menuId, restaurantId: user.restaurantId },
        select: { id: true },
      });
      if (!existing) return null;

      if (parsed.data.isActive === true) {
        await tx.menu.updateMany({
          where: { restaurantId: user.restaurantId!, id: { not: menuId } },
          data: { isActive: false },
        });
      }

      return tx.menu.update({
        where: { id: menuId },
        data: parsed.data,
      });
    });

    if (!updated) return NextResponse.json({ error: 'Menu not found' }, { status: 404 });
    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Update Menu Error', error);
    return NextResponse.json({ error: 'Failed to update menu' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN' || !user.restaurantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { menuId } = await params;
    const result = await prisma.menu.deleteMany({
      where: { id: menuId, restaurantId: user.restaurantId },
    });

    if (result.count === 0) {
      return NextResponse.json({ error: 'Menu not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Menu deleted successfully' });
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Delete Menu Error', error);
    return NextResponse.json({ error: 'Failed to delete menu' }, { status: 500 });
  }
}
