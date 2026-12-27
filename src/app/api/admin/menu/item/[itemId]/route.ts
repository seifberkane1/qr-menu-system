import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const updateItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().max(1000).optional().nullable(),
  price: z.union([z.number(), z.string().trim().min(1)]).transform(Number)
    .refine((value) => Number.isFinite(value) && value >= 0 && value <= 99999999.99),
  isAvailable: z.boolean().optional(),
  imageUrl: z.string().url().max(2048).optional().nullable(),
});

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
    const parsed = updateItemSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid item data' }, { status: 400 });
    }
    const body = parsed.data;

    const result = await prisma.menuItem.updateMany({
      where: {
        id: itemId,
        category: { menu: { restaurantId: user.restaurantId } },
      },
      data: {
        name: body.name.trim(),
        description: typeof body.description === 'string' ? body.description : null,
        price: body.price,
        isAvailable: body.isAvailable ?? true,
        imageUrl: body.imageUrl || null,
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
