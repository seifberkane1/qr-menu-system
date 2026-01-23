'use client';

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, Plus, FileSpreadsheet } from "lucide-react";
import { useRouter } from "next/navigation";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from 'sonner';

interface Menu {
  id: string;
  title: string;
  isActive: boolean;
  _count?: { categories: number };
  createdAt: string;
}

export default function AdminMenuPage() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchMenus();
  }, []);

  const fetchMenus = async () => {
    try {
      const res = await fetch('/api/admin/menu');
      if (res.ok) {
        const data = await res.json();
        setMenus(data);
      }
    } catch (error) {
      console.error('Failed to fetch menus', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this menu?')) return;
    try {
        const res = await fetch(`/api/admin/menu/${id}`, { method: 'DELETE' });
        if (res.ok) {
            toast.success('Menu deleted successfully');
            fetchMenus();
        } else {
            toast.error('Failed to delete menu');
        }
    } catch (error) {
        console.error('Delete failed', error);
        toast.error('Failed to delete menu');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    
    setUploading(true);
    const formData = new FormData();
    formData.append('file', e.target.files[0]);

    try {
        const res = await fetch('/api/admin/import', {
            method: 'POST',
            body: formData,
        });
        
        if (res.ok) {
            toast.success('Menu imported successfully!');
            fetchMenus();
        } else {
            const err = await res.json();
            if (err.details && Array.isArray(err.details)) {
                toast.error('Import failed', {
                    description: err.details.join(', ')
                });
            } else {
                toast.error(`Import failed: ${err.error}`);
            }
        }
    } catch {
        toast.error('Import failed');
    } finally {
        setUploading(false);
        // Reset input
        e.target.value = '';
    }
  };

  if (loading) return <div className="p-8">Loading menus...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Menu Management</h2>
          <p className="text-muted-foreground">Create and manage your restaurant menus</p>
        </div>
        <div className="flex gap-2">
            <div className="relative">
                <input
                    type="file"
                    accept=".xlsx, .xls, .csv"
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    disabled={uploading}
                />
                <Button variant="outline" disabled={uploading}>
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    {uploading ? 'Importing...' : 'Import Excel'}
                </Button>
            </div>
            
            <Button onClick={() => {
                // TODO: Implement Create Menu Dialog or Page
                router.push('/admin/menu/create');
            }}>
                <Plus className="mr-2 h-4 w-4" /> Create Menu
            </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Menus</CardTitle>
          <CardDescription>Review and manage your menus.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Categories</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created At</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {menus.length === 0 ? (
                  <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          No menus found. Create one or import from Excel.
                      </TableCell>
                  </TableRow>
                ) : (
                  menus.map((menu) => (
                      <TableRow key={menu.id}>
                      <TableCell className="font-medium whitespace-nowrap">{menu.title}</TableCell>
                      <TableCell>{menu._count?.categories || 0}</TableCell>
                      <TableCell>
                          <Badge variant={menu.isActive ? "default" : "secondary"}>
                              {menu.isActive ? "Active" : "Draft"}
                          </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{new Date(menu.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                          <Link href={`/admin/menu/${menu.id}`}>
                              <Button variant="ghost" size="icon">
                              <Edit className="h-4 w-4" />
                              </Button>
                          </Link>
                          <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-red-500 hover:text-red-600 hover:bg-red-50"
                              onClick={() => handleDelete(menu.id)}
                          >
                              <Trash2 className="h-4 w-4" />
                          </Button>
                          </div>
                      </TableCell>
                      </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
