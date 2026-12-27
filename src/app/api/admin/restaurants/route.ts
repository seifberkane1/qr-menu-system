import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createRestaurantSchema = z.object({
    name: z.string().trim().min(2).max(100),
});

function createSlug(value: string) {
    return value
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/[\s-]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export async function GET() {
    try {
        const user = await requireAuth();
        if (user.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const restaurants = await prisma.restaurant.findMany({
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                name: true,
                slug: true,
                logo: true,
                description: true,
                createdAt: true,
            },
        });

        return NextResponse.json(restaurants);
    } catch (error) {
        if (error instanceof Error && error.message === 'Unauthorized') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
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

        const parsed = createRestaurantSchema.safeParse(await request.json());
        if (!parsed.success) {
            return NextResponse.json(
                { error: parsed.error.issues[0]?.message || 'Invalid restaurant data' },
                { status: 400 },
            );
        }

        const name = parsed.data.name;
        const baseSlug = createSlug(name);
        if (!baseSlug) {
            return NextResponse.json(
                { error: 'Restaurant name must contain letters or numbers usable in a URL' },
                { status: 400 },
            );
        }

        // The unique database constraint remains the final protection against
        // concurrent requests choosing the same slug.
        for (let counter = 0; counter < 100; counter++) {
            const slug = counter === 0 ? baseSlug : `${baseSlug}-${counter}`;
            try {
                const restaurant = await prisma.restaurant.create({
                    data: { name, slug },
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        createdAt: true,
                    },
                });
                return NextResponse.json(restaurant, { status: 201 });
            } catch (error) {
                if (
                    error &&
                    typeof error === 'object' &&
                    'code' in error &&
                    error.code === 'P2002'
                ) {
                    continue;
                }
                throw error;
            }
        }

        return NextResponse.json({ error: 'Could not generate a unique restaurant URL' }, { status: 409 });
    } catch (error) {
        if (error instanceof Error && error.message === 'Unauthorized') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        console.error('Create restaurant error:', error);
        return NextResponse.json({ error: 'Create failed' }, { status: 500 });
    }
}
