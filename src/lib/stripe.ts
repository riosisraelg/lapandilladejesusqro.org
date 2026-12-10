/**
 * Stripe en el servidor. La llave secreta vive en .env (STRIPE_SECRET_KEY), nunca en el navegador.
 * Ver .env.example.
 */
import Stripe from 'stripe';
import { TARIFAS_STRIPE_MX, type Desglose, type TarifasDonativo } from './donativos';

let cliente: Stripe | null = null;

/** Cliente de Stripe, o null si falta STRIPE_SECRET_KEY. */
export function stripe(): Stripe | null {
  const llave = process.env.STRIPE_SECRET_KEY?.trim();
  if (!llave) return null;
  cliente ??= new Stripe(llave);
  return cliente;
}

export function stripeConfigurado(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

function numero(valor: string | undefined, porDefecto: number): number {
  const n = Number(valor);
  return valor?.trim() && Number.isFinite(n) && n >= 0 ? n : porDefecto;
}

/** Tarifas para el estimado previo (se pueden ajustar en .env si Stripe cambia sus precios). */
export function tarifasDonativo(): TarifasDonativo {
  return {
    porcentaje: numero(process.env.STRIPE_COMISION_PORCENTAJE, TARIFAS_STRIPE_MX.porcentaje),
    fija: numero(process.env.STRIPE_COMISION_FIJA_MXN, TARIFAS_STRIPE_MX.fija),
    iva: numero(process.env.STRIPE_IVA_PORCENTAJE, TARIFAS_STRIPE_MX.iva),
  };
}

/**
 * Desglose real: lo que Stripe registró en el movimiento de saldo del cobro.
 * `fee` incluye la comisión y su impuesto; el impuesto viene aparte en fee_details (type "tax").
 */
export function desgloseReal(movimiento: Stripe.BalanceTransaction): Desglose {
  const iva = movimiento.fee_details.filter((f) => f.type === 'tax').reduce((suma, f) => suma + f.amount, 0);
  return {
    monto: movimiento.amount,
    comision: movimiento.fee - iva,
    iva,
    neto: movimiento.net,
    moneda: movimiento.currency,
  };
}
