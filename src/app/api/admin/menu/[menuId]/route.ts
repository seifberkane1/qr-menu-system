import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type Context = { params: Promise<{ menuId: string }> };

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
    const body = await request.json();
    const data: { isActive?: boolean; title?: string } = {};

    if (typeof body.isActive === 'boolean') data.isActive = body.isActive;
    if (typeof body.title === 'string' && body.title.trim()) data.title = body.title.trim();

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'No valid fields provided' }, { status: 400 });
    }

    const existing = await prisma.menu.findFirst({
      where: { id: menuId, restaurantId: user.restaurantId },
      select: { id: true },
    });
    if (!existing) return NextResponse.json({ error: 'Menu not found' }, { status: 404 });

    if (data.isActive === true) {
      await prisma.menu.updateMany({
        where: { restaurantId: user.restaurantId, id: { not: menuId } },
        data: { isActive: false },
      });
    }

    await prisma.menu.updateMany({
      where: { id: menuId, restaurantId: user.restaurantId },
      data,
    });

    const updated = await prisma.menu.findFirst({
      where: { id: menuId, restaurantId: user.restaurantId },
    });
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
