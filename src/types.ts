// All the types used in the app live here.

// ---------- Literal union types (a value can only be one of these strings) ----------
export type Brand = "Chery" | "OMODA" | "JAECOO";
export type VehicleStatus = "Available" | "Reserved" | "Sold";
export type Transmission = "Automatic" | "Manual";
export type FuelType = "Petrol" | "Diesel" | "Hybrid" | "Electric";

// Lists of the allowed values (readonly: they cannot be changed). Used for dropdowns.
export const BRANDS: readonly Brand[] = ["Chery", "OMODA", "JAECOO"];
export const VEHICLE_STATUSES: readonly VehicleStatus[] = ["Available", "Reserved", "Sold"];
export const TRANSMISSIONS: readonly Transmission[] = ["Automatic", "Manual"];
export const FUEL_TYPES: readonly FuelType[] = ["Petrol", "Diesel", "Hybrid", "Electric"];

// ---------- Vehicle model ----------

// Nested object: the technical details are grouped together
export interface VehicleSpecs {
  color: string;
  transmission: Transmission;
  fuelType: FuelType;
}

export interface Vehicle {
  readonly id: number; // readonly: the id must never change
  brand: Brand;
  model: string;
  year: number;
  price: number; // in US dollars
  specs: VehicleSpecs;
  status: VehicleStatus;
  imageUrl?: string; // optional
}

// ---------- Utility types (made from Vehicle) ----------

// Data we send to create a vehicle (everything except the id)
export type VehicleInput = Omit<Vehicle, "id">;

// Only some fields (used to change just the status)
export type VehicleChanges = Partial<VehicleInput>;

// Only the fields we need to write the name of a vehicle
export type VehicleName = Pick<Vehicle, "brand" | "model" | "year">;

// Total number of vehicles per status, plus the overall total
export type Totals = Record<VehicleStatus, number> & { total: number };

// ---------- Filters and sorting ----------
export type BrandFilter = Brand | "All";
export type StatusFilter = VehicleStatus | "All";

// The filters are readonly: we create a new object instead of changing the old one
export type VehicleFilters = Readonly<{
  search: string;
  brand: BrandFilter;
  status: StatusFilter;
  minPrice: number | null; // null = no minimum
  maxPrice: number | null; // null = no maximum
}>;

// keyof: the sort field must be a real property name of Vehicle
export type SortField = Extract<keyof Vehicle, "price" | "year">;
export type SortDirection = "asc" | "desc";
export type SortOption = "price-asc" | "price-desc" | "year-asc" | "year-desc";

export interface SortSetting {
  field: SortField;
  direction: SortDirection;
  label: string;
}

// Record: one entry for every SortOption
export const SORT_OPTIONS: Record<SortOption, SortSetting> = {
  "year-desc": { field: "year", direction: "desc", label: "Year: newest first" },
  "year-asc": { field: "year", direction: "asc", label: "Year: oldest first" },
  "price-asc": { field: "price", direction: "asc", label: "Price: low to high" },
  "price-desc": { field: "price", direction: "desc", label: "Price: high to low" },
};

// ---------- API responses ----------

// Discriminated union: check "success" to know which one you have
export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiFailure {
  success: false;
  error: string;
}

// T is the type of the data (for example Vehicle or Vehicle[])
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

// ---------- Screen state and form result ----------

// What the page is doing right now (another discriminated union, "kind" tells which)
export type ViewState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; vehicles: Vehicle[] };

// Result of reading the form: either a valid vehicle or a list of errors
export type FormResult =
  | { ok: true; value: VehicleInput }
  | { ok: false; errors: string[] };
