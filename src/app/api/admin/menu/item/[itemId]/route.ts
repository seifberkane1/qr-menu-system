import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ itemId: string }> }
) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN' || !user.restaurantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { itemId } = await params;
    const body = await request.json();
    const price = Number(body.price);

    if (
      typeof body.name !== 'string' || !body.name.trim() ||
      !Number.isFinite(price) || price < 0
    ) {
      return NextResponse.json({ error: 'Invalid item data' }, { status: 400 });
    }

    const result = await prisma.menuItem.updateMany({
      where: {
        id: itemId,
        category: { menu: { restaurantId: user.restaurantId } },
      },
      data: {
        name: body.name.trim(),
        description: typeof body.description === 'string' ? body.description : null,
        price,
        isAvailable: typeof body.isAvailable === 'boolean' ? body.isAvailable : true,
        imageUrl: typeof body.imageUrl === 'string' ? body.imageUrl : null,
      },
    });

    if (result.count === 0) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    const updatedItem = await prisma.menuItem.findFirst({
      where: {
        id: itemId,
        category: { menu: { restaurantId: user.restaurantId } },
      },
    });

    return NextResponse.json(updatedItem);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Update Item Error', error);
    return NextResponse.json({ error: 'Failed to update item' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ itemId: string }> }
) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN' || !user.restaurantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { itemId } = await params;
    const result = await prisma.menuItem.deleteMany({
      where: {
        id: itemId,
        category: { menu: { restaurantId: user.restaurantId } },
      },
    });

    if (result.count === 0) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Item deleted' });
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Delete Item Error', error);
    return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 });
  }
}
