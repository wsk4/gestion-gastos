import {
  CupSoda,
  Fuel,
  Milestone,
  Package,
  Receipt,
  Truck,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { categoryColor } from "@/lib/categories";

const ICONS: Record<string, LucideIcon> = {
  COMBUSTIBLE: Fuel,
  COMIDAS: UtensilsCrossed,
  BEBESTIBLES: CupSoda,
  PEAJES: Milestone,
  MATERIALES: Package,
  TRANSPORTE: Truck,
  OTROS: Receipt,
};

export function CategoryIcon({
  category,
  className = "size-5",
}: {
  category: string;
  className?: string;
}) {
  const Icon = ICONS[category] ?? Receipt;
  return (
    <Icon className={className} style={{ color: categoryColor(category) }} />
  );
}

export function CategoryTile({
  category,
  className = "size-11 rounded-xl",
  iconClassName = "size-5",
}: {
  category: string;
  className?: string;
  iconClassName?: string;
}) {
  const color = categoryColor(category);
  return (
    <span
      className={`grid shrink-0 place-items-center ${className}`}
      style={{ backgroundColor: `${color}1f`, border: `1px solid ${color}33` }}
      aria-hidden="true"
    >
      <CategoryIcon category={category} className={iconClassName} />
    </span>
  );
}
