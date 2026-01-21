import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { v2 as cloudinary } from 'cloudinary';

// Configure route to handle larger file uploads
export const runtime = 'nodejs';
export const maxDuration = 30; // 30 seconds max execution time

// Cloudinary is automatically configured if CLOUDINARY_URL is present in env
if (process.env.CLOUDINARY_URL) {
    cloudinary.config({
        secure: true
    });
} else {
    console.error('CLOUDINARY_URL is not set');
}

// Maximum file size: 3MB
const MAX_FILE_SIZE = 3 * 1024 * 1024;

// Allowed file types
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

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

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: `Invalid file type. Allowed types: ${ALLOWED_TYPES.join(', ')}` },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File too large. Maximum size: ${MAX_FILE_SIZE / 1024 / 1024}MB` },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    interface CloudinaryResult { secure_url: string; public_id: string; }

    // Upload to Cloudinary using a promise wrapper with timeout
    const uploadPromise = new Promise<CloudinaryResult>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'qr-menu-system',
          resource_type: 'auto',
          transformation: [
            { width: 1000, height: 1000, crop: 'limit' }, // Limit max dimensions
            { quality: 'auto:good' } // Auto optimize quality
          ]
        },
        (error, result) => {
          if (error) {
            console.error('Cloudinary upload error:', error);
            reject(error);
          } else if (!result) {
            reject(new Error('Upload failed: No result'));
          } else {
            resolve(result as unknown as CloudinaryResult);
          }
        }
      );
      uploadStream.end(buffer);
    });

    // Add timeout to prevent hanging
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Upload timeout')), 30000) // 30 second timeout
    );

    const result = (await Promise.race([uploadPromise, timeoutPromise])) as CloudinaryResult;

    return NextResponse.json({
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
    });

  } catch (error) {
    console.error('Upload Error:', error);
    
    // Provide specific error messages
    let errorMessage = 'Upload failed';
    const err = error as Error & { code?: string; http_code?: number };

    if (err.message === 'Upload timeout') {
      errorMessage = 'Upload timed out. Please try with a smaller file.';
    } else if (err.code === 'ECONNRESET') {
      errorMessage = 'Connection lost during upload. Please check your internet connection and try again.';
    } else if (err.http_code) {
      errorMessage = `Cloudinary error: ${err.message}`;
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
