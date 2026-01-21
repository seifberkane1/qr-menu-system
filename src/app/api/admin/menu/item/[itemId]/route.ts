import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ itemId: string }> }
) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { itemId } = await params;
    const body = await request.json();
    const { name, description, price, isAvailable, imageUrl } = body;

    const updatedItem = await prisma.menuItem.update({
        where: { id: itemId },
        data: {
            name,
            description,
            price: parseFloat(price),
            isAvailable,
            imageUrl
        }
    });

    return NextResponse.json(updatedItem);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error("Update Item Error", error);
    return NextResponse.json({ error: 'Failed to update item' }, { status: 500 });
  }
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ itemId: string }> }
) {
    try {
        const user = await requireAuth();
        if (user.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { itemId } = await params;

        await prisma.menuItem.delete({
            where: { id: itemId }
        });
        return NextResponse.json({ message: 'Item deleted' });
    } catch (error) {
        if (error instanceof Error && error.message === 'Unauthorized') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 });
    }
}
