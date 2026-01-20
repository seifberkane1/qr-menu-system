import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  if (!slug) {
    return NextResponse.json({ error: 'Restaurant slug is required' }, { status: 400 });
  }

  try {
    // Fetch from Database
    console.log('Fetching menu from database:', slug);
    const restaurant = await prisma.restaurant.findUnique({
      where: { slug },
      include: {
        menus: {
          where: { isActive: true },
          include: {
            categories: {
              orderBy: { order: 'asc' },
              include: {
                items: {
                  where: { isAvailable: true },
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

    // Assuming we pick the first active menu for now. 
    const activeMenu = restaurant.menus[0];

    if (!activeMenu) {
       return NextResponse.json({ error: 'No active menu found' }, { status: 404 });
    }

    const responseRange = {
      restaurant: {
        name: restaurant.name,
        slug: restaurant.slug,
        logo: restaurant.logo || null, 
      },
      menu: activeMenu
    };

    return NextResponse.json(responseRange);
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
