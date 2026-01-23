import Link from "next/link"
import { getAuthUser } from "@/lib/auth"
import { AdminSidebar } from "@/components/admin-sidebar"
import { AdminMobileSidebar } from "@/components/admin-mobile-sidebar"

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getAuthUser()
  
  // If no user, just render children (login page will be rendered)
  // The middleware handles redirecting non-login pages to /admin/login
  if (!user) {
    return <>{children}</>
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex w-64 flex-col bg-white border-r shadow-sm">
        <AdminSidebar user={user} />
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Mobile Header */}
        <header className="bg-white shadow-sm p-4 md:hidden flex justify-between items-center z-10 sticky top-0">
          <h1 className="text-xl font-bold text-gray-800">Tropical Cafe Admin</h1>
          
          <AdminMobileSidebar user={user} />
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
