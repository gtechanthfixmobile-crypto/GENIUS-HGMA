import { initializePaystackTransaction } from "../firebase-synch.js";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const origin = new URL(context.request.url).origin;

    const tx = await initializePaystackTransaction(context.env, {
      email: body.email,
      amountNaira: body.amount,
      callbackUrl: `${origin}/developer/Subscription/billing_subscription.html`,
      metadata: {
        planId: body.planId || "custom",
        planName: body.planName || "GENIUS HGMA Plan"
      }
    });

    return json({
      ok: true,
      authorization_url: tx.authorization_url,
      access_code: tx.access_code,
      reference: tx.reference
    });
  } catch (err) {
    return json({ ok: false, error: err?.message || "Payment initialization failed." }, 400);
  }
}
