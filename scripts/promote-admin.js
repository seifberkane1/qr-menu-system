/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
    const email = process.argv[2]?.trim().toLowerCase()
    if (!email) {
        throw new Error('Usage: node scripts/promote-admin.js <exact-user-email>')
    }

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
        throw new Error(`No account found for ${email}; no changes were made.`)
    }
    if (user.role === 'SUPER_ADMIN') {
        console.log(`${email} is already SUPER_ADMIN.`)
        return
    }

    await prisma.user.update({
        where: { id: user.id },
        data: { role: 'SUPER_ADMIN' }
    })
    console.log(`Promoted the explicitly selected account: ${email}`)
}

main()
    .catch(error => {
        console.error(error)
        process.exitCode = 1
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
