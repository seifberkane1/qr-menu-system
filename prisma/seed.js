/* eslint-disable @typescript-eslint/no-require-imports */
require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const { PrismaPg } = require('@prisma/adapter-pg')
const { Pool } = require('pg')
const bcrypt = require('bcryptjs')

if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is not set. Check your .env file.')
    process.exit(1)
}

const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase()
const adminPassword = process.env.SEED_ADMIN_PASSWORD
if (!adminEmail || !adminPassword || adminPassword.length < 12) {
    console.error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (at least 12 characters) before running the seed.')
    process.exit(1)
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
    const restaurant = await prisma.restaurant.upsert({
        where: { slug: 'tropical-cafe' },
        update: {},
        create: { name: 'Tropical Cafe', slug: 'tropical-cafe' }
    })

    const passwordHash = await bcrypt.hash(adminPassword, 12)
    const admin = await prisma.user.upsert({
        where: { email: adminEmail },
        update: {},
        create: {
            email: adminEmail,
            passwordHash,
            role: 'ADMIN',
            restaurantId: restaurant.id
        }
    })
    console.log({ restaurantId: restaurant.id, adminId: admin.id })

    const existingMenu = await prisma.menu.findFirst({
        where: { restaurantId: restaurant.id, title: 'Main Menu' }
    })
    if (existingMenu) {
        console.log({ menuId: existingMenu.id, message: 'Main Menu already exists; leaving it unchanged.' })
        return
    }

    const menu = await prisma.menu.create({
        data: {
            title: 'Main Menu',
            isActive: true,
            restaurantId: restaurant.id,
            categories: {
                create: [
                    {
                        name: 'Starters',
                        order: 1,
                        items: {
                            create: [
                                { name: 'Garlic Bread', description: 'Toasted with herbs and olive oil.', price: 5.5, imageUrl: 'https://placehold.co/600x400?text=Bread' },
                                { name: 'Bruschetta', description: 'Vine tomatoes, fresh basil, garlic on toasted ciabatta.', price: 7, imageUrl: 'https://placehold.co/600x400?text=Bruschetta' }
                            ]
                        }
                    },
                    {
                        name: 'Pizza',
                        order: 2,
                        items: {
                            create: [
                                { name: 'Margherita', description: 'San Marzano tomato, mozzarella di bufala, basil.', price: 12, imageUrl: 'https://placehold.co/600x400?text=Pizza' },
                                { name: 'Pepperoni', description: 'Spicy pepperoni, mozzarella, tomato sauce.', price: 14.5, imageUrl: 'https://placehold.co/600x400?text=Pepperoni' }
                            ]
                        }
                    }
                ]
            }
        }
    })
    console.log({ menuId: menu.id })
}

main()
    .catch(error => {
        console.error(error)
        process.exitCode = 1
    })
    .finally(async () => {
        await prisma.$disconnect()
        await pool.end()
    })
