export function formatNominalInput(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function parseNominalInput(value: string): number {
  return Number(value.replace(/\./g, ""));
}
