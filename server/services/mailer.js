import nodemailer from 'nodemailer';

/**
 * Email sending (order confirmations, password reset, abandoned-cart reminders).
 * Works with ANY SMTP provider (Brevo, Resend, Gmail app password, your host...). Set SMTP_* in server/.env.
 * If SMTP is not configured the message is printed in the server terminal instead, so development still works.
 */
let transporter = null;
export const mailEnabled = () => !!process.env.SMTP_HOST;

export async function sendMail({ to, subject, text }) {
  if (!mailEnabled()) {
    if (process.env.NODE_ENV !== 'production') console.log(`\n[email not configured] To: ${to}\nSubject: ${subject}\n${text}\n`);
    else console.log(`[email not configured] would have sent "${subject}" to ${to}`);
    return false;
  }
  try {
    transporter ||= nodemailer.createTransport({
      host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587, secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
    await transporter.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
    return true;
  } catch (e) {
    console.error('Email failed:', e.message); // never let a mail problem break an order
    return false;
  }
}

const rupees = (n) => `Rs ${Number(n).toLocaleString('en-IN')}`;
const shop = () => process.env.SITE_URL || process.env.CLIENT_URL || '';

export function sendOrderEmail(user, order, kind) {
  const id = String(order._id).slice(-6).toUpperCase();
  const lines = order.items.map((i) => `  ${i.quantity} x ${i.name}${i.color ? ` (${i.color})` : ''} : ${rupees(i.unitPrice * i.quantity)}`).join('\n');
  const how = order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Paid online';
  const intro = { placed: `Thank you! We have received your order #${id}.`, shipped: `Good news! Your order #${id} has been shipped.` }[kind];
  const track = kind === 'shipped' && order.tracking?.trackingNumber ? `\nCourier: ${order.tracking.courier || '-'}\nTracking number: ${order.tracking.trackingNumber}\n` : '';
  const text = `Hi ${user.name},\n\n${intro}\n\n${lines}\n\nSubtotal: ${rupees(order.subtotal ?? order.totalAmount)}\nShipping: ${rupees(order.shippingFee || 0)}\nTotal: ${rupees(order.totalAmount)} (${how})\n${track}\nView your order: ${shop()}/order/${order._id}\n\nThank you for shopping with us.`;
  return sendMail({ to: user.email, subject: kind === 'shipped' ? `Your order #${id} has shipped` : `Order #${id} confirmed`, text });
}
