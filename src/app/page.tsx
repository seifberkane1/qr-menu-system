import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-gray-900">QR Menu System</h1>
        <p className="text-lg text-gray-600">Scan a QR code to view the menu</p>
      </div>
      
      <div className="flex gap-4">
        <Button asChild>
          <Link href="/menu/tropical-cafe">View Demo Menu (Tropical Cafe)</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/admin/login">Admin Login</Link>
        </Button>
      </div>
    </div>
  )
}
