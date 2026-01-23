"use client"

import { useState } from "react"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Menu as MenuIcon } from "lucide-react"
import { AdminSidebar } from "./admin-sidebar"
import type { JWTPayload } from "@/lib/jwt"

export function AdminMobileSidebar({ user }: { user: JWTPayload }) {
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button className="p-2 -mr-2 text-gray-600 hover:text-gray-900 focus:outline-none">
          <MenuIcon className="h-6 w-6" />
          <span className="sr-only">Open menu</span>
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 w-[300px] sm:w-[350px]">
        <AdminSidebar user={user} onLinkClick={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}
