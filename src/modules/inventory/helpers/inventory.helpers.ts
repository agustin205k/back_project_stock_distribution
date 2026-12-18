export interface FillableContainer {
  capacityLiters: number;
  gasPerUnit?: number;
}

export interface FillingConsumption {
  /** Litros de agua que consume el llenado. */
  water: number;
  /** Kg de gas (CO2) que consume el llenado. */
  gas: number;
}

const round = (value: number) => Math.round(value * 1000) / 1000;

/** Calcula cuánta agua y gas se descuentan al llenar `quantity` envases. */
export function calculateFillingConsumption(
  container: FillableContainer,
  quantity: number,
): FillingConsumption {
  return {
    water: round(container.capacityLiters * quantity),
    gas: round((container.gasPerUnit ?? 0) * quantity),
  };
}
