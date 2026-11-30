import {createHmac, timingSafeEqual} from 'node:crypto';

const html = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);
const ngn = new Intl.NumberFormat('en-NG', {style: 'currency', currency: 'NGN'});
const money = kobo => html(ngn.format(Number(kobo) / 100));
const date = new Intl.DateTimeFormat('en-NG', {dateStyle: 'long', timeZone: 'Africa/Lagos'});

export function receiptLinks(secret) {
  const signature = orderId => createHmac('sha256', secret)
    .update('sellora:customer-receipt:v1:' + orderId).digest('hex');

  return {
    path: orderId => '/receipts/' + orderId + '/' + signature(orderId),
    accepts(orderId, token) {
      return /^[a-f0-9]{64}$/.test(token) &&
        timingSafeEqual(Buffer.from(signature(orderId), 'hex'), Buffer.from(token, 'hex'));
    }
  };
}

export function renderReceipt(res, order, lines, accent) {
  const paid = order.payment_status === 'paid';
  const refunded = order.payment_status === 'refunded';
  const issued = paid || refunded;
  const title = issued ? 'Payment receipt' : 'Order confirmation';
  const status = refunded ? 'Refunded' : paid ? 'Paid' : order.status === 'cancelled' ? 'Cancelled · Unpaid' : 'Awaiting payment';
  const colour = /^#[0-9a-f]{6}$/i.test(accent) ? accent : '#166534';
  const orderDate = typeof order.created_at === 'string' && !order.created_at.includes('T')
    ? new Date(order.created_at.replace(' ', 'T') + 'Z') : new Date(order.created_at);
  const rows = lines.map(line => `<tr><td>${html(line.name)}</td><td>${html(line.quantity)}</td><td>${money(line.unit_price)}</td><td>${money(Number(line.unit_price) * line.quantity)}</td></tr>`).join('');
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'private, no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
  });
  res.end(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · ${html(order.merchant)}</title>
<style>
body{font:16px system-ui,sans-serif;background:#f5f7f6;color:#17231f;margin:0}
main{max-width:42rem;margin:2rem auto;padding:clamp(1rem,4vw,2.5rem);background:white;border-top:.5rem solid ${colour}}
h1{margin:.3rem 0 1.5rem}p{overflow-wrap:anywhere}.merchant{font-size:1.3rem;font-weight:700}
table{border-collapse:collapse;width:100%;font-size:.9rem}th,td{border-bottom:1px solid #ccd4ce;padding:.65rem .25rem;text-align:right}
th:first-child,td:first-child{text-align:left;overflow-wrap:anywhere}.total{text-align:right;font-size:1.15rem}.note{color:#46544d}
@media print{body{background:white}main{margin:0 auto}.note{display:none}}
</style></head><body><main>
<div class="merchant">${html(order.merchant)}</div><h1>${title}</h1>
<p><strong>${status}</strong></p><p>Order reference ${html(order.id)}<br>Order placed ${html(date.format(orderDate))}</p>
<table><thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Unit price</th><th scope="col">Amount</th></tr></thead><tbody>${rows}</tbody></table>
<p class="total"><strong>${paid ? 'Total paid' : 'Order total'} · ${money(order.total)}</strong></p>
${issued ? '<p class="note">Use your browser’s Print option to save a PDF or print a copy.</p>' : '<p class="note">Save this link. Your receipt appears after payment is verified.</p>'}
</main></body></html>`);
}
