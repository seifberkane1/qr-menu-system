'use client';

import Link from 'next/link';

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-3">Registration is closed</h1>
        <p className="text-gray-600 mb-6">
          Restaurant accounts are currently created by the platform administrator.
          Please contact the administrator if you need access.
        </p>
        <Link
          href="/admin/login"
          className="inline-flex justify-center rounded-md bg-black px-5 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          Go to sign in
        </Link>
      </div>
    </div>
  );
}
