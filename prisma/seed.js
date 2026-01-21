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

// Create a PostgreSQL connection pool
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
})

// Create the Prisma adapter
const adapter = new PrismaPg(pool)

const prisma = new PrismaClient({
    adapter,
})

async function main() {
    // 1. Create Restaurant
    const restaurant = await prisma.restaurant.upsert({
        where: { slug: 'tropical-cafe' },
        update: {},
        create: {
            name: 'Tropical Cafe',
            slug: 'tropical-cafe',
        }
    })
    console.log({ restaurant })

    // 2. Create Admin User linked to Restaurant
    const passwordHash = await bcrypt.hash('password', 10)
    const admin = await prisma.user.upsert({
        where: { email: 'admin@tropicalcafe.com' },
        update: {},
        create: {
            email: 'admin@tropicalcafe.com',
            passwordHash,
            role: 'ADMIN',
            restaurantId: restaurant.id
        },
    })
    console.log({ admin })

    // 3. Create Menu linked to Restaurant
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
                                {
                                    name: 'Garlic Bread',
                                    description: 'Toasted with herbs and olive oil.',
                                    price: 5.50,
                                    imageUrl: 'https://placehold.co/600x400?text=Bread'
                                },
                                {
                                    name: 'Bruschetta',
                                    description: 'Vine tomatoes, fresh basil, garlic on toasted ciabatta.',
                                    price: 7.00,
                                    imageUrl: 'https://placehold.co/600x400?text=Bruschetta'
                                }
                            ]
                        }
                    },
                    {
                        name: 'Pizza',
                        order: 2,
                        items: {
                            create: [
                                {
                                    name: 'Margherita',
                                    description: 'San Marzano tomato, mozzarella di bufala, basil.',
                                    price: 12.00,
                                    imageUrl: 'https://placehold.co/600x400?text=Pizza'
                                },
                                {
                                    name: 'Pepperoni',
                                    description: 'Spicy pepperoni, mozzarella, tomato sauce.',
                                    price: 14.50,
                                    imageUrl: 'https://placehold.co/600x400?text=Pepperoni'
                                }
                            ]
                        }
                    }
                ]
            }
        }
    })

    console.log({ menu })
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })
