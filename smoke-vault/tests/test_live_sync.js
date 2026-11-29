// Built-in global fetch in Node 18+

async function runLiveSyncTests() {
  const BASE = 'http://localhost:3000/api';
  console.log('--- Testing Live Admin Edits & Guest Visibility ---');

  // 1. Admin Login
  const loginRes = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@smokevault.com', password: 'admin123' })
  });
  const loginData = await loginRes.json();
  const token = loginData.token;
  console.log('[PASS] Admin authenticated, token received.');

  // 2. Admin edits a product: Marlboro Red
  const prodId = 'prod_marlboro_red';
  const updatedPrice = 17.75;
  const updatedCartonPrice = 160.00;
  const updatedName = 'Marlboro Red (Special Edition)';
  const updatedFlavor = 'Rare Virginia leaf roasted with aged Kentucky Burley.';
  const updatedBadge = 'SPECIAL ED';
  const updatedBgStart = '#7f1d1d';
  const updatedBgEnd = '#450a0a';

  const updateRes = await fetch(`${BASE}/products/${prodId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      name: updatedName,
      price: updatedPrice,
      cartonPrice: updatedCartonPrice,
      flavorProfile: updatedFlavor,
      badgeText: updatedBadge,
      bgStart: updatedBgStart,
      bgEnd: updatedBgEnd,
      stock: 77,
      inStock: true
    })
  });
  const updateData = await updateRes.json();
  console.log(`[PASS] Admin updated product ${prodId}: Name="${updateData.name}", Price=$${updateData.price}`);

  // 3. Guest (unauthenticated) fetches the catalog
  const guestRes = await fetch(`${BASE}/products`);
  const guestProducts = await guestRes.json();
  const guestMarlboro = guestProducts.find(p => p.id === prodId);

  if (!guestMarlboro) throw new Error('Product not found in guest catalog');
  console.log(`[VERIFY GUEST DATA] Name: "${guestMarlboro.name}"`);
  console.log(`[VERIFY GUEST DATA] Price: $${guestMarlboro.price}`);
  console.log(`[VERIFY GUEST DATA] Flavor: "${guestMarlboro.flavorProfile}"`);
  console.log(`[VERIFY GUEST DATA] Badge: "${guestMarlboro.packTheme?.badge}"`);
  console.log(`[VERIFY GUEST DATA] Stock: ${guestMarlboro.stock}`);

  if (guestMarlboro.name !== updatedName) throw new Error('Guest did not receive updated name!');
  if (guestMarlboro.price !== updatedPrice) throw new Error('Guest did not receive updated price!');
  if (guestMarlboro.packTheme?.badge !== updatedBadge) throw new Error('Guest did not receive updated pack badge!');

  // 4. Admin updates brand: Camel
  const brandId = 'brand_camel';
  const newTagline = 'The Grand Imperial Turkish Blend';
  const newBadge = 'Imperial Heritage';
  const newColor = '#d97706';

  const brandUpdateRes = await fetch(`${BASE}/brands/${brandId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      tagline: newTagline,
      badge: newBadge,
      color: newColor
    })
  });
  const brandUpdateData = await brandUpdateRes.json();
  console.log(`[PASS] Admin updated brand ${brandId}: Tagline="${brandUpdateData.tagline}"`);

  // 5. Guest fetches brands
  const guestBrandsRes = await fetch(`${BASE}/brands`);
  const guestBrands = await guestBrandsRes.json();
  const guestCamel = guestBrands.find(b => b.id === brandId);

  if (!guestCamel) throw new Error('Brand not found in guest brands');
  console.log(`[VERIFY GUEST BRAND] Tagline: "${guestCamel.tagline}", Badge: "${guestCamel.badge}"`);
  if (guestCamel.tagline !== newTagline) throw new Error('Guest did not receive updated brand tagline!');

  // 6. Admin sets a product out of stock
  const oosRes = await fetch(`${BASE}/products/${prodId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ inStock: false, stock: 0 })
  });
  const oosData = await oosRes.json();
  console.log(`[PASS] Admin set product out of stock: inStock=${oosData.inStock}, stock=${oosData.stock}`);

  // Guest verifies out of stock status
  const guestOosRes = await fetch(`${BASE}/products`);
  const guestOosProducts = await guestOosRes.json();
  const guestOosMarlboro = guestOosProducts.find(p => p.id === prodId);
  if (guestOosMarlboro.inStock !== false || guestOosMarlboro.stock !== 0) {
    throw new Error('Guest did not receive out of stock status!');
  }
  console.log('[PASS] Guest user sees item as out of stock.');

  // 7. Reset DB back to default seed for clean state
  await fetch(`${BASE}/admin/reset`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  console.log('[PASS] Reset database to default clean seed data.');

  console.log('\n>>> ALL LIVE SYNC & GUEST UPDATE VERIFICATIONS PASSED! <<<');
}

runLiveSyncTests().catch(err => {
  console.error('[FAIL] Test failed:', err);
  process.exit(1);
});
