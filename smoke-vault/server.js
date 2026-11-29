import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import os from 'os';

import * as db from './src/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'smokevault_super_secure_jwt_secret_key_2026';

function getLocalNetworkIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

app.use(cors());
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Middleware: Extract Auth Token
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db.findUserById(decoded.id);
    if (user) {
      const { password, ...safeUser } = user;
      req.user = safeUser;
    } else {
      req.user = null;
    }
  } catch (err) {
    req.user = null;
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied: Admin privileges required.' });
  }
  next();
}

app.use(authMiddleware);

// --- Server-Sent Events (SSE) for Real-Time Live Sync ---
let sseClients = [];

app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders?.();

  const clientId = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const newClient = { id: clientId, res };
  sseClients.push(newClient);

  res.write(`data: ${JSON.stringify({ type: 'connected', clientId })}\n\n`);

  req.on('close', () => {
    sseClients = sseClients.filter(c => c.id !== clientId);
  });
});

function broadcastCatalogUpdate(eventType, payload = {}) {
  const data = JSON.stringify({ type: eventType, timestamp: new Date().toISOString(), ...payload });
  const message = `data: ${data}\n\n`;
  sseClients.forEach(client => {
    try {
      client.res.write(message);
    } catch (err) {
      // client connection likely terminated
    }
  });
}

// --- Auth Routes ---
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = db.findUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const isMatch = bcrypt.compareSync(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const { password: _, ...safeUser } = user;
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

  res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 3600 * 1000 });
  res.json({ user: safeUser, token });
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, password, ageVerified } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }
  if (!ageVerified) {
    return res.status(400).json({ error: 'You must verify that you are at least 21 years of age.' });
  }

  const existing = db.findUserByEmail(email);
  if (existing) {
    return res.status(400).json({ error: 'An account with this email already exists' });
  }

  const newUser = db.createUser({ name, email, password, role: 'customer' });
  const token = jwt.sign({ id: newUser.id, email: newUser.email, role: newUser.role }, JWT_SECRET, { expiresIn: '7d' });

  res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 3600 * 1000 });
  res.status(201).json({ user: newUser, token });
});

app.get('/api/auth/me', (req, res) => {
  if (!req.user) {
    return res.status(401).json({ user: null });
  }
  res.json({ user: req.user });
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Signed out successfully' });
});

// --- Brands Routes ---
app.get('/api/brands', (req, res) => {
  const brands = db.getBrands();
  res.json(brands);
});

app.get('/api/brands/:id', (req, res) => {
  const brand = db.getBrandById(req.params.id);
  if (!brand) return res.status(404).json({ error: 'Brand not found' });
  res.json(brand);
});

app.post('/api/brands', requireAdmin, (req, res) => {
  const { name, origin, founded, tagline, description, color, accentColor, badge } = req.body;
  if (!name) return res.status(400).json({ error: 'Brand name is required' });

  const brand = db.createBrand({ name, origin, founded, tagline, description, color, accentColor, badge });
  broadcastCatalogUpdate('brand_created', { brand });
  res.status(201).json(brand);
});

app.put('/api/brands/:id', requireAdmin, (req, res) => {
  const updated = db.updateBrand(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Brand not found' });
  broadcastCatalogUpdate('brand_updated', { brand: updated });
  res.json(updated);
});

app.delete('/api/brands/:id', requireAdmin, (req, res) => {
  const success = db.deleteBrand(req.params.id);
  if (!success) return res.status(404).json({ error: 'Brand not found' });
  broadcastCatalogUpdate('brand_deleted', { brandId: req.params.id });
  res.json({ message: 'Brand and associated products removed' });
});

// --- Products (Cigarette Types) Routes ---
app.get('/api/products', (req, res) => {
  const { brandId, type, search, sortBy } = req.query;
  const products = db.getProducts({ brandId, type, search, sortBy });
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const product = db.getProductById(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

app.post('/api/products', requireAdmin, (req, res) => {
  const { name, brandId, type, price } = req.body;
  if (!name || !brandId || !price) {
    return res.status(400).json({ error: 'Name, brandId, and price are required' });
  }

  const newProd = db.createProduct(req.body);
  broadcastCatalogUpdate('product_created', { product: newProd });
  res.status(201).json(newProd);
});

app.put('/api/products/:id', requireAdmin, (req, res) => {
  const updated = db.updateProduct(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Product not found' });
  broadcastCatalogUpdate('product_updated', { product: updated });
  res.json(updated);
});

app.delete('/api/products/:id', requireAdmin, (req, res) => {
  const success = db.deleteProduct(req.params.id);
  if (!success) return res.status(404).json({ error: 'Product not found' });
  broadcastCatalogUpdate('product_deleted', { productId: req.params.id });
  res.json({ message: 'Product removed' });
});

// --- Orders Routes ---
app.get('/api/orders', requireAuth, (req, res) => {
  if (req.user.role === 'admin') {
    const allOrders = db.getOrders();
    return res.json(allOrders);
  }
  const userOrders = db.getOrders(req.user.id);
  res.json(userOrders);
});

app.post('/api/orders', requireAuth, (req, res) => {
  const { items, shippingAddress, paymentMethod, ageVerified } = req.body;
  if (!items || !items.length) {
    return res.status(400).json({ error: 'Cart cannot be empty' });
  }
  if (!shippingAddress || !shippingAddress.street || !shippingAddress.city) {
    return res.status(400).json({ error: 'Valid shipping address is required' });
  }
  if (!ageVerified) {
    return res.status(400).json({ error: 'Tobacco purchase requires age verification.' });
  }

  const order = db.createOrder({
    userId: req.user.id,
    userEmail: req.user.email,
    customerName: req.user.name,
    items,
    shippingAddress,
    paymentMethod
  });

  broadcastCatalogUpdate('order_placed', { orderId: order.id });
  res.status(201).json(order);
});

app.patch('/api/orders/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });

  const updated = db.updateOrderStatus(req.params.id, status);
  if (!updated) return res.status(404).json({ error: 'Order not found' });
  broadcastCatalogUpdate('order_status_updated', { orderId: req.params.id, status });
  res.json(updated);
});

// Reset demo database
app.post('/api/admin/reset', requireAdmin, (req, res) => {
  const reset = db.resetDatabase();
  broadcastCatalogUpdate('database_reset');
  res.json({ message: 'Database reset to default seed data successfully', stats: { brands: reset.brands.length, products: reset.products.length } });
});

// Network Information endpoint for Mobile access & QR codes
app.get('/api/network-info', (req, res) => {
  const ip = getLocalNetworkIp();
  res.json({
    ip,
    port: PORT,
    localUrl: `http://localhost:${PORT}`,
    networkUrl: `http://${ip}:${PORT}`,
    introUrl: `http://${ip}:${PORT}/intro`
  });
});

// Route for 3D Intro Experience
app.get('/intro', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'intro.html'));
});

// Fallback to index.html for SPA client-side routing
app.use((req, res, next) => {
  // If request is for an API route that wasn't matched, return 404
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'Endpoint not found' });
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server listening on all network interfaces with dual-stack (IPv4 + IPv6 localhost)
app.listen(PORT, () => {
  const ip = getLocalNetworkIp();
  console.log(`\n==========================================================`);
  console.log(`🔥 SmokeVault Server is Live & Dual-Stack Network Accessible:`);
  console.log(`   > On your Mac (Localhost): http://localhost:${PORT}`);
  console.log(`   > On your Mac (IPv4 Loop): http://127.0.0.1:${PORT}`);
  console.log(`   > On your Mobile Phone:    http://${ip}:${PORT}`);
  console.log(`   > 3D Corridor on Mobile:   http://${ip}:${PORT}/intro`);
  console.log(`==========================================================\n`);
});
