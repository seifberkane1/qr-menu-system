import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import * as XLSX from 'xlsx';

// Expected Excel Columns
// Category | Subcategory | Name | Description | Price | Image URL | Available

interface ImportRow {
    Category: string;
    Subcategory?: string;
    Name: string;
    Description?: string;
    Price: number | string;
    'Image URL'?: string;
    Available?: boolean | string;
}

interface ParsedItem {
    name: string;
    description: string;
    price: number;
    imageUrl?: string | null;
    subcategory?: string | null;
    isAvailable: boolean;
}

export async function POST(request: Request) {
    try {
        const user = await requireAuth();
        if (user.role !== 'ADMIN') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const formData = await request.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'buffer' });
        
        // Take the first sheet
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        
        // Convert to JSON
        const rawData = XLSX.utils.sheet_to_json<ImportRow>(sheet);

        if (rawData.length === 0) {
            return NextResponse.json({ error: 'Spreadsheet is empty' }, { status: 400 });
        }

        // Validation & Grouping
        const errors: string[] = [];
        const categoriesMap = new Map<string, ParsedItem[]>();

        rawData.forEach((row, index) => {
            const rowIndex = index + 2; // +2 because 1-based index and header row

            // Validate required fields
            if (!row.Category) errors.push(`Row ${rowIndex}: Missing 'Category'`);
            if (!row.Name) errors.push(`Row ${rowIndex}: Missing 'Name'`);
            if (row.Price === undefined || row.Price === null || row.Price === '') {
                errors.push(`Row ${rowIndex}: Missing 'Price'`);
            } else if (isNaN(Number(row.Price))) {
                errors.push(`Row ${rowIndex}: 'Price' must be a number`);
            }

            if (errors.length > 0 && errors.length > 10) return; 

            if (row.Category && row.Name && row.Price !== undefined) {
                 const categoryName = row.Category.trim();
                if (!categoriesMap.has(categoryName)) {
                    categoriesMap.set(categoryName, []);
                }
                const isAvailableRaw = row.Available;
                const isAvailable = isAvailableRaw === true || isAvailableRaw === 'true' || isAvailableRaw === 'yes' || isAvailableRaw === undefined ? true : false;
                
                categoriesMap.get(categoryName)?.push({
                    name: row.Name,
                    description: row.Description || '',
                    price: Number(row.Price),
                    imageUrl: row['Image URL'] || null,
                    subcategory: row.Subcategory ? row.Subcategory.trim() : null,
                    isAvailable: isAvailable
                });
            }
        });

        if (errors.length > 0) {
            return NextResponse.json({ error: 'Validation failed', details: errors }, { status: 400 });
        }

        // Database Transaction
        const menuTitle = `Imported Menu - ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`;
        
        const result = await prisma.$transaction(async (tx) => {
            // 1. Create Menu
            const menu = await tx.menu.create({
                data: {
                    title: menuTitle,
                    isActive: false, // Default to draft
                    restaurantId: user.restaurantId!
                }
            });

            // 2. Create Categories and Items
            let order = 0;
            for (const [categoryName, items] of categoriesMap) {
                const category = await tx.menuCategory.create({
                    data: {
                        name: categoryName,
                        order: order++,
                        menuId: menu.id
                    }
                });

                await tx.menuItem.createMany({
                    data: items.map(item => ({
                        ...item,
                        categoryId: category.id
                    }))
                });
            }
            return menu;
        });

        return NextResponse.json({ success: true, menuId: result.id });

    } catch (error) {
        console.error('Import Error:', error);
        return NextResponse.json({ error: 'Import failed' }, { status: 500 });
    }
}
