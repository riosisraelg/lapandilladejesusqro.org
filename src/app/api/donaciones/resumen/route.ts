import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { desgloseReal, stripe, tarifasDonativo } from '../../../../lib/stripe';
import { estimarDesglose, type ResumenDonativo } from '../../../../lib/donativos';

const SIN_CACHE = { 'Cache-Control': 'no-store' };

/**
 * GET /api/donaciones/resumen?sesion=cs_…  →  ResumenDonativo
 * Desglose real de un donativo: comisión de Stripe, impuesto y neto, tal como los registró Stripe.
 * Si Stripe todavía no los tiene (p. ej. pago en OXXO pendiente), regresa el estimado con real: false.
 * Solo regresa cifras: nada de nombres ni correos.
 */
export async function GET(req: Request) {
  const s = stripe();
  if (!s) return NextResponse.json({ error: 'Stripe no está configurado.' }, { status: 503, headers: SIN_CACHE });

  const id = new URL(req.url).searchParams.get('sesion') ?? '';
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) {
    return NextResponse.json({ error: 'Sesión inválida.' }, { status: 400, headers: SIN_CACHE });
  }

  try {
    const sesion = await s.checkout.sessions.retrieve(id, {
      expand: ['payment_intent.latest_charge.balance_transaction'],
    });
    const intento = sesion.payment_intent as Stripe.PaymentIntent | null;
    const cargo = intento?.latest_charge as Stripe.Charge | null | undefined;
    const movimiento = cargo?.balance_transaction;

    const estado: ResumenDonativo['estado'] =
      sesion.payment_status === 'paid' ? 'pagado' : sesion.status === 'complete' ? 'pendiente' : 'sin-pagar';

    const resumen: ResumenDonativo =
      movimiento && typeof movimiento === 'object'
        ? { estado, real: true, desglose: desgloseReal(movimiento) }
        : { estado, real: false, desglose: estimarDesglose(sesion.amount_total ?? 0, tarifasDonativo()) };
    return NextResponse.json(resumen, { headers: SIN_CACHE });
  } catch (e) {
    console.error('Stripe resumen:', e);
    return NextResponse.json({ error: 'No encontramos ese donativo.' }, { status: 404, headers: SIN_CACHE });
  }
}
