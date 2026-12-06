// Helper functions that work with vehicle data (they do not touch the page).
import {
  Vehicle, VehicleName, VehicleStatus, VehicleFilters, Totals,
  SortOption, SortDirection, SORT_OPTIONS,
} from "./types.js";
import { assertNever } from "./guards.js";

// Keep only the vehicles that match all the filters
export function filterVehicles(vehicles: Vehicle[], filters: VehicleFilters): Vehicle[] {
  const search = filters.search.trim().toLowerCase();

  return vehicles.filter((vehicle) => {
    const matchesSearch =
      vehicle.brand.toLowerCase().includes(search) || vehicle.model.toLowerCase().includes(search);
    const matchesBrand = filters.brand === "All" || vehicle.brand === filters.brand;
    const matchesStatus = filters.status === "All" || vehicle.status === filters.status;
    const matchesMin = filters.minPrice === null || vehicle.price >= filters.minPrice;
    const matchesMax = filters.maxPrice === null || vehicle.price <= filters.maxPrice;

    return matchesSearch && matchesBrand && matchesStatus && matchesMin && matchesMax;
  });
}

// Generic sort: works for any object that has a number in the property "key".
// Returns a new array (the old one is not changed).
export function sortByNumber<K extends string, T extends Record<K, number>>(
  items: T[],
  key: K,
  direction: SortDirection
): T[] {
  const sorted = [...items].sort((a, b) => a[key] - b[key]);
  return direction === "asc" ? sorted : sorted.reverse();
}

export function sortVehicles(vehicles: Vehicle[], option: SortOption): Vehicle[] {
  const setting = SORT_OPTIONS[option];
  return sortByNumber(vehicles, setting.field, setting.direction);
}

// Count the vehicles for the dashboard
export function calculateTotals(vehicles: Vehicle[]): Totals {
  const totals: Totals = { total: vehicles.length, Available: 0, Reserved: 0, Sold: 0 };

  for (const vehicle of vehicles) {
    totals[vehicle.status] += 1;
  }
  return totals;
}

// "Chery Tiggo 7 Pro (2025)"
export function vehicleName(vehicle: VehicleName): string {
  return `${vehicle.brand} ${vehicle.model} (${vehicle.year})`;
}

export function formatPrice(price: number): string {
  return "$" + price.toLocaleString("en-US");
}

// Bootstrap color for each status.
// If a new status is added and we forget it here, TypeScript shows an error (never).
export function statusColor(status: VehicleStatus): string {
  switch (status) {
    case "Available":
      return "success";
    case "Reserved":
      return "warning";
    case "Sold":
      return "secondary";
    default:
      return assertNever(status);
  }
}

// Turn the text of a number input into a number (empty text = null)
export function parseOptionalNumber(text: string): number | null {
  if (text.trim() === "") return null;
  const value = Number(text);
  return Number.isNaN(value) ? null : value;
}

// Stop text typed by the user from being treated as HTML
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
