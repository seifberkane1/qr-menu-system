import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createItemSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  description: z.string().max(1000).optional().nullable(),
  price: z.union([z.number(), z.string().trim().min(1)]).transform(Number).refine((value) => Number.isFinite(value) && value >= 0 && value <= 99999999.99),
  imageUrl: z.string().url().max(2048).optional().nullable(),
  subcategory: z.string().trim().max(100).optional().nullable(),
  isAvailable: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN' || !user.restaurantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = createItemSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid item data' }, { status: 400 });
    }

    const data = parsed.data;
    const category = await prisma.menuCategory.findFirst({
      where: { id: data.categoryId, menu: { restaurantId: user.restaurantId } },
      select: { id: true },
    });
    if (!category) {
      return NextResponse.json({ error: 'Category not found or does not belong to your restaurant' }, { status: 404 });
    }

    const menuItem = await prisma.menuItem.create({
      data: {
        categoryId: category.id,
        name: data.name,
        description: data.description || null,
        price: data.price,
        imageUrl: data.imageUrl || null,
        subcategory: data.subcategory || null,
        isAvailable: data.isAvailable ?? true,
      },
    });
    return NextResponse.json(menuItem, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Create Menu Item Error:', error);
    return NextResponse.json({ error: 'Failed to create menu item' }, { status: 500 });
  }
}
