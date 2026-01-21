import Link from "next/link"
import { getAuthUser } from "@/lib/auth"
import { LayoutDashboard, Menu, Users, Settings, Building2 } from "lucide-react"
import { LogoutButton } from "@/components/logout-button"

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
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-md hidden md:flex flex-col">
        <div className="p-6 border-b">
          <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
          {user.email && (
            <p className="text-sm text-gray-600 mt-1">{user.email}</p>
          )}
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <Link href="/admin/dashboard" className="flex items-center p-3 text-gray-700 rounded hover:bg-gray-100">
            <LayoutDashboard className="mr-3 h-5 w-5" />
            Dashboard
          </Link>
          <Link href="/admin/menu" className="flex items-center p-3 text-gray-700 rounded hover:bg-gray-100">
            <Menu className="mr-3 h-5 w-5" />
            Menu Management
          </Link>
          <Link href="/admin/users" className="flex items-center p-3 text-gray-700 rounded hover:bg-gray-100">
            <Users className="mr-3 h-5 w-5" />
            Users
          </Link>
          <Link href="/admin/settings" className="flex items-center p-3 text-gray-700 rounded hover:bg-gray-100">
            <Settings className="mr-3 h-5 w-5" />
            Settings
          </Link>
          {user.role === 'SUPER_ADMIN' && (
              <Link href="/admin/restaurants" className="flex items-center p-3 text-blue-700 bg-blue-50 rounded hover:bg-blue-100 mt-4 border border-blue-200">
                <Building2 className="mr-3 h-5 w-5" />
                All Restaurants
              </Link>
          )}
        </nav>
        <div className="p-4 border-t">
          <LogoutButton />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="bg-white shadow-sm p-4 md:hidden flex justify-between items-center">
            <h1 className="text-xl font-bold text-gray-800">Tropical Cafe Admin</h1>
            {/* Mobile menu button would go here */}
        </header>
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
