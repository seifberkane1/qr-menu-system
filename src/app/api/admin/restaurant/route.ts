import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(_request: Request) {
    try {
        const user = await requireAuth();
        
        // For now, assume we fetch the restaurant linked to the user.
        // If SUPER_ADMIN, we might look for a query param later.
        if (!user.restaurantId) {
             return NextResponse.json({ error: 'No restaurant linked to this account' }, { status: 400 });
        }

        const restaurant = await prisma.restaurant.findUnique({
            where: { id: user.restaurantId }
        });

        if (!restaurant) {
            return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });
        }

        return NextResponse.json(restaurant);
    } catch (_error) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    try {
        const user = await requireAuth();
        if (!user.restaurantId) {
             return NextResponse.json({ error: 'No restaurant linked' }, { status: 400 });
        }

        const body = await request.json();
        const { name, description, logo, coverImage } = body;

        const updated = await prisma.restaurant.update({
            where: { id: user.restaurantId },
            data: {
                name,
                description,
                logo,
                coverImage
            }
        });

        return NextResponse.json(updated);
    } catch (error) {
        console.error('Update settings failed:', error);
        return NextResponse.json({ error: 'Update failed' }, { status: 500 });
    }
}
