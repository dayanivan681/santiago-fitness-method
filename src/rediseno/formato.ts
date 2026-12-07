/** Números de la interfaz: siempre con coma decimal («2,5 lb/lado»). */
export function numero(valor: number, decimales = 1): string {
  const factor = 10 ** decimales;
  return (Math.round(valor * factor) / factor).toLocaleString("es", {
    maximumFractionDigits: decimales,
    useGrouping: false,
  });
}
