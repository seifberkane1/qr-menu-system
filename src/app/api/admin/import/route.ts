import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import * as XLSX from 'xlsx';

interface ImportRow {
  Category?: unknown;
  Subcategory?: unknown;
  Name?: unknown;
  Description?: unknown;
  Price?: unknown;
  'Image URL'?: unknown;
  Available?: unknown;
}

interface ParsedItem {
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  subcategory: string | null;
  isAvailable: boolean;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_ROWS = 1000;
const MAX_CATEGORIES = 100;
const MAX_TEXT_LENGTH = 500;

function asText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function validImageUrl(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    if (user.role !== 'ADMIN' || !user.restaurantId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: 'A valid Excel file is required' }, { status: 400 });
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File must not exceed 5 MB' }, { status: 413 });
    }
    if (!/\.xlsx$/i.test(file.name)) {
      return NextResponse.json({ error: 'Only .xlsx files are supported' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    // XLSX files are ZIP containers; reject files without the ZIP signature.
    if (buffer.length < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
      return NextResponse.json({ error: 'Invalid Excel file' }, { status: 400 });
    }

    const workbook = XLSX.read(buffer, { type: 'buffer', sheetRows: MAX_ROWS + 2 });
    const sheetName = workbook.SheetNames[0];
    const sheet = sheetName ? workbook.Sheets[sheetName] : undefined;
    if (!sheet || !sheet['!ref']) {
      return NextResponse.json({ error: 'Spreadsheet is empty' }, { status: 400 });
    }

    const range = XLSX.utils.decode_range(sheet['!fullref'] || sheet['!ref']);
    if (range.e.r > MAX_ROWS || range.e.c > 6) {
      return NextResponse.json({ error: 'Spreadsheet exceeds 1,000 rows or has more than 7 columns' }, { status: 400 });
    }

    const rows = XLSX.utils.sheet_to_json<ImportRow>(sheet, { defval: '' });
    if (rows.length === 0) {
      return NextResponse.json({ error: 'Spreadsheet is empty' }, { status: 400 });
    }

    const errors: string[] = [];
    const categories = new Map<string, ParsedItem[]>();

    rows.forEach((row, index) => {
      const rowNumber = index + 2;
      const category = asText(row.Category);
      const name = asText(row.Name);
      const description = asText(row.Description);
      const subcategory = asText(row.Subcategory);
      const imageUrl = asText(row['Image URL']);
      const price = typeof row.Price === 'number' ? row.Price : Number(row.Price);

      if (!category) errors.push(`Row ${rowNumber}: Category is required`);
      if (!name) errors.push(`Row ${rowNumber}: Name is required`);
      if (!Number.isFinite(price) || price < 0 || price > 99999999.99) {
        errors.push(`Row ${rowNumber}: Price must be a valid non-negative amount`);
      }
      if (category.length > 120 || name.length > 160 || description.length > MAX_TEXT_LENGTH || subcategory.length > 120) {
        errors.push(`Row ${rowNumber}: One or more text fields are too long`);
      }
      if (!validImageUrl(imageUrl)) {
        errors.push(`Row ${rowNumber}: Image URL must use HTTP or HTTPS`);
      }

      if (errors.length <= 10 && category && name && Number.isFinite(price) && price >= 0 && price <= 99999999.99 &&
          category.length <= 120 && name.length <= 160 && description.length <= MAX_TEXT_LENGTH &&
          subcategory.length <= 120 && validImageUrl(imageUrl)) {
        if (!categories.has(category)) categories.set(category, []);
        const available = row.Available;
        const isAvailable = available === '' || available === undefined
          ? true
          : available === true || ['true', 'yes', '1'].includes(String(available).toLowerCase());
        categories.get(category)!.push({
          name,
          description,
          price,
          imageUrl: imageUrl || null,
          subcategory: subcategory || null,
          isAvailable,
        });
      }
    });

    if (errors.length > 0) {
      return NextResponse.json({ error: 'Validation failed', details: errors.slice(0, 10) }, { status: 400 });
    }
    if (categories.size > MAX_CATEGORIES) {
      return NextResponse.json({ error: 'Spreadsheet exceeds 100 categories' }, { status: 400 });
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: user.restaurantId },
      select: { id: true },
    });
    if (!restaurant) {
      return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });
    }

    const menuTitle = `Imported Menu - ${new Date().toISOString()}`;
    const result = await prisma.$transaction(async (tx) => {
      const menu = await tx.menu.create({
        data: { title: menuTitle, isActive: false, restaurantId: restaurant.id },
      });

      let order = 0;
      for (const [categoryName, items] of categories) {
        const category = await tx.menuCategory.create({
          data: { name: categoryName, order: order++, menuId: menu.id },
        });
        await tx.menuItem.createMany({
          data: items.map((item) => ({ ...item, categoryId: category.id })),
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
