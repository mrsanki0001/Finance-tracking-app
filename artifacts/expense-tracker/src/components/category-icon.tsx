import {
  UtensilsCrossed,
  Car,
  Home,
  Tv,
  HeartPulse,
  ShoppingBag,
  Zap,
  Package,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type Category =
  | "Food"
  | "Transport"
  | "Housing"
  | "Entertainment"
  | "Health"
  | "Shopping"
  | "Utilities"
  | "Other";

interface CategoryMeta {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  color: string;
  bg: string;
  label: string;
}

export const CATEGORY_META: Record<string, CategoryMeta> = {
  Food: {
    icon: UtensilsCrossed,
    color: "#16a34a",
    bg: "#dcfce7",
    label: "Food",
  },
  Transport: {
    icon: Car,
    color: "#0891b2",
    bg: "#cffafe",
    label: "Transport",
  },
  Housing: {
    icon: Home,
    color: "#2563eb",
    bg: "#dbeafe",
    label: "Housing",
  },
  Entertainment: {
    icon: Tv,
    color: "#7c3aed",
    bg: "#ede9fe",
    label: "Entertainment",
  },
  Health: {
    icon: HeartPulse,
    color: "#dc2626",
    bg: "#fee2e2",
    label: "Health",
  },
  Shopping: {
    icon: ShoppingBag,
    color: "#d97706",
    bg: "#fef3c7",
    label: "Shopping",
  },
  Utilities: {
    icon: Zap,
    color: "#4f46e5",
    bg: "#e0e7ff",
    label: "Utilities",
  },
  Other: {
    icon: Package,
    color: "#6b7280",
    bg: "#f3f4f6",
    label: "Other",
  },
};

const FALLBACK: CategoryMeta = {
  icon: Package,
  color: "#6b7280",
  bg: "#f3f4f6",
  label: "Other",
};

interface CategoryIconProps {
  category: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: { outer: "w-8 h-8 rounded-lg", inner: "w-3.5 h-3.5" },
  md: { outer: "w-10 h-10 rounded-xl", inner: "w-4.5 h-4.5" },
  lg: { outer: "w-12 h-12 rounded-xl", inner: "w-5.5 h-5.5" },
};

export function CategoryIcon({ category, size = "md", className }: CategoryIconProps) {
  const meta = CATEGORY_META[category] ?? FALLBACK;
  const Icon = meta.icon;
  const { outer, inner } = SIZE_MAP[size];

  return (
    <div
      className={cn("flex items-center justify-center flex-shrink-0", outer, className)}
      style={{ background: meta.bg }}
      title={meta.label}
    >
      <Icon className={inner} style={{ color: meta.color }} />
    </div>
  );
}

export function getCategoryColor(category: string): string {
  return (CATEGORY_META[category] ?? FALLBACK).color;
}

export function getCategoryBg(category: string): string {
  return (CATEGORY_META[category] ?? FALLBACK).bg;
}
