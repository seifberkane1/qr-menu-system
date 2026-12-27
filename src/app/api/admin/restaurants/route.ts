import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

export async function GET(_request: Request) {
    try {
        const user = await requireAuth();
        if (user.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const restaurants = await prisma.restaurant.findMany({
            orderBy: { createdAt: 'desc' }
        });

        return NextResponse.json(restaurants);
    } catch (error) {
        console.error('List restaurants error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const user = await requireAuth();
        if (user.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { name } = await request.json();
        
        if(!name) {
             return NextResponse.json({ error: 'Restaurant name is required' }, { status: 400 });
        }

        // Generate Slug
        let slug = name.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '');
        let slugUnique = false;
        let counter = 0;
        
        while (!slugUnique) {
            const currentSlug = counter === 0 ? slug : `${slug}-${counter}`;
            const existing = await prisma.restaurant.findUnique({ where: { slug: currentSlug } });
            if (!existing) {
                slug = currentSlug;
                slugUnique = true;
            } else {
                counter++;
            }
        }

        const restaurant = await prisma.restaurant.create({
            data: { name, slug }
        });

        return NextResponse.json(restaurant);

    } catch (error) {
        console.error('Create restaurant error:', error);
        return NextResponse.json({ error: 'Create failed' }, { status: 500 });
    }
}
