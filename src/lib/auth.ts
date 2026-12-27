import { cookies } from 'next/headers';
import { verifyToken, type JWTPayload } from './jwt';
import { prisma } from './prisma';

export async function getAuthUser(): Promise<JWTPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth-token')?.value;
  if (!token) return null;

  const tokenUser = verifyToken(token);
  if (!tokenUser) return null;

  // The account and role always come from the database.
  const dbUser = await prisma.user.findUnique({
    where: { id: tokenUser.userId },
    select: { id: true, email: true, role: true, restaurantId: true },
  });

  if (!dbUser || dbUser.email !== tokenUser.email) return null;

  // SUPER_ADMIN may select a tenant per session. Never persist this
  // selection to the user's account, which would affect other sessions.
  let restaurantId = dbUser.restaurantId;
  if (dbUser.role === 'SUPER_ADMIN' && tokenUser.restaurantId) {
    const selectedRestaurant = await prisma.restaurant.findUnique({
      where: { id: tokenUser.restaurantId },
      select: { id: true },
    });
    if (!selectedRestaurant) return null;
    restaurantId = selectedRestaurant.id;
  }

  return {
    userId: dbUser.id,
    email: dbUser.email,
    role: dbUser.role,
    restaurantId,
  };
}

export async function requireAuth(): Promise<JWTPayload> {
  const user = await getAuthUser();
  if (!user) throw new Error('Unauthorized');
  return user;
}
