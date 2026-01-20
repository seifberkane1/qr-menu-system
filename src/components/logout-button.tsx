"use client"

import { useRouter } from "next/navigation"
import { LogOut } from "lucide-react"
import { useState } from "react"

export function LogoutButton() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const handleLogout = async () => {
    setIsLoading(true)
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
      })
      router.push("/admin/login")
      router.refresh()
    } catch (error) {
      console.error("Logout error:", error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <button 
      onClick={handleLogout}
      disabled={isLoading}
      className="flex items-center w-full p-3 text-red-600 rounded hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <LogOut className="mr-3 h-5 w-5" />
      {isLoading ? "Logging out..." : "Logout"}
    </button>
  )
}


