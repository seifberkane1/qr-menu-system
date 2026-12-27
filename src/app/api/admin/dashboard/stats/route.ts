import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const restaurantId = user.restaurantId;
    if (!restaurantId) {
      return NextResponse.json({
        menus: { total: 0, active: 0 },
        categories: 0,
        items: 0,
        recentActivity: [],
      });
    }

    const [totalMenus, activeMenus, totalCategories, totalItems, recentItems] = await Promise.all([
      prisma.menu.count({ where: { restaurantId } }),
      prisma.menu.count({ where: { restaurantId, isActive: true } }),
      prisma.menuCategory.count({ where: { menu: { restaurantId } } }),
      prisma.menuItem.count({ where: { category: { menu: { restaurantId } } } }),
      prisma.menuItem.findMany({
        where: { category: { menu: { restaurantId } } },
        orderBy: { updatedAt: 'desc' },
        take: 5,
        select: {
          id: true,
          name: true,
          price: true,
          isAvailable: true,
          updatedAt: true,
          category: {
            select: {
              name: true,
              menu: { select: { title: true } },
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      menus: { total: totalMenus, active: activeMenus },
      categories: totalCategories,
      items: totalItems,
      recentActivity: recentItems,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Dashboard Stats Error:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard stats' }, { status: 500 });
  }
}
