import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function PUT(request: Request) {
  try {
    const user = await requireAuth();

    const body = await request.json();
    const { currentPassword, newPassword } = body;

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Current and new password are required' },
        { status: 400 }
      );
    }
    
    // 1. Fetch user to get current password hash
    const dbUser = await prisma.user.findUnique({
        where: { id: user.userId }
    });

    if (!dbUser) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // 2. Validate current password
    const isPasswordValid = await bcrypt.compare(currentPassword, dbUser.passwordHash);
    
    if (!isPasswordValid) {
         return NextResponse.json({ error: 'Incorrect current password' }, { status: 400 });
    }

    // 3. Hash new password
    const passwordHash = await bcrypt.hash(newPassword, 10);

    // 4. Update user
    await prisma.user.update({
        where: { id: user.userId },
        data: { passwordHash }
    });

    return NextResponse.json({ message: 'Password updated successfully' });

  } catch (error) {
    console.error('Password Change Error:', error);
    return NextResponse.json({ error: 'Failed to update password' }, { status: 500 });
  }
}
