import type { Product } from "../../product/models/product.model";

const CONTAINER_FIELDS = [
  "sodaContainers",
  "containers12L",
  "containers20L",
] as const;

type ReturnableContainer = (typeof CONTAINER_FIELDS)[number];
type ContainerCount = Record<ReturnableContainer, number>;

const FIELD_OF_ASSET: Record<string, ReturnableContainer> = {
  soda: "sodaContainers",
  bidon12: "containers12L",
  bidon20: "containers20L",
};

function containerOf(
  product: Pick<Product, "name" | "asset">,
): ReturnableContainer | null {
  if (product.asset) return FIELD_OF_ASSET[product.asset] ?? null;

  const name = product.name.toLowerCase();

  if (/dispenser/.test(name)) return null;
  if (/soda|sif[oó]n/.test(name)) return "sodaContainers";
  if (/\b12\b/.test(name)) return "containers12L";
  if (/\b20\b|bid[oó]n/.test(name)) return "containers20L";

  return null;
}

function parseReturned(value: unknown): ContainerCount | undefined {
  if (value === undefined || value === null) return undefined;

  if (typeof value !== "object") {
    throw new Error("ENVASES-DEVUELTOS-INVALIDOS");
  }

  const count = {} as ContainerCount;

  for (const field of CONTAINER_FIELDS) {
    const quantity = (value as Record<string, unknown>)[field] ?? 0;

    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 0 ||
      quantity > 10_000
    ) {
      throw new Error("ENVASES-DEVUELTOS-INVALIDOS");
    }

    count[field] = quantity;
  }

  return count;
}

export { CONTAINER_FIELDS, containerOf, parseReturned };
export type { ContainerCount, ReturnableContainer };
