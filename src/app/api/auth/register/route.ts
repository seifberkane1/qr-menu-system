import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/jwt';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { cookies } from 'next/headers';

const registerSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(12).max(128),
  restaurantName: z.string().trim().min(2).max(100),
});

export async function POST(request: Request) {
  // Public registration creates a restaurant administrator. Keep it disabled
  // unless the operator deliberately enables this onboarding model.
  if (process.env.ALLOW_PUBLIC_REGISTRATION !== 'true') {
    return NextResponse.json({ error: 'Registration is currently closed' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid input' }, { status: 400 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const password = parsed.data.password;
    const restaurantName = parsed.data.restaurantName;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 409 });
    }

    let slug = restaurantName.toLowerCase().trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!slug) {
      return NextResponse.json({ error: 'Restaurant name cannot create a valid URL slug' }, { status: 400 });
    }

    let counter = 0;
    while (await prisma.restaurant.findUnique({ where: { slug: counter === 0 ? slug : `${slug}-${counter}` } })) {
      counter++;
    }
    if (counter > 0) slug = `${slug}-${counter}`;

    const passwordHash = await bcrypt.hash(password, 12);
    const { user, restaurant } = await prisma.$transaction(async (tx) => {
      const newRestaurant = await tx.restaurant.create({ data: { name: restaurantName, slug } });
      const newUser = await tx.user.create({
        data: { email, passwordHash, role: 'ADMIN', restaurantId: newRestaurant.id },
      });
      return { user: newUser, restaurant: newRestaurant };
    });

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      restaurantId: user.restaurantId,
    });

    const cookieStore = await cookies();
    cookieStore.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return NextResponse.json({
      success: true,
      user: { id: user.id, email: user.email, role: user.role, restaurantId: user.restaurantId },
      restaurant: { id: restaurant.id, name: restaurant.name, slug: restaurant.slug },
    });
  } catch (error) {
    console.error('Registration Error:', error);
    return NextResponse.json({ error: 'Registration failed' }, { status: 500 });
  }
}
