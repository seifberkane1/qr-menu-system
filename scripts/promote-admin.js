
/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const users = await prisma.user.findMany();
    if (users.length > 0) {
        const user = users[0];
        console.log(`Promoting user ${user.email} to SUPER_ADMIN...`);
        await prisma.user.update({
            where: { id: user.id },
            data: { role: 'SUPER_ADMIN' }
        });
        console.log('Done!');
    } else {
        console.log('No users found.');
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
