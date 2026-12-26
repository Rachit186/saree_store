import { STORE } from './store';

/**
 * ✏️ EDIT BEFORE LAUNCH. These are sensible starting texts, NOT legal advice.
 * Have them checked by a CA or lawyer and make them match what your shop really does.
 * Razorpay also reviews your website for contact details and policy pages before activating live payments.
 */
const contact = `${STORE.name}, ${STORE.address}. Phone ${STORE.phone}. Email ${STORE.email}.`;

export const POLICIES = {
  shipping: {
    title: 'Shipping policy',
    sections: [
      ['Processing time', ['Orders are packed within 2 working days of payment confirmation (or order confirmation for cash on delivery).']],
      ['Delivery time', ['Delivery usually takes 3 to 7 days across India after dispatch. Remote locations may take longer.', 'You will get the courier name and tracking number on your order page and by email once your parcel ships.']],
      ['Shipping charges', ['Shipping charges, if any, are shown at checkout before you pay. The total you see at checkout is the total you pay.']],
      ['Delivery problems', [`If your parcel is delayed, damaged or lost, contact us. ${contact}`]],
    ],
  },
  returns: {
    title: 'Cancellation, returns and refunds',
    sections: [
      ['Cancelling an order', ['You can cancel an order yourself from your order page until the shop starts packing it. After that, please contact us.', 'Unpaid online orders are cancelled automatically if payment is not completed within 30 minutes.']],
      ['Returns and exchanges', ['Unworn sarees with tags attached can be exchanged within 7 days of delivery. Please keep the original packaging.', 'Because colours can look different on different screens, small variations in shade are not a defect.', 'Sarees that are worn, washed, altered or damaged after delivery cannot be returned.']],
      ['Damaged or wrong item', ['If you receive a damaged or wrong item, contact us within 48 hours of delivery with photos and your order number. We will replace it or refund you.']],
      ['How refunds work', ['Refunds for online payments go back to the original payment method (UPI, card or bank). They usually reach your account within 5 to 7 working days, depending on your bank.', 'For cash-on-delivery orders, we refund by bank transfer or UPI to the account you give us.']],
      ['Contact', [contact]],
    ],
  },
  privacy: {
    title: 'Privacy policy',
    sections: [
      ['What we collect', ['Your name, email address, delivery address, phone number, the items you order and your order history. If you use our AI stylist, the messages you type.']],
      ['How we use it', ['To process and deliver your orders, send order updates, help you with problems, and improve the shop. We do not sell your personal data.']],
      ['Payments', ['Online payments are handled by Razorpay. Your card, UPI and bank details are entered on Razorpay\'s secure window and are never seen or stored by us.']],
      ['AI stylist', ['Messages typed into the AI stylist are sent to Google\'s Gemini service to generate replies. Please do not share sensitive personal information in the chat.']],
      ['Cookies and local storage', ['We store a login token and your recent chat in your browser so the site works as expected. We do not use advertising cookies.']],
      ['Passwords and security', ['Passwords are stored only as secure hashes. We cannot see your password.']],
      ['Your choices', [`You can ask us to see, correct or delete your data by contacting us. ${contact}`]],
    ],
  },
  terms: {
    title: 'Terms and conditions',
    sections: [
      ['Using this website', [`This website is operated by ${STORE.name}. By placing an order you agree to these terms.`]],
      ['Products and prices', ['Prices are in Indian rupees. We try to show accurate photos and descriptions, but colours may vary slightly by screen. Items are sold subject to availability; if something sells out while you check out, we will tell you.']],
      ['Orders and payment', ['An order is confirmed once payment is received (online) or the order is accepted (cash on delivery). We may cancel an order if an item is unavailable or there is an obvious pricing error, and refund anything you paid.']],
      ['AI stylist', ['Our AI stylist can make mistakes. Product details on the product page and at checkout are the ones that count.']],
      ['Accounts', ['Keep your password private. You are responsible for activity on your account.']],
      ['Liability', ['To the extent allowed by law, we are not liable for indirect losses. Nothing here limits your rights under Indian consumer law.']],
      ['Governing law', ['These terms are governed by the laws of India. Disputes fall under the courts of the city where the shop is located.']],
      ['Contact', [contact]],
    ],
  },
};
