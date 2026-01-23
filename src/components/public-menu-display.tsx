"use client"

import { useState, useMemo } from "react"
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion"
import { MenuSearchInput } from "./menu-search-input"
import ExpandableMenuCard from "@/components/expandable-menu-card"

// Types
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

interface PublicMenuDisplayProps {
    categories: MenuCategory[];
    updatedAt: string;
}

export function PublicMenuDisplay({ categories, updatedAt }: PublicMenuDisplayProps) {
    const [searchQuery, setSearchQuery] = useState("");

    const filteredCategories = useMemo(() => {
        if (!searchQuery.trim()) return categories;

        const lowQuery = searchQuery.toLowerCase();

        return categories.map(category => {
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
        }).filter(category => category.items.length > 0); // Only keep categories with matching items
    }, [categories, searchQuery]);

    return (
        <div className="p-4 max-w-5xl mx-auto space-y-6 -mt-6 relative z-20">
            <div className="bg-white rounded-lg shadow-lg p-6 text-center space-y-4">
                <p className="text-gray-500 font-medium">Menu updated: {new Date(updatedAt).toLocaleDateString()} {new Date(updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                
                <div className="max-w-md mx-auto">
                    <MenuSearchInput 
                        value={searchQuery}
                        onChange={setSearchQuery}
                        placeholder="Search for dishes, drinks..."
                    />
                </div>
            </div>

            {filteredCategories.length === 0 ? (
                <div className="text-center py-12 text-gray-500 bg-white rounded-lg shadow-sm">
                    <p>No items found matching "{searchQuery}"</p>
                </div>
            ) : (
                <Accordion type="multiple" defaultValue={categories.map(c => c.id)} className="space-y-6">
                    {filteredCategories.map((category) => {
                        // Group items by subcategory
                        const groupedItems: Record<string, MenuItem[]> = {};
                        category.items.forEach(item => {
                            const sub = item.subcategory || 'General';
                            if (!groupedItems[sub]) groupedItems[sub] = [];
                            groupedItems[sub].push(item);
                        });

                        // Determine order
                        const subcategories = Object.keys(groupedItems).sort((a, b) => {
                            if (a === 'General') return -1;
                            if (b === 'General') return 1;
                            return a.localeCompare(b);
                        });

                        return (
                            <AccordionItem key={category.id} value={category.id} className="bg-white rounded-lg shadow-sm border-none overflow-hidden">
                                <AccordionTrigger className="px-6 py-4 hover:no-underline bg-white">
                                    <span className="text-xl font-bold text-gray-800">{category.name}</span>
                                    {searchQuery && <span className="text-sm font-normal text-gray-500 ml-2">({category.items.length} matches)</span>}
                                </AccordionTrigger>
                                <AccordionContent className="px-6 pb-6">
                                    <div className="space-y-8">
                                        {subcategories.map(sub => (
                                            <div key={sub}>
                                                {sub !== 'General' && (
                                                    <h3 className="text-lg font-semibold text-gray-600 mb-3 border-b pb-2">{sub}</h3>
                                                )}
                                                <ExpandableMenuCard items={groupedItems[sub]} />
                                            </div>
                                        ))}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        )
                    })}
                </Accordion>
            )}
        </div>
    )
}
