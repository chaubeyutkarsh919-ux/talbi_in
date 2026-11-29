// Application State Management for SmokeVault
export class AppStore {
  constructor() {
    this.user = null;
    this.brands = [];
    this.products = [];
    this.orders = [];
    this.selectedBrandId = 'all';
    this.selectedType = 'all';
    this.searchQuery = '';
    this.sortBy = 'bestseller';
    this.cart = this.loadCart();
    this.isAgeVerified = localStorage.getItem('smokevault_age_verified') === 'true';
    this.listeners = new Set();
  }

  loadCart() {
    try {
      const saved = localStorage.getItem('smokevault_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  saveCart() {
    localStorage.setItem('smokevault_cart', JSON.stringify(this.cart));
    this.notify();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    this.listeners.forEach(fn => fn(this));
  }

  setUser(user) {
    this.user = user;
    this.notify();
  }

  setAgeVerified(verified) {
    this.isAgeVerified = !!verified;
    localStorage.setItem('smokevault_age_verified', this.isAgeVerified ? 'true' : 'false');
    this.notify();
  }

  setBrands(brands) {
    this.brands = brands;
    this.notify();
  }

  setProducts(products) {
    this.products = products;
    this.notify();
  }

  setOrders(orders) {
    this.orders = orders;
    this.notify();
  }

  setSelectedBrand(brandId) {
    this.selectedBrandId = brandId;
    this.notify();
  }

  setSelectedType(type) {
    this.selectedType = type;
    this.notify();
  }

  setSearchQuery(q) {
    this.searchQuery = q;
    this.notify();
  }

  setSortBy(sort) {
    this.sortBy = sort;
    this.notify();
  }

  // Cart operations
  addToCart(product, packType = 'pack', quantity = 1) {
    const unitPrice = packType === 'carton' ? product.cartonPrice : product.price;
    const existingIndex = this.cart.findIndex(
      item => item.productId === product.id && item.packType === packType
    );

    if (existingIndex > -1) {
      this.cart[existingIndex].quantity += quantity;
    } else {
      this.cart.push({
        productId: product.id,
        name: product.name,
        brandName: product.brandName,
        type: product.type,
        format: product.format,
        packType, // 'pack' or 'carton'
        unitPrice,
        quantity,
        packTheme: product.packTheme
      });
    }

    this.saveCart();
  }

  updateCartQuantity(index, quantity) {
    if (quantity <= 0) {
      this.cart.splice(index, 1);
    } else {
      this.cart[index].quantity = quantity;
    }
    this.saveCart();
  }

  removeFromCart(index) {
    this.cart.splice(index, 1);
    this.saveCart();
  }

  clearCart() {
    this.cart = [];
    this.saveCart();
  }

  getCartCount() {
    return this.cart.reduce((sum, item) => sum + item.quantity, 0);
  }

  getCartTotals() {
    const subtotal = this.cart.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
    const tax = Number((subtotal * 0.08).toFixed(2));
    const shipping = subtotal === 0 ? 0 : (subtotal >= 100 ? 0 : 9.99);
    const total = Number((subtotal + tax + shipping).toFixed(2));

    return {
      subtotal: Number(subtotal.toFixed(2)),
      tax,
      shipping,
      total
    };
  }
}

export const store = new AppStore();
