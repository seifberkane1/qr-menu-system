import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  if (!slug || slug.length > 120) {
    return NextResponse.json({ error: 'Restaurant slug is required' }, { status: 400 });
  }

  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { slug },
      select: {
        name: true,
        slug: true,
        logo: true,
        menus: {
          where: { isActive: true },
          take: 1,
          orderBy: { updatedAt: 'desc' },
          select: {
            title: true,
            categories: {
              orderBy: { order: 'asc' },
              select: {
                name: true,
                order: true,
                items: {
                  where: { isAvailable: true },
                  orderBy: { createdAt: 'asc' },
                  select: {
                    name: true,
                    description: true,
                    price: true,
                    imageUrl: true,
                    subcategory: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!restaurant) {
      return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });
    }

    const activeMenu = restaurant.menus[0];
    if (!activeMenu) {
      return NextResponse.json({ error: 'No active menu found' }, { status: 404 });
    }

    return NextResponse.json({
      restaurant: {
        name: restaurant.name,
        slug: restaurant.slug,
        logo: restaurant.logo,
      },
      menu: activeMenu,
    });
  } catch (error) {
    console.error('Public menu API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
