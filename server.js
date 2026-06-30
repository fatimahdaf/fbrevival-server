const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 8080;
const MYFATOORAH = {
  apiKey: "SK_KWT_vVZlnnAqu8jRByOWaRPNId4ShzEDNt256dvnjebuyzo52dXjAfRx2ixW5umjWSUx",
  baseUrl: "https://apitest.myfatoorah.com",
};
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const ADMIN_KEY = process.env.ADMIN_KEY || "fbrevival2025";
const DELIVERY_FEE = 1.96;
const ORDERS_FILE = path.join(__dirname, "orders.json");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
};

function loadOrders() {
  if (!fs.existsSync(ORDERS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8"));
  } catch {
    return [];
  }
}

function saveOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
}

function getOrderTotal(items) {
  const subtotal = (items || []).reduce((sum, item) => sum + Number(item.price), 0);
  return subtotal > 0 ? subtotal + DELIVERY_FEE : 0;
}

function buildInvoiceItems(items) {
  const invoiceItems = (items || []).map((item) => ({
    ItemName: item.name,
    Quantity: 1,
    UnitPrice: Number(item.price),
  }));

  if (invoiceItems.length > 0) {
    invoiceItems.push({
      ItemName: "Delivery Fee",
      Quantity: 1,
      UnitPrice: DELIVERY_FEE,
    });
  }

  return invoiceItems;
}

function createOrderId() {
  return crypto.randomBytes(8).toString("hex");
}

async function myFatoorahRequest(endpoint, body) {
  const response = await fetch(MYFATOORAH.baseUrl + endpoint, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + MYFATOORAH.apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const result = await response.json();
  if (!response.ok || !result.IsSuccess) {
    const errors = result.ValidationErrors?.map((e) => e.Error).join(", ");
    throw new Error(result.Message || errors || "MyFatoorah request failed");
  }
  return result.Data;
}

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function serveAdminOrders(res, key) {
  if (key !== ADMIN_KEY) {
    res.writeHead(401, { "Content-Type": "text/html; charset=utf-8" });
    return res.end("<h1>Unauthorized</h1><p>Invalid admin key.</p>");
  }

  const orders = loadOrders().slice().reverse();
  const rows = orders.length
    ? orders
        .map(
          (order) => `<tr>
            <td>${order.createdAt}</td>
            <td>${order.status}</td>
            <td>${order.name}</td>
            <td>${order.phone}</td>
            <td>${order.email}</td>
            <td>${order.address.replace(/\n/g, "<br>")}</td>
            <td>${order.total} KWD</td>
          </tr>`
        )
        .join("")
    : '<tr><td colspan="7">No orders yet.</td></tr>';

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>F & B Revival — Orders</title>
  <style>
    body { font-family: sans-serif; padding: 24px; background: #f7f3f0; color: #333; }
    h1 { margin-top: 0; }
    table { width: 100%; border-collapse: collapse; background: #fff; }
    th, td { border: 1px solid #ddd; padding: 10px; text-align: left; vertical-align: top; }
    th { background: #4b0e1f; color: #fff; }
  </style>
</head>
<body>
  <h1>F & B Revival — Orders</h1>
  <p>Customer delivery details for paid and pending orders.</p>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Status</th>
        <th>Name</th>
        <th>Phone</th>
        <th>Email</th>
        <th>Address</th>
        <th>Total</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, BASE_URL);

  if (req.method === "POST" && url.pathname === "/pay") {
    try {
      const { name, email, phone, address, items, total } = await readBody(req);

      if (!name || !email || !phone || !address) {
        return sendJson(res, 400, { message: "Name, email, phone, and address are required." });
      }

      if (!items || items.length === 0) {
        return sendJson(res, 400, { message: "Your cart is empty." });
      }

      const expectedTotal = getOrderTotal(items);
      if (Math.abs(Number(total) - expectedTotal) > 0.01) {
        return sendJson(res, 400, { message: "Invalid order total." });
      }

      const orderId = createOrderId();
      const orders = loadOrders();
      orders.push({
        id: orderId,
        createdAt: new Date().toISOString(),
        status: "pending",
        name,
        email,
        phone,
        address,
        items,
        deliveryFee: DELIVERY_FEE,
        total: expectedTotal,
      });
      saveOrders(orders);

      const data = await myFatoorahRequest("/v2/SendPayment", {
        CustomerName: name,
        CustomerEmail: email,
        CustomerMobile: phone,
        CustomerReference: orderId,
        CustomerAddress: {
          Address: address,
        },
        InvoiceValue: expectedTotal,
        InvoiceItems: buildInvoiceItems(items),
        DisplayCurrencyIso: "KWD",
        NotificationOption: "LNK",
        CallBackUrl: BASE_URL + "/?orderId=" + orderId,
        ErrorUrl: BASE_URL + "/?payment=failed&orderId=" + orderId,
        Language: "en",
      });

      return sendJson(res, 200, { paymentUrl: data.InvoiceURL, orderId });
    } catch (error) {
      return sendJson(res, 500, { message: error.message });
    }
  }

  if (req.method === "GET" && url.pathname === "/payment/verify") {
    try {
      const paymentId = url.searchParams.get("paymentId");
      const orderId = url.searchParams.get("orderId");
      const data = await myFatoorahRequest("/v2/GetPaymentStatus", {
        Key: paymentId,
        KeyType: "PaymentId",
      });
      const invoiceStatus = (data.InvoiceStatus || "").toLowerCase();
      const txStatus = (data.InvoiceTransactions?.[0]?.TransactionStatus || "").toLowerCase();
      const paid = invoiceStatus === "paid" || txStatus === "success" || txStatus === "succss";

      if (paid && orderId) {
        const orders = loadOrders();
        const order = orders.find((entry) => entry.id === orderId);
        if (order) {
          order.status = "paid";
          order.paymentId = paymentId;
          order.paidAt = new Date().toISOString();
          saveOrders(orders);
        }
      }

      return sendJson(res, 200, { paid });
    } catch (error) {
      return sendJson(res, 500, { message: error.message });
    }
  }

  if (req.method === "GET" && url.pathname === "/admin/orders") {
    return serveAdminOrders(res, url.searchParams.get("key"));
  }

  if (url.pathname === "/favicon.ico") {
    res.writeHead(204);
    return res.end();
  }

  const filePath = url.pathname === "/" ? "/index.html" : url.pathname;
  const fullPath = path.join(__dirname, filePath);

  if (!fullPath.startsWith(__dirname) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404);
    return res.end("Not found");
  }

  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
  fs.createReadStream(fullPath).pipe(res);
});

server.listen(PORT, () => {
  console.log("Open " + BASE_URL);
  console.log("Admin orders: " + BASE_URL + "/admin/orders?key=" + ADMIN_KEY);
});
