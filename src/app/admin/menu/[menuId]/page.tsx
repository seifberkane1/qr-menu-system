'use client';

import { useState, useEffect, use, useCallback } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Save, Trash2, Upload, ImageIcon, Plus } from "lucide-react";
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

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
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
        <div className="flex items-center gap-4">
            <Button 
                variant={menu.isActive ? "secondary" : "default"}
                onClick={handleToggleActive}
            >
                {menu.isActive ? 'Deactivate Menu' : 'Set as Active Menu'}
            </Button>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Main Content: Categories & Items */}
        <div className="flex-1 space-y-8">
            {menu.categories.map((category) => (
                <div key={category.id} className="space-y-4">
                    <div className="flex items-center justify-between border-b pb-2">
                        <h2 className="text-xl font-semibold">{category.name}</h2>
                        <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => handleAddNewItem(category.id)}
                            className="gap-2"
                        >
                            <Plus size={16} />
                            Add Item
                        </Button>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                        {category.items.map((item) => (
                            <Card key={item.id} className={`flex flex-row overflow-hidden ${editingItem?.id === item.id ? 'ring-2 ring-primary' : ''}`}>
                                <div className="w-32 h-32 bg-gray-100 shrink-0 relative flex items-center justify-center">
                                    {item.imageUrl ? (
                                        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <ImageIcon className="text-gray-400" />
                                    )}
                                </div>
                                <div className="p-4 flex-1 flex flex-col justify-between">
                                    <div>
                                        <div className="flex justify-between items-start">
                                            <h3 className="font-semibold">{item.name}</h3>
                                            <span className="font-mono">{item.price} ETB</span>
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
            {menu.categories.length === 0 && (
                <div className="text-gray-500 text-center py-12 border-2 border-dashed rounded-lg">
                    No categories found. Import a menu or add categories.
                </div>
            )}
        </div>

        {/* Sidebar: Edit Form */}
        <div className="w-96 shrink-0">
            {editingItem ? (
                <div className="sticky top-8 bg-white rounded-lg border shadow-lg p-6 space-y-4">
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="font-bold">{isCreating ? 'Add New Item' : 'Edit Item'}</h3>
                        <Button variant="ghost" size="sm" onClick={handleCancelEdit}>Cancel</Button>
                    </div>
                    
                    <div className="space-y-2">
                        <Label>Name</Label>
                        <Input name="name" value={editingItem.name} onChange={handleInputChange} />
                    </div>

                    <div className="space-y-2">
                         <Label>Description</Label>
                         <Textarea name="description" value={editingItem.description} onChange={handleInputChange} />
                    </div>

                    <div className="space-y-2">
                        <Label>Price (ETB)</Label>
                        <Input type="number" step="0.01" name="price" value={editingItem.price} onChange={handleInputChange} />
                    </div>

                    <div className="space-y-2">
                        <Label>Subcategory (Optional)</Label>
                        <Input name="subcategory" value={editingItem.subcategory || ''} onChange={handleInputChange} placeholder="e.g., Sandwiches, Beverages" />
                    </div>

                    <div className="space-y-2">
                        <Label className="flex items-center gap-2">
                            <input 
                                type="checkbox" 
                                checked={editingItem.isAvailable} 
                                onChange={(e) => setEditingItem({ ...editingItem, isAvailable: e.target.checked })}
                                className="w-4 h-4"
                            />
                            Available
                        </Label>
                    </div>
                    
                     <div className="space-y-2">
                        <Label>Image</Label>
                        <div className="flex gap-2 items-center">
                             {editingItem.imageUrl && (
                                <div className="w-12 h-12 bg-gray-100 rounded overflow-hidden">
                                     <img src={editingItem.imageUrl} className="w-full h-full object-cover" />
                                </div>
                             )}
                            <div className="relative overflow-hidden">
                                <Button variant="secondary" size="sm" disabled={uploading} className="gap-2">
                                    <Upload size={14} />
                                    {uploading ? 'Uploading...' : 'Upload New'}
                                </Button>
                                <input 
                                    type="file" 
                                    className="absolute inset-0 opacity-0 cursor-pointer" 
                                    accept="image/*" 
                                    onChange={handleImageUpload}
                                    disabled={uploading}
                                />
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 -mt-1">JPEG, PNG, WebP or GIF (Max 3MB)</p>
                    </div>

                    <div className="pt-4 flex gap-2">
                        <Button className="flex-1 gap-2" onClick={handleSaveItem}>
                            <Save size={16} /> {isCreating ? 'Create Item' : 'Save Changes'}
                        </Button>
                        {!isCreating && (
                            <Button variant="destructive" size="icon" onClick={() => handleDeleteItem(editingItem.id)}>
                                <Trash2 size={16} />
                            </Button>
                        )}
                    </div>
                </div>
            ) : (
                <div className="sticky top-8 bg-gray-50 rounded-lg border border-dashed p-8 text-center text-gray-500">
                    <p>Select an item to edit details or upload an image.</p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
}
