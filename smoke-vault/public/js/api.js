// API Client for SmokeVault
const API_BASE = '/api';

class ApiClient {
  constructor() {
    this.token = localStorage.getItem('smokevault_token') || null;
  }

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('smokevault_token', token);
    } else {
      localStorage.removeItem('smokevault_token');
    }
  }

  async request(endpoint, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed with status ${res.status}`);
      }
      return data;
    } catch (err) {
      console.error(`API Error on [${options.method || 'GET'} ${endpoint}]:`, err);
      throw err;
    }
  }

  // Auth
  async login(email, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    this.setToken(data.token);
    return data;
  }

  async register(name, email, password, ageVerified = true) {
    const data = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, ageVerified })
    });
    this.setToken(data.token);
    return data;
  }

  async getMe() {
    if (!this.token) return null;
    try {
      const data = await this.request('/auth/me');
      return data.user;
    } catch (err) {
      this.setToken(null);
      return null;
    }
  }

  async logout() {
    await this.request('/auth/logout', { method: 'POST' }).catch(() => {});
    this.setToken(null);
  }

  // Brands
  async getBrands() {
    return await this.request('/brands');
  }

  async getBrand(id) {
    return await this.request(`/brands/${id}`);
  }

  async createBrand(brandData) {
    return await this.request('/brands', {
      method: 'POST',
      body: JSON.stringify(brandData)
    });
  }

  async updateBrand(id, updates) {
    return await this.request(`/brands/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  async deleteBrand(id) {
    return await this.request(`/brands/${id}`, {
      method: 'DELETE'
    });
  }

  // Products
  async getProducts(params = {}) {
    const searchParams = new URLSearchParams();
    if (params.brandId) searchParams.append('brandId', params.brandId);
    if (params.type) searchParams.append('type', params.type);
    if (params.search) searchParams.append('search', params.search);
    if (params.sortBy) searchParams.append('sortBy', params.sortBy);

    const qs = searchParams.toString();
    return await this.request(`/products${qs ? `?${qs}` : ''}`);
  }

  async getProduct(id) {
    return await this.request(`/products/${id}`);
  }

  async createProduct(prodData) {
    return await this.request('/products', {
      method: 'POST',
      body: JSON.stringify(prodData)
    });
  }

  async updateProduct(id, updates) {
    return await this.request(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  async deleteProduct(id) {
    return await this.request(`/products/${id}`, {
      method: 'DELETE'
    });
  }

  // Orders
  async getOrders() {
    return await this.request('/orders');
  }

  async placeOrder(orderData) {
    return await this.request('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData)
    });
  }

  async updateOrderStatus(orderId, status) {
    return await this.request(`/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  }

  async resetDatabase() {
    return await this.request('/admin/reset', {
      method: 'POST'
    });
  }
}

export const api = new ApiClient();
