'use client';

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Save, Trash2, Upload, ImageIcon } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useParams } from "next/navigation";

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  isAvailable: boolean;
  imageUrl?: string;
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
  
  // Edit State
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchMenu();
  }, [menuId]);

  const fetchMenu = async () => {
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
  };

  const handleEditClick = (item: MenuItem) => {
    setEditingItem({ ...item });
  };

  const handleCancelEdit = () => {
    setEditingItem(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!editingItem) return;
    const { name, value } = e.target;
    setEditingItem({ ...editingItem, [name]: value });
  };

  const handleSaveItem = async () => {
    if (!editingItem) return;
    
    try {
        const res = await fetch(`/api/admin/menu/item/${editingItem.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(editingItem)
        });

        if (res.ok) {
            alert('Item updated successfully');
            setEditingItem(null);
            fetchMenu();
        } else {
            alert('Failed to update item');
        }
    } catch (error) {
        console.error('Save failed', error);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Delete this item?')) return;
    try {
        const res = await fetch(`/api/admin/menu/item/${itemId}`, { method: 'DELETE' });
        if (res.ok) fetchMenu();
    } catch (error) {
        console.error('Delete failed', error);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!editingItem || !e.target.files?.[0]) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', e.target.files[0]);

    try {
        const res = await fetch('/api/admin/upload', {
            method: 'POST',
            body: formData,
        });

        if (res.ok) {
            const data = await res.json();
            setEditingItem({ ...editingItem, imageUrl: data.url });
        } else {
            alert('Upload failed');
        }
    } catch (error) {
        console.error('Upload error', error);
    } finally {
        setUploading(false);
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
            alert(newStatus ? 'Menu activated! Other menus deactivated.' : 'Menu deactivated.');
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
                    <h2 className="text-xl font-semibold border-b pb-2">{category.name}</h2>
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
                        <h3 className="font-bold">Edit Item</h3>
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
                        <Label>Price</Label>
                        <Input type="number" name="price" value={editingItem.price} onChange={handleInputChange} />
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
                    </div>

                    <div className="pt-4 flex gap-2">
                        <Button className="flex-1 gap-2" onClick={handleSaveItem}>
                            <Save size={16} /> Save Changes
                        </Button>
                        <Button variant="destructive" size="icon" onClick={() => handleDeleteItem(editingItem.id)}>
                            <Trash2 size={16} />
                        </Button>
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
