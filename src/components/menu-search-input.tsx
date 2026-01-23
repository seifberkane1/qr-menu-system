"use client"

import { Input } from "@/components/ui/input"
import { Search } from "lucide-react"

interface MenuSearchInputProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
}

export function MenuSearchInput({ value, onChange, placeholder = "Search items...", className }: MenuSearchInputProps) {
    return (
        <div className={`relative ${className}`}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input 
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="pl-9 bg-white"
                placeholder={placeholder}
            />
        </div>
    )
}
