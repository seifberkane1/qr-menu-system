'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Utensils, Users, Activity, FileText } from "lucide-react";
import { toast } from 'sonner';

interface DashboardStats {
  menus: { total: number; active: number };
  categories: number;
  items: number;
  recentActivity: Array<{
    id: string;
    name: string;
    updatedAt: string;
    category: {
        name: string;
        menu: { title: string };
    }
  }>;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
        const res = await fetch('/api/admin/dashboard/stats');
        if (res.ok) {
            const data = await res.json();
            setStats(data);
        } else {
            console.error("Failed to fetch stats");
            toast.error("Failed to load dashboard data");
        }
    } catch (error) {
        console.error("Error fetching stats:", error);
        toast.error("Network error loading dashboard");
    } finally {
        setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8">Loading dashboard...</div>;
  }

  // Fallback defaults if stats are missing
  const { menus = { total: 0, active: 0}, categories = 0, items = 0, recentActivity = [] } = stats || {};

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Menu Items</CardTitle>
            <Utensils className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{items}</div>
            <p className="text-xs text-muted-foreground">Across all menus</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Menus</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{menus.active}</div>
            <p className="text-xs text-muted-foreground">of {menus.total} total menus</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Categories</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{categories}</div>
            <p className="text-xs text-muted-foreground">Menu sections</p>
          </CardContent>
        </Card>
        
        {/* Placeholder for future metric */}
        <Card className="opacity-50">
           <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Scans (Coming Soon)</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
             <div className="text-2xl font-bold">--</div>
          </CardContent>
        </Card>
      </div>

       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recent Updates</CardTitle>
          </CardHeader>
          <CardContent>
             {recentActivity.length > 0 ? (
                <div className="space-y-4">
                    {recentActivity.map((item) => (
                        <div key={item.id} className="flex items-center justify-between border-b pb-2 last:border-0 hover:bg-slate-50 p-2 rounded">
                            <div className="space-y-1">
                                <p className="text-sm font-medium leading-none">{item.name}</p>
                                <p className="text-xs text-muted-foreground">
                                    {item.category.menu.title} &gt; {item.category.name}
                                </p>
                            </div>
                            <div className="text-xs text-muted-foreground">
                                {new Date(item.updatedAt).toLocaleDateString()}
                            </div>
                        </div>
                    ))}
                </div>
             ) : (
                 <p className="text-sm text-muted-foreground text-center py-4">No recent activity found.</p>
             )}
          </CardContent>
        </Card>
        <Card className="col-span-3">
           <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Link href="/admin/menu" className="bg-black text-white p-2 rounded text-sm text-center hover:bg-slate-800 transition-colors">Manage Menus</Link>
            <Link href="/admin/settings" className="bg-gray-100 text-black p-2 rounded text-sm text-center hover:bg-gray-200 transition-colors">Restaurant Settings</Link>
            <Link href="/" target="_blank" className="border border-gray-200 text-black p-2 rounded text-sm text-center hover:bg-gray-50 transition-colors">View Public Menu</Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
