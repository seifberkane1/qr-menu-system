import { Badge } from "@/components/ui/badge"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Utensils, AlertCircle } from "lucide-react"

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

     <div className="p-4 max-w-5xl mx-auto space-y-6 -mt-6 relative z-20">
        <div className="bg-white rounded-lg shadow-lg p-6 text-center">
            <p className="text-gray-500 font-medium">Menu updated: {new Date(menu.updatedAt).toLocaleDateString()} {new Date(menu.updatedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
        </div>

        <Accordion type="multiple" defaultValue={menu.categories.map(c => c.id)} className="space-y-6">
          {menu.categories.map((category) => {
             // Group items by subcategory
            const groupedItems: Record<string, MenuItem[]> = {};
            category.items.forEach(item => {
                const sub = item.subcategory || 'General';
                if (!groupedItems[sub]) groupedItems[sub] = [];
                groupedItems[sub].push(item);
            });
            
            // Determine order: General first, then alphabetical or defined order
            // Here we just sort subcategory keys alphabetically, moving 'General' to top if needed
            const subcategories = Object.keys(groupedItems).sort((a, b) => {
                if(a === 'General') return -1;
                if(b === 'General') return 1;
                return a.localeCompare(b);
            });

            return (
            <AccordionItem key={category.id} value={category.id} className="bg-white rounded-lg shadow-sm border-none overflow-hidden">
              <AccordionTrigger className="px-6 py-4 hover:no-underline bg-white">
                <span className="text-xl font-bold text-gray-800">{category.name}</span>
              </AccordionTrigger>
              <AccordionContent className="px-6 pb-6">
                <div className="space-y-8">
                    {subcategories.map(sub => (
                        <div key={sub}>
                             {sub !== 'General' && (
                                <h3 className="text-lg font-semibold text-gray-600 mb-3 border-b pb-2">{sub}</h3>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {groupedItems[sub].map((item) => (
                                    <div key={item.id} className="p-4 flex gap-4 border rounded-lg hover:shadow-md transition-shadow bg-white items-start h-full">
                                        <div className="flex-1 space-y-2">
                                            <div className="flex justify-between items-start gap-2">
                                                <h3 className="font-semibold text-gray-900 leading-tight">{item.name}</h3>
                                                <span className="font-bold text-primary whitespace-nowrap">{Number(item.price).toFixed(2)} ETB</span>
                                            </div>
                                            {item.description && (
                                                <p className="text-sm text-gray-500 line-clamp-3 leading-relaxed">{item.description}</p>
                                            )}
                                        </div>
                                        {item.imageUrl && (
                                            <div className="w-24 h-24 shrink-0 rounded-md overflow-hidden bg-gray-100 self-center md:self-start">
                                                <img 
                                                    src={item.imageUrl} 
                                                    alt={item.name} 
                                                    className="w-full h-full object-cover"
                                                    loading="lazy"
                                                />
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                    {category.items.length === 0 && (
                      <div className="text-center text-gray-400 italic py-4">No items in this category</div>
                    )}
                </div>
              </AccordionContent>
            </AccordionItem>
          )})}
          {menu.categories.length === 0 && (
              <div className="text-center py-8 text-gray-500">No categories found in this menu.</div>
          )}
        </Accordion>
      </div>
      
      <div className="text-center p-8 text-gray-400 text-sm">
        Powered by QR Menu System
      </div>
    </div>
  )
}
