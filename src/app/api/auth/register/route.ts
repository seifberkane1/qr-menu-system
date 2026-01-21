import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/jwt';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { cookies } from 'next/headers';

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  restaurantName: z.string().min(2, 'Restaurant name is required'),
  // Slug can be auto-generated or provided. Let's auto-generate from name if not provided, or strict validation if provided.
  // For simplicity, let's derive it or require unique.
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, restaurantName } = registerSchema.parse(body);

    // 1. Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 409 }
      );
    }

    // 2. Generate Slug
    // Simple slugify: lowercase, replace spaces with hyphens, remove non-alphanumeric
    let slug = restaurantName
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    // Ensure slug is unique
    let slugUnique = false;
    let counter = 0;
    while (!slugUnique) {
      const currentSlug = counter === 0 ? slug : `${slug}-${counter}`;
      const existingRestaurant = await prisma.restaurant.findUnique({
        where: { slug: currentSlug },
      });
      if (!existingRestaurant) {
        slug = currentSlug;
        slugUnique = true;
      } else {
        counter++;
      }
    }

    // 3. Hash Password
    const passwordHash = await bcrypt.hash(password, 10);

    // 4. Create Restaurant and User (Transaction)
    const { user, restaurant } = await prisma.$transaction(async (tx) => {
      const newRestaurant = await tx.restaurant.create({
        data: {
          name: restaurantName,
          slug: slug,
        },
      });

      const newUser = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: 'ADMIN', // First user is Admin
          restaurantId: newRestaurant.id,
        },
      });

      return { user: newUser, restaurant: newRestaurant };
    });

    // 5. Create Token & Login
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
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        restaurantId: user.restaurantId,
      },
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        slug: restaurant.slug,
      },
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      const zodError = error as any;
      return NextResponse.json(
        { error: zodError.errors?.[0]?.message || zodError.message || 'Invalid input' },
        { status: 400 }
      );
    }

    console.error('Registration Error:', error);
    return NextResponse.json(
      { error: 'Registration failed' },
      { status: 500 }
    );
  }
}
