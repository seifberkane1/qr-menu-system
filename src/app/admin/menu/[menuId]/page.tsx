'use client';

import { useState, useEffect, use, useCallback, useMemo } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Save, Trash2, Upload, ImageIcon, Plus } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { MenuItemForm } from "@/components/menu-item-form";
import { MenuSearchInput } from "@/components/menu-search-input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from 'sonner';

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  isAvailable: boolean;
  imageUrl?: string;
  subcategory?: string;
}

interface MenuCategory {
  id: string;
  name: string;
  items: MenuItem[];
}

interface MenuDetail {
  id: string;
  title: string;
  isActive: boolean;
  categories: MenuCategory[];
}

export default function MenuDetailPage({ params }: { params: Promise<{ menuId: string }> }) {
  const { menuId } = use(params);
  const [menu, setMenu] = useState<MenuDetail | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Edit/Create State
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Screen size check for responsive behavior
  const [isLargeScreen, setIsLargeScreen] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const checkScreen = () => setIsLargeScreen(window.innerWidth >= 1024);
    checkScreen();
    window.addEventListener('resize', checkScreen);
    return () => window.removeEventListener('resize', checkScreen);
  }, []);

  const fetchMenu = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/menu/${menuId}`);
      if (res.ok) {
        const data = await res.json();
        setMenu(data);
      }
    } catch (error) {
      console.error('Failed to fetch menu', error);
    } finally {
      setLoading(false);
    }
  }, [menuId]);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu]);

  // Filter categories based on search query
  const filteredCategories = useMemo<MenuCategory[]>(() => {
    if (!menu) return [];
    if (!searchQuery.trim()) return menu.categories;

    const lowQuery = searchQuery.toLowerCase();

    return menu.categories.map(category => {
        // Filter items in the category
        const matchingItems = category.items.filter(item => 
            item.name.toLowerCase().includes(lowQuery) || 
            (item.description && item.description.toLowerCase().includes(lowQuery))
        );

        // Return new category object with filtered items
        return {
            ...category,
            items: matchingItems
        };
    }).filter(category => category.items.length > 0 || (category.items.length === 0 && !searchQuery)); 
    // ^ logic: if searching, only show categories with matches. If not searching, show all (although existing empty check handles that)
  }, [menu, searchQuery]);


  const handleEditClick = (item: MenuItem) => {
    setEditingItem({ ...item });
  };

  const handleCancelEdit = () => {
    setEditingItem(null);
    setIsCreating(false);
    setSelectedCategoryId(null);
  };

  const handleAddNewItem = (categoryId: string) => {
    setIsCreating(true);
    setSelectedCategoryId(categoryId);
    setEditingItem({
      id: '',
      name: '',
      description: '',
      price: 0,
      isAvailable: true,
      imageUrl: undefined
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!editingItem) return;
    const { name, value } = e.target;
    setEditingItem({ ...editingItem, [name]: value });
  };

  const handleSaveItem = async () => {
    if (!editingItem) return;
    
    try {
        if (isCreating) {
            // Create new item
            const res = await fetch('/api/admin/menu/item', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...editingItem,
                    categoryId: selectedCategoryId
                })
            });

            if (res.ok) {
                toast.success('Item created successfully');
                setEditingItem(null);
                setIsCreating(false);
                setSelectedCategoryId(null);
                fetchMenu();
            } else {
                const errorData = await res.json();
                toast.error(`Failed to create item: ${errorData.error || 'Unknown error'}`);
            }
        } else {
            // Update existing item
            const res = await fetch(`/api/admin/menu/item/${editingItem.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(editingItem)
            });

            if (res.ok) {
                toast.success('Item updated successfully');
                setEditingItem(null);
                fetchMenu();
            } else {
                toast.error('Failed to update item');
            }
        }
    } catch (error) {
        console.error('Save failed', error);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    // Using window.confirm for critical actions
    if (!window.confirm('Delete this item?')) return;
    try {
        const res = await fetch(`/api/admin/menu/item/${itemId}`, { method: 'DELETE' });
        if (res.ok) {
            toast.success('Item deleted successfully');
            fetchMenu();
        } else {
            toast.error('Failed to delete item');
        }
    } catch (error) {
        console.error('Delete failed', error);
        toast.error('Failed to delete item');
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!editingItem || !file) return;

    // Client-side validation
    const MAX_FILE_SIZE = 3 * 1024 * 1024; // 3MB
    const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    
    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error('Invalid file type. Please upload a JPEG, PNG, WebP, or GIF image.');
        e.target.value = ''; // Reset input
        return;
    }
    
    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
        const sizeMB = (file.size / 1024 / 1024).toFixed(2);
        toast.error(`File is too large (${sizeMB}MB). Maximum size is 3MB.`, {
            description: 'Tip: Try compressing your image before uploading.'
        });
        e.target.value = ''; // Reset input
        return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
        const res = await fetch('/api/admin/upload', {
            method: 'POST',
            body: formData,
        });

        if (res.ok) {
            const data = await res.json();
            setEditingItem({ ...editingItem, imageUrl: data.url });
            toast.success('Image uploaded successfully!');
        } else {
            const errorData = await res.json().catch(() => ({ error: 'Upload failed' }));
            toast.error(`Upload failed: ${errorData.error}`);
        }
    } catch (error) {
        console.error('Upload error', error);
        toast.error('Network error during upload. Please check your connection and try again.');
    } finally {
        setUploading(false);
        e.target.value = ''; // Reset input for next upload
    }
  };

  const handleToggleActive = async () => {
    if (!menu) return;
    try {
        const newStatus = !menu.isActive;
        const res = await fetch(`/api/admin/menu/${menu.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isActive: newStatus, title: menu.title })
        });
        
        if (res.ok) {
            setMenu({ ...menu, isActive: newStatus });
            toast.success(newStatus ? 'Menu activated! Other menus deactivated.' : 'Menu deactivated.');
        } else {
            toast.error('Failed to update menu status');
        }
    } catch (error) {
        console.error('Failed to update status', error);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!menu) return <div className="p-8">Menu not found</div>;

  const renderForm = () => (
    editingItem ? (
        <div className="bg-white rounded-lg lg:border lg:shadow-lg p-6 lg:sticky lg:top-8">
            <MenuItemForm 
                item={editingItem}
                isCreating={isCreating}
                uploading={uploading}
                onChange={handleInputChange}
                onAvailableChange={(checked) => setEditingItem({ ...editingItem, isAvailable: checked })}
                onImageUpload={handleImageUpload}
                onSave={handleSaveItem}
                onCancel={handleCancelEdit}
                onDelete={handleDeleteItem}
            />
        </div>
    ) : (
        <div className="sticky top-8 bg-gray-50 rounded-lg border border-dashed p-8 text-center text-gray-500 hidden lg:block">
            <p>Select an item to edit details or upload an image.</p>
        </div>
    )
  );

  return (
    <div className="p-4 md:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4 w-full sm:w-auto">
             <Link href="/admin/menu">
            <Button variant="ghost" size="icon">
                <ArrowLeft size={16} />
            </Button>
            </Link>
            <div>
            <h1 className="text-2xl font-bold">{menu.title}</h1>
            <Badge variant={menu.isActive ? "default" : "secondary"}>{menu.isActive ? 'Active' : 'Draft'}</Badge>
            </div>
        </div>
        <div className="flex items-center gap-4 w-full sm:w-auto justify-end">
            <Button 
                variant={menu.isActive ? "secondary" : "default"}
                onClick={handleToggleActive}
                className="w-full sm:w-auto"
            >
                {menu.isActive ? 'Deactivate Menu' : 'Set as Active Menu'}
            </Button>
        </div>
      </div>
      
      {/* Search Bar */}
      <div className="max-w-md">
        <MenuSearchInput 
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search items..."
        />
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main Content: Categories & Items */}
        <div className="flex-1 space-y-8 min-w-0">
            {filteredCategories.map((category) => (
                <div key={category.id} className="space-y-4">
                    <div className="flex items-center justify-between border-b pb-2">
                        <h2 className="text-xl font-semibold">{category.name}</h2>
                        {!searchQuery && (
                            <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleAddNewItem(category.id)}
                                className="gap-2"
                            >
                                <Plus size={16} />
                                Add Item
                            </Button>
                        )}
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                        {category.items.map((item) => (
                            <Card key={item.id} className={`flex flex-row overflow-hidden ${editingItem?.id === item.id ? 'ring-2 ring-primary' : ''}`}>
                                <div className="w-24 h-24 sm:w-32 sm:h-32 bg-gray-100 shrink-0 relative flex items-center justify-center">
                                    {item.imageUrl ? (
                                        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <ImageIcon className="text-gray-400" />
                                    )}
                                </div>
                                <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between overflow-hidden">
                                    <div>
                                        <div className="flex justify-between items-start gap-2">
                                            <h3 className="font-semibold truncate">{item.name}</h3>
                                            <span className="font-mono whitespace-nowrap">{item.price} ETB</span>
                                        </div>
                                        <p className="text-sm text-gray-500 line-clamp-2 mt-1">{item.description}</p>
                                    </div>
                                    <div className="flex gap-2 justify-end mt-2">
                                        <Button variant="outline" size="sm" onClick={() => handleEditClick(item)}>Edit</Button>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                </div>
            ))}
            {filteredCategories.length === 0 && (
                <div className="text-gray-500 text-center py-12 border-2 border-dashed rounded-lg">
                    {searchQuery ? `No items found matching "${searchQuery}"` : "No categories found. Import a menu or add categories."}
                </div>
            )}
        </div>

        {/* Desktop Sidebar: Edit Form */}
        <div className="hidden lg:block w-96 shrink-0">
            {renderForm()}
        </div>

        {/* Mobile Drawer (Sheet): Edit Form */}
        {!isLargeScreen && (
            <Sheet open={!!editingItem} onOpenChange={(open) => !open && handleCancelEdit()}>
                <SheetContent className="w-full sm:w-[540px] overflow-y-auto" side="bottom">
                    <SheetTitle>{isCreating ? 'Add New Item' : 'Edit Item'}</SheetTitle>
                     {/* We need to pass the form but without the wrapper that has sticky. 
                         Also, MenuItemForm header 'Edit Item' might be redundant if we have SheetTitle, 
                         but it has the Cancel button. We can keep it or hide it via CSS. 
                     */}
                     <div className="mt-4 pb-8 px-6">
                         {editingItem && (
                            <MenuItemForm 
                                item={editingItem}
                                isCreating={isCreating}
                                uploading={uploading}
                                onChange={handleInputChange}
                                onAvailableChange={(checked) => setEditingItem({ ...editingItem, isAvailable: checked })}
                                onImageUpload={handleImageUpload}
                                onSave={handleSaveItem}
                                onCancel={handleCancelEdit}
                                onDelete={handleDeleteItem}
                                hideHeader={true}
                            />
                         )}
                     </div>
                </SheetContent>
            </Sheet>
        )}
      </div>
    </div>
  );
}
