//// All the types used in the app is here.

// Literal types: a value can only be one of these exact strings
export type Category = "Beverages" | "Food" | "Stationery" | "Cleaning" | "Other";
export type Unit = "piece" | "box" | "pack" | "bottle" | "kg";

// Lists of the allowed values (used to fill the dropdowns)
export const CATEGORIES: Category[] = ["Beverages", "Food", "Stationery", "Cleaning", "Other"];
export const UNITS: Unit[] = ["piece", "box", "pack", "bottle", "kg"];

// The category filter can also be "All"
export type CategoryFilter = Category | "All";

// A nested object: the stock numbers are grouped together
export interface Stock 
{
  quantity: number;
  minQuantity: number;
}

// One office supply item
export interface Supply 
{
  readonly id: number; // readonly: the id must never change
  name: string;
  category: Category;
  unit: Unit;
  stock: Stock;
  note?: string; // optional: may be missing
}

// The data of a supply before the server gives it an id
export type SupplyInput = Omit<Supply, "id">;
