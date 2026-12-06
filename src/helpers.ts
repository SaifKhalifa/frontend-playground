import { Supply, CategoryFilter, Category, Unit, CATEGORIES, UNITS } from "./types.js";

// An item needs restocking when the quantity is below the minimum
export function isLowStock(supply: Supply): boolean 
{
  return supply.stock.quantity < supply.stock.minQuantity;
}

// Apply the search text, the category filter and the "needs restock" filter
export function filterSupplies
(
  supplies: Supply[],
  searchText: string,
  category: CategoryFilter,
  onlyLowStock: boolean
): Supply[] 
{
  const search = searchText.trim().toLowerCase();

  return supplies.filter((supply) => 
  {
    const matchesName = supply.name.toLowerCase().includes(search);
    const matchesCategory = category === "All" || supply.category === category;
    const matchesStock = !onlyLowStock || isLowStock(supply);
    return matchesName && matchesCategory && matchesStock;
  });
}

// How many items need restocking
export function countLowStock(supplies: Supply[]): number 
{
  return supplies.filter(isLowStock).length;
}

// Stop text typed by the user from being treated as HTML
export function escapeHtml(text: string): string 
{
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Type guards: check that a plain string is really a Category / Unit
export function isCategory(value: string): value is Category 
{
  return (CATEGORIES as string[]).includes(value);
}

export function isUnit(value: string): value is Unit 
{
  return (UNITS as string[]).includes(value);
}
