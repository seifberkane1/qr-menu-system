import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import * as XLSX from 'xlsx';

// Expected Excel Columns: Category, Name, Description, Price
interface ExcelRow {
  Category: string;
  Name: string;
  Description?: string;
  Price: number;
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const restaurantId = user.restaurantId;
  if (!restaurantId) {
    return NextResponse.json({ error: 'Restaurant context missing' }, { status: 400 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    
    // Assume first sheet
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows: ExcelRow[] = XLSX.utils.sheet_to_json(sheet);

    if (rows.length === 0) {
        return NextResponse.json({ error: 'Excel file is empty' }, { status: 400 });
    }

    // Get or Create "Imported Menu" (or use Main Menu)
    // For simplicity, let's look for the first active menu or create one
    let menu = await prisma.menu.findFirst({
        where: { restaurantId, isActive: true }
    });

    if (!menu) {
        menu = await prisma.menu.create({
            data: {
                title: 'Imported Menu', // Default title if no menu exists
                restaurantId,
                isActive: true
            }
        });
    }

    let itemsCreated = 0;

    for (const row of rows) {
        if (!row.Category || !row.Name || !row.Price) continue;

        // 1. Find or Create Category
        let category = await prisma.menuCategory.findFirst({
            where: { menuId: menu.id, name: row.Category }
        });

        if (!category) {
            category = await prisma.menuCategory.create({
                data: {
                    menuId: menu.id,
                    name: row.Category,
                    order: 99 // Append to end by default
                }
            });
        }

        // 2. Create Item
        await prisma.menuItem.create({
            data: {
                categoryId: category.id,
                name: row.Name,
                description: row.Description || '',
                price: row.Price,
                isAvailable: true,
                imageUrl: '' // Empty initially, to be added via UI as requested
            }
        });
        itemsCreated++;
    }

    return NextResponse.json({ message: `Successfully imported ${itemsCreated} items`, menuId: menu.id });

  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Import Error:', error);
    return NextResponse.json({ error: 'Failed to import data' }, { status: 500 });
  }
}
