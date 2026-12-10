/**
 * Donativos en línea con Stripe: cuánto se queda Stripe, cuánto es de impuesto
 * y cuánto llega a La Pandilla.
 *
 * Sirve en el servidor y en el navegador: aquí no hay llaves ni secretos.
 * Las cifras van en centavos (enteros) para no perder centavos al redondear.
 */

/** Tarifas de Stripe para el estimado antes de pagar. */
export interface TarifasDonativo {
  porcentaje: number; // comisión por cobro, en % (Stripe México: 3.6)
  fija: number; // comisión fija por cobro, en pesos (Stripe México: 3)
  iva: number; // IVA sobre la comisión, en % (México: 16)
}

/** Stripe México, tarjeta nacional: 3.6% + $3 MXN por cobro, más IVA sobre la comisión. */
export const TARIFAS_STRIPE_MX: TarifasDonativo = { porcentaje: 3.6, fija: 3, iva: 16 };

export const MONTO_MINIMO = 10; // Stripe no cobra menos de $10 MXN
export const MONTO_MAXIMO = 100_000;
export const MONTOS_SUGERIDOS = [100, 200, 500, 1000];

/** Cómo se reparte un donativo. */
export interface Desglose {
  monto: number; // lo que da la persona
  comision: number; // comisión de la plataforma de pago (Stripe)
  iva: number; // impuesto sobre esa comisión
  neto: number; // lo que llega a La Pandilla
  moneda: string; // 'mxn'
}

/** Respuesta de /api/donaciones/resumen al volver de Stripe. */
export interface ResumenDonativo {
  estado: 'pagado' | 'pendiente' | 'sin-pagar';
  real: boolean; // true: cifras que reporta Stripe; false: todavía es el estimado
  desglose: Desglose;
}

export function aCentavos(pesos: number): number {
  return Math.round(pesos * 100);
}

/** Estimado antes de pagar, con las tarifas dadas. */
export function estimarDesglose(montoCentavos: number, t: TarifasDonativo = TARIFAS_STRIPE_MX): Desglose {
  const comision = Math.round((montoCentavos * t.porcentaje) / 100) + aCentavos(t.fija);
  const iva = Math.round((comision * t.iva) / 100);
  return { monto: montoCentavos, comision, iva, neto: montoCentavos - comision - iva, moneda: 'mxn' };
}

/** Lee el monto (en pesos) que escribe la persona. null si no es válido. */
export function montoValido(pesos: unknown): number | null {
  const n = typeof pesos === 'string' ? Number(pesos.replace(/[$,\s]/g, '')) : Number(pesos);
  if (!Number.isFinite(n)) return null;
  const redondeado = Math.round(n * 100) / 100;
  return redondeado >= MONTO_MINIMO && redondeado <= MONTO_MAXIMO ? redondeado : null;
}

export function formatoDinero(centavos: number, moneda = 'mxn'): string {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: moneda.toUpperCase() }).format(centavos / 100);
}
