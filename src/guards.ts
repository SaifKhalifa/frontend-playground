// Type guards: functions that check a value at runtime and tell TypeScript its type.
import {
  Brand, VehicleStatus, Transmission, FuelType, SortOption, Vehicle,
  BRANDS, VEHICLE_STATUSES, TRANSMISSIONS, FUEL_TYPES, SORT_OPTIONS,
} from "./types.js";

// Checks that a plain string is really a Brand (and tells TypeScript)
export function isBrand(value: string): value is Brand {
  return (BRANDS as readonly string[]).includes(value);
}

export function isVehicleStatus(value: string): value is VehicleStatus {
  return (VEHICLE_STATUSES as readonly string[]).includes(value);
}

export function isTransmission(value: string): value is Transmission {
  return (TRANSMISSIONS as readonly string[]).includes(value);
}

export function isFuelType(value: string): value is FuelType {
  return (FUEL_TYPES as readonly string[]).includes(value);
}

export function isSortOption(value: string): value is SortOption {
  return Object.keys(SORT_OPTIONS).includes(value);
}

// Checks that something unknown is an object we can read properties from
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// Checks that data from the server really looks like a Vehicle
export function isVehicle(value: unknown): value is Vehicle {
  if (!isRecord(value)) return false;

  const specs = value.specs;
  return (
    typeof value.id === "number" &&
    typeof value.brand === "string" && isBrand(value.brand) &&
    typeof value.model === "string" &&
    typeof value.year === "number" &&
    typeof value.price === "number" &&
    typeof value.status === "string" && isVehicleStatus(value.status) &&
    isRecord(specs) &&
    typeof specs.color === "string" &&
    typeof specs.transmission === "string" && isTransmission(specs.transmission) &&
    typeof specs.fuelType === "string" && isFuelType(specs.fuelType)
  );
}

export function isVehicleList(value: unknown): value is Vehicle[] {
  return Array.isArray(value) && value.every(isVehicle);
}

export function isNull(value: unknown): value is null {
  return value === null;
}

// Exhaustive checking: if we forget to handle a case in a switch,
// TypeScript shows an error here because the value is not "never".
export function assertNever(value: never): never {
  throw new Error(`Unhandled value: ${JSON.stringify(value)}`);
}
