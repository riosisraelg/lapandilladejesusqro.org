import { NextResponse } from 'next/server';
import { stripe } from '../../../../lib/stripe';
import { aCentavos, montoValido, MONTO_MAXIMO, MONTO_MINIMO } from '../../../../lib/donativos';

/**
 * POST /api/donaciones/checkout  { monto: 200 }  →  { url }
 * Abre el pago de Stripe (Checkout) por el monto en pesos. Al terminar, Stripe regresa a
 * /donaciones?donativo=<sesión>, donde la página pide el desglose real a /api/donaciones/resumen.
 */
export async function POST(req: Request) {
  const s = stripe();
  if (!s) {
    return NextResponse.json({ error: 'Las donaciones en línea aún no están activas.' }, { status: 503 });
  }

  let cuerpo: { monto?: unknown } = {};
  try {
    cuerpo = await req.json();
  } catch {
    // cuerpo vacío o inválido: lo rechaza la validación de abajo
  }
  const monto = montoValido(cuerpo.monto);
  if (monto === null) {
    return NextResponse.json(
      { error: `Elige un monto entre $${MONTO_MINIMO} y $${MONTO_MAXIMO.toLocaleString('es-MX')} MXN.` },
      { status: 400 },
    );
  }

  const sitio = process.env.SITIO_URL?.trim().replace(/\/$/, '') || new URL(req.url).origin;
  try {
    const sesion = await s.checkout.sessions.create({
      mode: 'payment',
      submit_type: 'donate',
      locale: 'es-419',
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'mxn',
            unit_amount: aCentavos(monto),
            product_data: {
              name: 'Donativo a La Pandilla de Jesús',
              description: 'Misiones, retiros Kerigma, apostolado del hospital y colectas.',
            },
          },
        },
      ],
      // Cobro inmediato: con 'automatic_async' (lo normal en la API nueva) la comisión e IVA
      // reales (balance_transaction) llegan después y al volver solo habría estimado.
      payment_intent_data: { capture_method: 'automatic' },
      success_url: `${sitio}/donaciones?donativo={CHECKOUT_SESSION_ID}`,
      cancel_url: `${sitio}/donaciones?donativo=cancelado`,
      metadata: { origen: 'donaciones' },
    });
    return NextResponse.json({ url: sesion.url });
  } catch (e) {
    console.error('Stripe checkout:', e);
    return NextResponse.json({ error: 'No pudimos abrir el pago. Intenta de nuevo en un momento.' }, { status: 502 });
  }
}
