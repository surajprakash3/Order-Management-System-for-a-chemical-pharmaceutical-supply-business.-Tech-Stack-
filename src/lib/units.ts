import { Prisma } from "@prisma/client";
type Decimal = Prisma.Decimal;
const Decimal = Prisma.Decimal;

export type UnitType = "WEIGHT" | "VOLUME" | "COUNT";

export const UNITS = {
  g: { label: "Grams (g)", type: "WEIGHT" as UnitType, scale: 1 },
  kg: { label: "Kilograms (kg)", type: "WEIGHT" as UnitType, scale: 1000 },
  mL: { label: "Milliliters (mL)", type: "VOLUME" as UnitType, scale: 1 },
  L: { label: "Liters (L)", type: "VOLUME" as UnitType, scale: 1000 },
  item: { label: "Items (item)", type: "COUNT" as UnitType, scale: 1 },
} as const;

export type SupportedUnit = keyof typeof UNITS;

/**
 * Gets the unit category/type for a given unit string.
 */
export function getUnitType(unit: string): UnitType | null {
  if (unit in UNITS) {
    return UNITS[unit as SupportedUnit].type;
  }
  return null;
}

/**
 * Checks if two units are compatible (same category).
 */
export function isCompatibleUnit(unitA: string, unitB: string): boolean {
  const typeA = getUnitType(unitA);
  const typeB = getUnitType(unitB);
  return typeA !== null && typeA === typeB;
}

/**
 * Converts a quantity from a selected unit to its internal base unit.
 * Weight -> grams (g)
 * Volume -> milliliters (mL)
 * Count -> items (item)
 */
export function convertToBase(quantity: number | Decimal | string, fromUnit: SupportedUnit): Decimal {
  const qtyDecimal = new Decimal(quantity.toString());
  const scale = UNITS[fromUnit].scale;
  return qtyDecimal.mul(scale);
}

/**
 * Converts a quantity from the base unit to a selected unit.
 */
export function convertFromBase(quantity: number | Decimal | string, toUnit: SupportedUnit): Decimal {
  const qtyDecimal = new Decimal(quantity.toString());
  const scale = UNITS[toUnit].scale;
  return qtyDecimal.div(scale);
}

/**
 * Calculates total price given a base price (per base unit) and quantity in the base unit.
 */
export function calculatePrice(basePrice: number | Decimal | string, baseQuantity: number | Decimal | string): Decimal {
  const price = new Decimal(basePrice.toString());
  const qty = new Decimal(baseQuantity.toString());
  return price.mul(qty);
}

/**
 * Helper to get available units for a given base unit category.
 */
export function getAvailableUnits(baseUnit: SupportedUnit): SupportedUnit[] {
  const type = getUnitType(baseUnit);
  if (!type) return [];
  return Object.keys(UNITS).filter(
    (key) => UNITS[key as SupportedUnit].type === type
  ) as SupportedUnit[];
}

/**
 * Format a base unit quantity nicely (e.g. 1500 g -> 1.5 kg, 2500 mL -> 2.5 L)
 */
export function formatQuantity(quantity: number | Decimal | string, baseUnit: SupportedUnit): string {
  const qty = new Decimal(quantity.toString());
  const type = getUnitType(baseUnit);

  if (type === "WEIGHT") {
    if (qty.gte(1000)) {
      return `${qty.div(1000).toNumber().toLocaleString()} kg`;
    }
    return `${qty.toNumber().toLocaleString()} g`;
  }

  if (type === "VOLUME") {
    if (qty.gte(1000)) {
      return `${qty.div(1000).toNumber().toLocaleString()} L`;
    }
    return `${qty.toNumber().toLocaleString()} mL`;
  }

  return `${qty.toNumber().toLocaleString()} items`;
}
