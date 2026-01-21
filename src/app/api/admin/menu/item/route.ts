import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { categoryId, name, description, price, imageUrl, subcategory, isAvailable } = body;

    // Validate required fields
    if (!categoryId || !name || price === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields: categoryId, name, and price are required' },
        { status: 400 }
      );
    }

    // Verify that the category exists and belongs to the admin's restaurant
    const category = await prisma.menuCategory.findFirst({
      where: {
        id: categoryId,
        menu: {
          restaurantId: user.restaurantId!
        }
      }
    });

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found or does not belong to your restaurant' },
        { status: 404 }
      );
    }

    // Create the menu item
    const menuItem = await prisma.menuItem.create({
      data: {
        categoryId,
        name,
        description: description || null,
        price: parseFloat(price),
        imageUrl: imageUrl || null,
        subcategory: subcategory || null,
        isAvailable: isAvailable !== undefined ? isAvailable : true
      }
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
