import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ menuId: string }> }
) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { menuId } = await params;

    const menu = await prisma.menu.findUnique({
        where: { id: menuId },
        include: {
            categories: {
                orderBy: { order: 'asc' },
                include: {
                    items: true
                }
            }
        }
    });

    if (!menu) return NextResponse.json({ error: 'Menu not found' }, { status: 404 });

    return NextResponse.json(menu);
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
         return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(
    request: Request,
    { params }: { params: Promise<{ menuId: string }> }
) {
    try {
        const user = await requireAuth();
        if (user.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { menuId } = await params;
        const body = await request.json();

        // If activating this menu, de-activate others for safety (optional but good UX for now)
        if (body.isActive) {
            await prisma.menu.updateMany({
                where: { restaurantId: user.restaurantId!, id: { not: menuId } },
                data: { isActive: false }
            });
        }

        const updatedMenu = await prisma.menu.update({
            where: { id: menuId },
            data: { 
                isActive: body.isActive,
                title: body.title 
            }
        });

        return NextResponse.json(updatedMenu);

    } catch (error) {
         if (error instanceof Error && error.message === 'Unauthorized') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: 'Failed to update menu' }, { status: 500 });
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ menuId: string }> }
) {
    try {
        const user = await requireAuth();
        if (user.role !== 'ADMIN') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { menuId } = await params;

        // Cascade delete: First get all categories, then delete items, then categories, then menu
        const categories = await prisma.menuCategory.findMany({
            where: { menuId },
            select: { id: true }
        });

        // Delete all items in all categories
        if (categories.length > 0) {
            await prisma.menuItem.deleteMany({
                where: {
                    categoryId: {
                        in: categories.map(c => c.id)
                    }
                }
            });
        }

        // Delete all categories
        await prisma.menuCategory.deleteMany({
            where: { menuId }
        });

        // Finally delete the menu
        await prisma.menu.delete({
            where: { id: menuId } 
        });

        return NextResponse.json({ message: 'Menu deleted successfully' });
    } catch (error) {
        if (error instanceof Error && error.message === 'Unauthorized') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return NextResponse.json({ error: 'Failed to delete menu' }, { status: 500 });
    }
}
