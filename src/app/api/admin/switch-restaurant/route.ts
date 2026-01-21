import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/jwt';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
    try {
        const user = await requireAuth();
        if (user.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { restaurantId } = await request.json();
        
        if (!restaurantId) {
             return NextResponse.json({ error: 'Restaurant ID required' }, { status: 400 });
        }

        const restaurant = await prisma.restaurant.findUnique({
            where: { id: restaurantId }
        });

        if (!restaurant) {
             return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });
        }

        // Update User Preference in DB (Optional but good for persistence)
        await prisma.user.update({
            where: { id: user.userId }, // verifyToken returns 'userId', prisma uses 'id'
            data: { restaurantId: restaurantId }
        });

        // Generate NEW Token
        const newToken = signToken({
            userId: user.userId,
            email: user.email,
            role: user.role,
            restaurantId: restaurantId
        });

        // Set Cookie
        const cookieStore = await cookies();
        cookieStore.set('auth-token', newToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 7 days
            path: '/',
        });

        return NextResponse.json({ success: true, restaurant });

    } catch (error) {
        console.error('Switch error:', error);
        return NextResponse.json({ error: 'Switch failed' }, { status: 500 });
    }
}
