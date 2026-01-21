import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(_request: Request) {
  try {
    const user = await requireAuth();

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const restaurantId = user.restaurantId;

    if (!restaurantId) {
      return NextResponse.json({ error: 'No restaurant context '}, { status: 400 });
    }

    const menus = await prisma.menu.findMany({
        where: { restaurantId },
        include: {
            _count: {
                select: { categories: true }
            }
        },
        orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(menus);
  } catch (error) {
    console.error('Failed to fetch menus:', error);
    if (error instanceof Error && error.message === 'Unauthorized') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
    try {
        const user = await requireAuth();
        if (user.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const restaurantId = user.restaurantId;
    
        const body = await request.json();
        const { title, isActive } = body;

        const menu = await prisma.menu.create({
            data: {
                title,
                isActive: isActive || false,
                restaurantId: restaurantId!
            }
        });

        return NextResponse.json(menu);
    } catch (error) {
        if (error instanceof Error && error.message === 'Unauthorized') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Failed to create menu:', error);
        return NextResponse.json({ error: 'Failed to create menu' }, { status: 500 });
    }
}
