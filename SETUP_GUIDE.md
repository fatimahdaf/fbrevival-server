# F & B Revival — Setup & Testing Guide

## Project Files

| File | Purpose |
|------|---------|
| `index.html` | Website (products, cart, checkout, contact) |
| `server.js` | Backend that connects to MyFatoorah (required for payments) |

> **Important:** Payments cannot work with `index.html` alone. MyFatoorah blocks direct browser calls. The server handles payment securely.

---

## Requirements

- **Node.js 18+** — download from https://nodejs.org
- A web browser (Chrome, Edge, Firefox)
- MyFatoorah account (for live payments later)

---

## Step 1 — Install Node.js

1. Download and install Node.js (LTS version)
2. Open terminal / Command Prompt
3. Verify installation:
   ```bash
   node --version
   ```

---

## Step 2 — Run Locally (Testing)

1. Open terminal in the project folder:
   ```bash
   cd path/to/payment
   ```

2. Start the server:
   ```bash
   node server.js
   ```

3. Open in browser:
   ```
   http://localhost:8080
   ```

4. **Do NOT** double-click `index.html` or use `python -m http.server` — payments will not work.

---

## Step 3 — MyFatoorah Credentials

Open `server.js` and edit the config at the top:

### Test Mode (no real money)
```javascript
const MYFATOORAH = {
  apiKey: "SK_KWT_vVZlnnAqu8jRByOWaRPNId4ShzEDNt256dvnjebuyzo52dXjAfRx2ixW5umjWSUx",
  baseUrl: "https://apitest.myfatoorah.com",
};
```

This is MyFatoorah's public test key. Works immediately for testing.

### Live Mode (real payments)
1. Register at https://portal.myfatoorah.com/
2. Go to **Integration Settings → API Key**
3. Create a key with **Create Payments** permission
4. Update `server.js`:
   ```javascript
   const MYFATOORAH = {
     apiKey: "YOUR_LIVE_API_KEY",
     baseUrl: "https://api.myfatoorah.com",
   };
   ```
5. Update `BASE_URL` to your real website URL:
   ```javascript
   const BASE_URL = "https://yourdomain.com";
   ```

### Get Your Own Demo Account (optional)
1. Register: https://registertest.myfatoorah.com/en/
2. Choose **Kuwait**, skip bank details
3. Email **tech@myfatoorah.com** to activate API access
4. Get API key from https://demo.myfatoorah.com/

---

## Step 4 — Test a Payment

1. Open `http://localhost:8080`
2. Click **Add to Cart** on **Revived Classic** (10 KWD)
3. Go to **Cart** → **Proceed to Checkout**
4. Enter name and email
5. Click **Pay Securely**
6. You will be redirected to MyFatoorah payment page
7. Choose **Visa/Mastercard**
8. Enter test card details (see below)
9. Complete payment
10. You return to the site → **Payment Confirmed** message appears

---

## Test Cards (MyFatoorah Sandbox)

Use these on the MyFatoorah payment page. **No real money is charged.**

### Visa (recommended)
| Field | Value |
|-------|-------|
| Card number | `4508750015741019` |
| Expiry | Any future date (e.g. `12/28`) |
| CVC | Any 3 digits (e.g. `123`) |
| Name | `test test` |

### Mastercard
| Field | Value |
|-------|-------|
| Card number | `5453010000095539` |
| Expiry | `12/25` |
| CVC | `300` |
| Name | `test test` |

### Another Visa
| Field | Value |
|-------|-------|
| Card number | `2223000000000007` |
| Expiry | `01/39` |
| CVC | `100` |
| Name | `test test` |

Official list: https://docs.myfatoorah.com/docs/test-cards

---

## How the Site Works

### Regular Products (e.g. Revived Classic)
1. Customer adds item to cart
2. Checkout → Pay Securely
3. Redirected to MyFatoorah
4. Pays with Visa/Mastercard
5. Returns to site with confirmation

### Custom Request (price varies)
1. Customer clicks **Request Item**
2. Fills out the **Contact** form
3. Admin reviews request and sets price
4. Admin creates payment link in MyFatoorah portal (or via API)
5. Admin sends link to customer
6. Customer pays via the link

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| CORS error in browser | Do not call MyFatoorah from HTML. Use `node server.js` |
| `python -m http.server` used | Stop it. Run `node server.js` instead |
| Payment 500 error | Check API key in `server.js` is correct |
| Opened file directly (`file://`) | Use `http://localhost:8080` via server |
| Custom Request won't checkout | Expected — use Contact form; admin sends payment link |
| Payment confirmed not showing | Complete payment on MyFatoorah page; wait for redirect back |

---

## Support Links

- MyFatoorah Docs: https://docs.myfatoorah.com/
- Test Token: https://docs.myfatoorah.com/docs/test-token
- Test Cards: https://docs.myfatoorah.com/docs/test-cards
- Demo Portal: https://demo.myfatoorah.com/
- MyFatoorah Support: tech@myfatoorah.com
