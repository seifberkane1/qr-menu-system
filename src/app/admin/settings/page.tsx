'use client';
import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Save, Upload, Loader2 } from "lucide-react";
import { toast } from 'sonner';

interface RestaurantSettings {
    name: string;
    description: string;
    logo: string;
    coverImage: string;
}

export default function SettingsPage() {
    const [settings, setSettings] = useState<RestaurantSettings>({
        name: '', description: '', logo: '', coverImage: ''
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState<'logo' | 'cover' | null>(null);

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const res = await fetch('/api/admin/restaurant');
            if (res.ok) {
                const data = await res.json();
                setSettings({
                    name: data.name || '',
                    description: data.description || '',
                    logo: data.logo || '',
                    coverImage: data.coverImage || ''
                });
            }
        } catch (error) {
            console.error('Failed to load settings', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await fetch('/api/admin/restaurant', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings)
            });
            if (res.ok) {
                toast.success('Settings saved successfully!');
            } else {
                toast.error('Failed to save settings');
            }
        } catch (error) {
            console.error('Save failed', error);
        } finally {
            setSaving(false);
        }
    };

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'cover') => {
        const file = e.target.files?.[0];
        if (!file) return;
        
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
        
        setUploading(type);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('/api/admin/upload', {
                method: 'POST',
                body: formData
            });

            if (res.ok) {
                const data = await res.json();
                setSettings(prev => ({ ...prev, [type === 'logo' ? 'logo' : 'coverImage']: data.url }));
                toast.success('Image uploaded successfully!');
            } else {
                const errorData = await res.json().catch(() => ({ error: 'Upload failed' }));
                toast.error(`Upload failed: ${errorData.error}`);
            }
        } catch (error) {
            console.error('Upload error', error);
            toast.error('Network error during upload. Please check your connection and try again.');
        } finally {
            setUploading(null);
            e.target.value = ''; // Reset input for next upload
        }
    };

    if (loading) return <div className="p-8">Loading...</div>;

    return (
        <div className="p-8 max-w-4xl mx-auto space-y-6">
            <h1 className="text-3xl font-bold">Cafe Settings</h1>
            
            <div className="grid gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Brand Identity</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Cafe Name</Label>
                            <Input 
                                value={settings.name} 
                                onChange={e => setSettings({...settings, name: e.target.value})} 
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Description</Label>
                            <Textarea 
                                className="h-24"
                                placeholder="Tell your customers about your cafe..."
                                value={settings.description}
                                onChange={e => setSettings({...settings, description: e.target.value})} 
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Visuals</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* Logo Upload */}
                        <div className="flex items-center gap-6">
                            <div className="w-24 h-24 bg-gray-100 rounded-full overflow-hidden shrink-0 border relative">
                                {settings.logo ? (
                                    <img src={settings.logo} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="flex items-center justify-center h-full text-xs text-gray-400">No Logo</div>
                                )}
                            </div>
                            <div className="space-y-2">
                                <Label>Logo</Label>
                                <div className="relative">
                                    <Button variant="outline" disabled={uploading === 'logo'}>
                                        {uploading === 'logo' ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <Upload className="mr-2 h-4 w-4" />}
                                        Upload Logo
                                    </Button>
                                    <input 
                                        type="file" 
                                        className="absolute inset-0 opacity-0 cursor-pointer" 
                                        accept="image/*"
                                        onChange={e => handleUpload(e, 'logo')}
                                        disabled={uploading === 'logo'}
                                    />
                                </div>
                                <p className="text-xs text-gray-500">Square image, recommended 500x500px (Max 3MB)</p>
                            </div>
                        </div>

                        {/* Cover Image Upload */}
                         <div className="space-y-4">
                            <Label>Banner / Cover Image</Label>
                            <div className="w-full h-48 bg-slate-100 rounded-lg overflow-hidden border relative flex items-center justify-center group">
                                {settings.coverImage ? (
                                    <img src={settings.coverImage} className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-gray-400">No Cover Image</span>
                                )}
                                
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                     <div className="relative">
                                        <Button variant="secondary">Change Cover</Button>
                                        <input 
                                            type="file" 
                                            className="absolute inset-0 opacity-0 cursor-pointer" 
                                            accept="image/*"
                                            onChange={e => handleUpload(e, 'cover')}
                                            disabled={uploading === 'cover'}
                                        />
                                    </div>
                                </div>
                            </div>
                            <p className="text-xs text-gray-500">Wide image, recommended 1920x600px (Max 3MB)</p>
                         </div>
                    </CardContent>
                </Card>

                <div className="flex justify-end">
                    <Button size="lg" onClick={handleSave} disabled={saving}>
                        {saving ? 'Saving...' : 'Save Changes'}
                    </Button>
                </div>
            </div>
        </div>
    );
}
