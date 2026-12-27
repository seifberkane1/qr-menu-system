import { cookies } from 'next/headers';
import { verifyToken, type JWTPayload } from './jwt';
import { prisma } from './prisma';

export async function getAuthUser(): Promise<JWTPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth-token')?.value;
  if (!token) return null;

  const tokenUser = verifyToken(token);
  if (!tokenUser) return null;

  // Do not trust role or tenant membership indefinitely from a JWT.
  // Re-read the account so disabled/deleted users and changed permissions
  // take effect immediately rather than waiting for token expiry.
  const dbUser = await prisma.user.findUnique({
    where: { id: tokenUser.userId },
    select: { id: true, email: true, role: true, restaurantId: true },
  });

  if (!dbUser || dbUser.email !== tokenUser.email) return null;

  return {
    userId: dbUser.id,
    email: dbUser.email,
    role: dbUser.role,
    restaurantId: dbUser.restaurantId,
  };
}

export async function requireAuth(): Promise<JWTPayload> {
  const user = await getAuthUser();
  if (!user) throw new Error('Unauthorized');
  return user;
}
