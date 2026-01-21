'use client';
import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Building2, ExternalLink, Plus } from "lucide-react";
import { toast } from 'sonner';

interface Restaurant {
    id: string;
    name: string;
    slug: string;
    createdAt: string;
}

export default function RestaurantsPage() {
    const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
    const [loading, setLoading] = useState(true);
    const [createName, setCreateName] = useState('');
    const [creating, setCreating] = useState(false);

    useEffect(() => {
        fetchRestaurants();
    }, []);

    const fetchRestaurants = async () => {
        try {
            const res = await fetch('/api/admin/restaurants');
            if (res.ok) {
                const data = await res.json();
                setRestaurants(data);
            } else if (res.status === 401) {
                 // Not authorized (not super admin), likely redirect handled by middleware or layout, but good to handle
                 window.location.href = '/admin/dashboard';
            }
        } catch (error) {
            console.error('Failed to fetch', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async () => {
        if (!createName) return;
        setCreating(true);
        try {
            const res = await fetch('/api/admin/restaurants', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: createName })
            });

            if (res.ok) {
                setCreateName('');
                fetchRestaurants();
                toast.success('Restaurant created successfully');
            } else {
                toast.error('Failed to create restaurant');
            }
        } catch (error) {
            console.error(error);
            toast.error('Failed to create restaurant');
        } finally {
            setCreating(false);
        }
    };

    const handleSwitch = async (restaurantId: string) => {
        try {
            const res = await fetch('/api/admin/switch-restaurant', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ restaurantId })
            });

            if (res.ok) {
                // Hard reload to refresh layout/sidebar/context
                window.location.href = '/admin/dashboard'; 
            } else {
                toast.error('Failed to switch context');
            }
        } catch (error) {
            console.error(error);
            toast.error('Failed to switch context');
        }
    };

    if (loading) return <div className="p-8">Loading...</div>;

    return (
        <div className="p-8 max-w-6xl mx-auto space-y-8">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Manage Restaurants</h1>
            </div>

            <div className="flex gap-8 items-start">
                <div className="flex-1">
                    <Card>
                        <CardHeader>
                            <CardTitle>All Cafes</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Name</TableHead>
                                        <TableHead>Slug</TableHead>
                                        <TableHead>Created</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {restaurants.map((r) => (
                                        <TableRow key={r.id}>
                                            <TableCell className="font-medium">{r.name}</TableCell>
                                            <TableCell className="text-gray-500">{r.slug}</TableCell>
                                            <TableCell>{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                                            <TableCell className="text-right">
                                                <Button size="sm" onClick={() => handleSwitch(r.id)} className="gap-2">
                                                    <ExternalLink size={14} /> Manage
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>

                <div className="w-80 shrink-0">
                    <Card>
                        <CardHeader>
                            <CardTitle>Create New Cafe</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Input 
                                    placeholder="Cafe Name" 
                                    value={createName}
                                    onChange={(e) => setCreateName(e.target.value)}
                                />
                                <p className="text-xs text-gray-500">Slug will be auto-generated.</p>
                            </div>
                            <Button className="w-full gap-2" onClick={handleCreate} disabled={creating || !createName}>
                                <Plus size={16} /> Create
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
