import http from 'http';
import * as db from '../src/db.js';

async function runTests() {
  console.log('--- Starting SmokeVault Database & Logic Tests ---');

  // 1. Initial Seed Data Check
  const brands = db.getBrands();
  console.log(`[PASS] Brands loaded: ${brands.length} (Expected >= 8)`);
  if (brands.length < 8) throw new Error('Not enough brands in seed');

  const products = db.getProducts();
  console.log(`[PASS] Products loaded: ${products.length} (Expected >= 22)`);
  if (products.length < 22) throw new Error('Not enough products in seed');

  // 2. Sorting by Brand
  const sortedBrandAsc = db.getProducts({ sortBy: 'brand-asc' });
  console.log(`[PASS] First product by brand-asc: "${sortedBrandAsc[0].brandName}"`);
  if (sortedBrandAsc[0].brandName > sortedBrandAsc[sortedBrandAsc.length - 1].brandName) {
    throw new Error('Sorting by brand-asc failed');
  }

  // 3. Sorting by Price Low
  const sortedPriceLow = db.getProducts({ sortBy: 'price-low' });
  console.log(`[PASS] Lowest price product: $${sortedPriceLow[0].price}, Highest: $${sortedPriceLow[sortedPriceLow.length - 1].price}`);
  if (sortedPriceLow[0].price > sortedPriceLow[sortedPriceLow.length - 1].price) {
    throw new Error('Sorting by price-low failed');
  }

  // 4. Filter by Brand: Marlboro
  const marlboroProds = db.getProducts({ brandId: 'brand_marlboro' });
  console.log(`[PASS] Marlboro varieties count: ${marlboroProds.length}`);
  if (marlboroProds.length < 4) throw new Error('Expected at least 4 Marlboro products');
  if (marlboroProds.some(p => p.brandId !== 'brand_marlboro')) {
    throw new Error('Brand filter returned non-Marlboro products');
  }

  // 5. Filter by Type: Menthol
  const mentholProds = db.getProducts({ type: 'Menthol' });
  console.log(`[PASS] Menthol varieties count: ${mentholProds.length}`);
  if (!mentholProds.length) throw new Error('No menthol products returned');

  // 6. Admin Create Brand
  const testBrand = db.createBrand({
    name: 'Chesterfield',
    origin: 'USA',
    founded: 1896,
    tagline: 'Classic American taste',
    description: 'Vintage leaf selection.',
    color: '#b91c1c',
    accentColor: '#7f1d1d',
    badge: 'Classic'
  });
  console.log(`[PASS] Created test brand: ${testBrand.name} (${testBrand.id})`);

  // 7. Admin Create Cigarette Variety
  const testProd = db.createProduct({
    brandId: testBrand.id,
    name: 'Chesterfield Original Red',
    type: 'Full Flavor',
    format: 'King Size (84mm)',
    filterType: 'Standard Acetate',
    tar: '10 mg',
    nicotine: '0.8 mg',
    price: 11.50,
    cartonPrice: 105.00,
    stock: 150,
    flavorProfile: 'Toasted rich leaf'
  });
  console.log(`[PASS] Created test cigarette variety: ${testProd.name} (${testProd.id})`);

  // 8. Place Customer Order
  const order = db.createOrder({
    userId: 'usr_customer',
    userEmail: 'customer@smokevault.com',
    customerName: 'James Sterling',
    items: [
      {
        productId: testProd.id,
        name: testProd.name,
        brandName: testBrand.name,
        type: testProd.type,
        packType: 'pack',
        quantity: 2,
        price: 11.50
      }
    ],
    shippingAddress: {
      street: '123 Market St',
      city: 'Portland',
      state: 'OR',
      postalCode: '97201',
      country: 'USA',
      phone: '+1 503 555 0199'
    },
    paymentMethod: 'Cash on Delivery (Age Verified)'
  });
  console.log(`[PASS] Order placed: ${order.id}, total: $${order.total}, tracking: ${order.trackingNumber}`);
  if (order.total <= 0) throw new Error('Order total invalid');

  // 9. Admin Update Order Status
  const updatedOrder = db.updateOrderStatus(order.id, 'Shipped');
  console.log(`[PASS] Order status updated to: ${updatedOrder.status}`);
  if (updatedOrder.status !== 'Shipped') throw new Error('Order status update failed');

  // 10. Clean up / Reset DB to pristine state
  db.resetDatabase();
  console.log('[PASS] Database reset to factory seed data.');

  console.log('\n>>> ALL 10 TESTS PASSED SUCCESSFULLY! <<<');
}

runTests().catch(err => {
  console.error('[FAIL] Test failed:', err);
  process.exit(1);
});
