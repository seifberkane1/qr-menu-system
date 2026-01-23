import { Utensils, AlertCircle } from "lucide-react"
import { PublicMenuDisplay } from "@/components/public-menu-display"

// Types matching API response
interface MenuItem {
    id: string;
    name: string;
    description: string | null;
    price: number;
    imageUrl: string | null;
    subcategory: string | null;
    isAvailable: boolean;
}

interface MenuCategory {
    id: string;
    name: string;
    items: MenuItem[];
}

interface MenuData {
    restaurant: {
        name: string;
        slug: string;
        logo: string | null;
        description: string | null;
        coverImage: string | null;
    };
    menu: {
        id: string;
        title: string;
        updatedAt: string;
        categories: MenuCategory[];
    };
}

// Function to fetch menu data
async function getMenu(slug: string): Promise<MenuData | null> {
    try {
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
        
        const res = await fetch(`${baseUrl}/api/menu/${slug}`, {
            cache: 'no-store' 
        });
        
        if (!res.ok) return null;
        return res.json();
    } catch (error) {
        console.error("Fetch menu error:", error);
        return null;
    }
}

export default async function PublicMenuPage({ params }: { params: Promise<{ restaurantSlug: string }> }) {
  const { restaurantSlug } = await params;
  const data = await getMenu(restaurantSlug);
  
  if (!data) {
      return (
          <div className="min-h-screen flex items-center justify-center flex-col bg-gray-50 text-gray-500 gap-4">
              <AlertCircle className="h-10 w-10 text-red-400" />
              <p>Restaurant or menu not found.</p>
              <p className="text-sm">Make sure you have created a menu and set it as active.</p>
          </div>
      );
  }

  const { restaurant, menu } = data;

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Sticky Header */}
      <header className="sticky top-0 z-10 bg-white shadow-sm p-4 flex items-center justify-center gap-3">
        {restaurant.logo ? (
            <img src={restaurant.logo} alt="Logo" className="w-10 h-10 object-contain rounded-full" />
        ) : (
            <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                <Utensils className="h-5 w-5 text-gray-400" />
            </div>
        )}
        <h1 className="text-xl font-bold font-serif">{restaurant.name}</h1>
      </header>

      {/* Hero / Banner Area (Optional) */}
      <div className="h-48 bg-slate-900 relative overflow-hidden flex items-center justify-center">
            {restaurant.coverImage ? (
                <div className="absolute inset-0 bg-cover bg-center opacity-60" style={{ backgroundImage: `url('${restaurant.coverImage}')` }}></div>
            ) : (
                <div className="absolute inset-0 opacity-50 bg-[url('/Outdoor.png')] bg-cover bg-center"></div>
            )}
            <div className="relative z-10 text-white text-center p-4">
                <Utensils className="h-12 w-12 mx-auto mb-2 opacity-80" />
                <p className="text-sm opacity-90">{restaurant.description || "Authentic Cuisine"}</p>
                <p className="text-xs opacity-75 mt-1">@{restaurant.slug}</p>
            </div>
      </div>

     <PublicMenuDisplay categories={menu.categories} updatedAt={menu.updatedAt} />
      
      <div className="text-center p-8 text-gray-400 text-sm">
        Powered by QR Menu System
      </div>
    </div>
  )
}
