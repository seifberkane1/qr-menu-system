# Multi-Restaurant QR Menu System

A powerful, multi-tenant digital menu solution built with Next.js 16. This system allows administrators to manage multiple restaurants, creates dynamic QR-ready public menus, and provides a robust admin dashboard for menu management.

## ✨ Key Features

-   **Multi-Tenant Architecture**: Manage multiple restaurants from a single installation. Each restaurant gets its own unique slug and branding.
-   **Dynamic Public Menu**: Fast, responsive menu views for customers with category navigation and search.
-   **Admin Dashboard**: comprehensive tools for menu management, including:
    -   **Menu Editor**: Create categories, subcategories, and items.
    -   **Drag-and-Drop Uploads**: Seamless image hosting via Cloudinary.
    -   **Restaurant Switcher**: Super Admins can easily switch contexts between different restaurants.
-   **Role-Based Access Control (RBAC)**: Secure access with `SUPER_ADMIN`, `ADMIN`, and `CUSTOMER` roles.
-   **Excel Import**: Bulk upload capabilities for menu items.
-   **Search Functionality**: Rapidly find items within large menus.

## 🛠️ Tech Stack

-   **Framework**: [Next.js 16](https://nextjs.org/) (App Router)
-   **Language**: [TypeScript](https://www.typescriptlang.org/)
-   **Database**: [PostgreSQL](https://www.postgresql.org/) with [Prisma ORM](https://www.prisma.io/)
-   **Styling**: [Tailwind CSS](https://tailwindcss.com/) & [Shadcn UI](https://ui.shadcn.com/)
-   **Authentication**: Custom JWT-based session management (stateless).
-   **Storage**: [Cloudinary](https://cloudinary.com/) (Image hosting).
-   **Caching**: Redis (Optional, for high-performance caching).

## 🚀 Getting Started

Follow these instructions to set up the project locally for development.

### Prerequisites

-   **Node.js**: v18 or higher.
-   **PostgreSQL**: Local instance or a cloud provider (e.g., Neon, Supabase).
-   **Cloudinary Account**: For image storage.

### 1. Installation

Clone the repository and install dependencies:

```bash
git clone <repository-url>
cd qr-menu-system
npm install
```

### 2. Environment Configuration

Create a `.env` file in the root directory. You can copy the structure below:

```env
# Database Connection (Prisma)
DATABASE_URL="postgresql://user:password@localhost:5432/menu_db?schema=public"

# Authentication
# Generate a secure random string (at least 32 chars) for JWT
JWT_SECRET="your-super-secure-jwt-secret-key-change-this"

# Cloudinary (Image Uploads)
# Found in your Cloudinary Dashboard
CLOUDINARY_URL="cloudinary://API_KEY:API_SECRET@CLOUD_NAME"

# Redis (Optional - for rate limiting or caching)
REDIS_URL="redis://localhost:6379"
```

### 3. Database Setup

Initialize the database schema and generate the Prisma client:

```bash
# Generate Prisma Client
npx prisma generate

# Push schema to the database (for development)
npx prisma db push
```

### 4. Seeding Data

Populate the database with initial data (creates a default restaurant and admin user):

```bash
npx prisma db seed
```

> **Note**: This will create a default restaurant "**Tropical Cafe**" and an admin user.

### 5. Running the Application

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📖 Usage Guide

### Admin Login
Navigate to `/admin/login` to access the dashboard.
-   **Default Email**: `admin@tropicalcafe.com`
-   **Default Password**: `password`

*(These credentials are created by the seed script. Please change the password immediately in production)*

### Managing Menus
1.  Log in to the **Admin Dashboard**.
2.  Navigate to **Menu Management**.
3.  Use the interface to:
    -   Add new Categories (e.g., "Starters", "Main Course").
    -   Add Items with images, prices, and descriptions.
    -   Toggle item availability.
    -   Upload menu items in bulk via Excel.

### Public Menu
The public menu is accessible at:
`http://localhost:3000/menu/[restaurant-slug]`

For the seeded data, try:
[http://localhost:3000/menu/tropical-cafe](http://localhost:3000/menu/tropical-cafe)

## 📦 Deployment

This project is optimized for deployment on [Vercel](https://vercel.com/).

1.  Push your code to a Git repository (GitHub/GitLab/Bitbucket).
2.  Import the project in Vercel.
3.  Add the **Environment Variables** (DATABASE_URL, JWT_SECRET, CLOUDINARY_URL) in the Vercel project settings.
4.  Deploy.

For the database, we recommend serverless Postgres providers like **Neon** or **Supabase**.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1.  Fork the project
2.  Create your feature branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request
