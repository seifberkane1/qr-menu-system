"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Save, Trash2, Upload } from "lucide-react"

interface MenuItem {
    id: string;
    name: string;
    description: string;
    price: number;
    isAvailable: boolean;
    imageUrl?: string;
    subcategory?: string;
}

interface MenuItemFormProps {
    item: MenuItem;
    isCreating: boolean;
    uploading: boolean;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    onAvailableChange: (checked: boolean) => void;
    onImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onSave: () => void;
    onCancel: () => void;
    onDelete: (id: string) => void;
    hideHeader?: boolean;
}

export function MenuItemForm({
    item,
    isCreating,
    uploading,
    onChange,
    onAvailableChange,
    onImageUpload,
    onSave,
    onCancel,
    onDelete,
    hideHeader = false
}: MenuItemFormProps) {
    return (
        <div className="space-y-4">
            {!hideHeader && (
                <div className="flex justify-between items-center mb-2">
                    <h3 className="font-bold text-lg">{isCreating ? 'Add New Item' : 'Edit Item'}</h3>
                    <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
                </div>
            )}

            <div className="space-y-2">
                <Label>Name</Label>
                <Input name="name" value={item.name} onChange={onChange} />
            </div>

            <div className="space-y-2">
                <Label>Description</Label>
                <Textarea name="description" value={item.description} onChange={onChange} />
            </div>

            <div className="space-y-2">
                <Label>Price (ETB)</Label>
                <Input type="number" step="0.01" name="price" value={item.price} onChange={onChange} />
            </div>

            <div className="space-y-2">
                <Label>Subcategory (Optional)</Label>
                <Input name="subcategory" value={item.subcategory || ''} onChange={onChange} placeholder="e.g., Sandwiches, Beverages" />
            </div>

            <div className="space-y-2">
                <Label className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        checked={item.isAvailable}
                        onChange={(e) => onAvailableChange(e.target.checked)}
                        className="w-4 h-4"
                    />
                    Available
                </Label>
            </div>

            <div className="space-y-2">
                <Label>Image</Label>
                <div className="flex gap-2 items-center">
                    {item.imageUrl && (
                        <div className="w-16 h-16 bg-gray-100 rounded overflow-hidden shrink-0 border">
                            <img src={item.imageUrl} className="w-full h-full object-cover" alt="Preview" />
                        </div>
                    )}
                    <div className="relative overflow-hidden flex-1">
                        <Button variant="secondary" size="sm" disabled={uploading} className="gap-2 w-full">
                            <Upload size={14} />
                            {uploading ? 'Uploading...' : (item.imageUrl ? 'Change Image' : 'Upload Image')}
                        </Button>
                        <input
                            type="file"
                            className="absolute inset-0 opacity-0 cursor-pointer"
                            accept="image/*"
                            onChange={onImageUpload}
                            disabled={uploading}
                        />
                    </div>
                </div>
                <p className="text-xs text-gray-500">JPEG, PNG, WebP (Max 3MB)</p>
            </div>

            <div className="pt-4 flex gap-2">
                <Button className="flex-1 gap-2" onClick={onSave}>
                    <Save size={16} /> {isCreating ? 'Create Item' : 'Save Changes'}
                </Button>
                {!isCreating && (
                    <Button variant="destructive" size="icon" onClick={() => onDelete(item.id)}>
                        <Trash2 size={16} />
                    </Button>
                )}
            </div>
        </div>
    )
}
