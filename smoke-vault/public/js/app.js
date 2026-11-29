import { api } from './api.js';
import { store } from './store.js';

// Global helper to refresh icons
function renderIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// Toast Notification Helper
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast-item ${type === 'error' ? 'toast-error' : 'toast-success'}`;
  
  const icon = type === 'error' ? 'alert-triangle' : 'check-circle';
  toast.innerHTML = `
    <i data-lucide="${icon}" class="w-5 h-5 ${type === 'error' ? 'text-red-400' : 'text-emerald-400'} flex-shrink-0"></i>
    <span class="flex-grow">${message}</span>
  `;

  container.appendChild(toast);
  renderIcons();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// App Controller
class SmokeVaultApp {
  constructor() {
    this.initElements();
    this.bindEvents();
    this.initApp();
  }

  initElements() {
    // Navigation & Auth
    this.authNavContainer = document.getElementById('auth-nav-container');
    this.userDashboardBanner = document.getElementById('user-dashboard-banner');
    this.userGreeting = document.getElementById('user-greeting');
    this.userRoleBadge = document.getElementById('user-role-badge');
    this.userLoyaltyText = document.getElementById('user-loyalty-text');
    this.btnQuickAdmin = document.getElementById('btn-quick-admin');
    this.btnQuickCustomer = document.getElementById('btn-quick-customer');
    this.btnMyOrders = document.getElementById('btn-my-orders');
    this.btnOpenAdminModal = document.getElementById('btn-open-admin-modal');
    this.navAdminLink = document.getElementById('nav-admin-link');
    this.brandAdminActions = document.getElementById('brand-admin-actions');
    this.productAdminActions = document.getElementById('product-admin-actions');

    // Modals
    this.ageModal = document.getElementById('age-modal');
    this.btnAgeVerify = document.getElementById('btn-age-verify');
    this.btnAgeDecline = document.getElementById('btn-age-decline');

    this.authModal = document.getElementById('auth-modal');
    this.authModalClose = document.getElementById('auth-modal-close');
    this.tabBtnSignin = document.getElementById('tab-btn-signin');
    this.tabBtnRegister = document.getElementById('tab-btn-register');
    this.signinForm = document.getElementById('signin-form');
    this.registerForm = document.getElementById('register-form');
    this.signinEmail = document.getElementById('signin-email');
    this.signinPassword = document.getElementById('signin-password');
    this.signinError = document.getElementById('signin-error');
    this.regName = document.getElementById('reg-name');
    this.regEmail = document.getElementById('reg-email');
    this.regPassword = document.getElementById('reg-password');
    this.regAgeCheck = document.getElementById('reg-age-check');
    this.registerError = document.getElementById('register-error');
    this.authQuickAdminFill = document.getElementById('auth-quick-admin-fill');
    this.authQuickCustomerFill = document.getElementById('auth-quick-customer-fill');

    // Brands & Catalog
    this.brandsContainer = document.getElementById('brands-container');
    this.brandSpotlightCard = document.getElementById('brand-spotlight-card');
    this.brandFilterSelect = document.getElementById('brand-filter-select');
    this.sortSelect = document.getElementById('sort-select');
    this.searchInput = document.getElementById('search-input');
    this.searchClearBtn = document.getElementById('search-clear-btn');
    this.typeFilterButtons = document.querySelectorAll('.type-filter-btn');
    this.productsGrid = document.getElementById('products-grid');
    this.productsEmptyState = document.getElementById('products-empty-state');
    this.resultsCountText = document.getElementById('results-count-text');
    this.btnResetFilters = document.getElementById('btn-reset-filters');
    this.btnEmptyReset = document.getElementById('btn-empty-reset');

    // Cart & Checkout
    this.cartDrawerToggle = document.getElementById('cart-drawer-toggle');
    this.cartDrawer = document.getElementById('cart-drawer');
    this.cartDrawerBackdrop = document.getElementById('cart-drawer-backdrop');
    this.cartCloseBtn = document.getElementById('cart-close-btn');
    this.cartBadgeCount = document.getElementById('cart-badge-count');
    this.cartNavTotal = document.getElementById('cart-nav-total');
    this.cartItemsContainer = document.getElementById('cart-items-container');
    this.cartItemsCountBadge = document.getElementById('cart-items-count-badge');
    this.cartSubtotalText = document.getElementById('cart-subtotal-text');
    this.cartTaxText = document.getElementById('cart-tax-text');
    this.cartShippingText = document.getElementById('cart-shipping-text');
    this.cartTotalText = document.getElementById('cart-total-text');
    this.btnProceedCheckout = document.getElementById('btn-proceed-checkout');

    this.checkoutModal = document.getElementById('checkout-modal');
    this.checkoutModalClose = document.getElementById('checkout-modal-close');
    this.checkoutForm = document.getElementById('checkout-form');
    this.chkName = document.getElementById('chk-name');
    this.chkPhone = document.getElementById('chk-phone');
    this.chkStreet = document.getElementById('chk-street');
    this.chkCity = document.getElementById('chk-city');
    this.chkState = document.getElementById('chk-state');
    this.chkZip = document.getElementById('chk-zip');
    this.chkTotalDisplay = document.getElementById('chk-total-display');

    this.orderSuccessModal = document.getElementById('order-success-modal');
    this.btnSuccessClose = document.getElementById('btn-success-close');
    this.successOrderId = document.getElementById('success-order-id');
    this.successTrackingNo = document.getElementById('success-tracking-no');

    this.ordersModal = document.getElementById('orders-modal');
    this.ordersModalClose = document.getElementById('orders-modal-close');
    this.ordersListContainer = document.getElementById('orders-list-container');

    // Admin Modal & Forms
    this.adminModal = document.getElementById('admin-modal');
    this.adminModalClose = document.getElementById('admin-modal-close');
    this.adminTabProducts = document.getElementById('admin-tab-products');
    this.adminTabBrands = document.getElementById('admin-tab-brands');
    this.adminTabOrders = document.getElementById('admin-tab-orders');
    this.adminTabCyber = document.getElementById('admin-tab-cyber');
    this.adminViewProducts = document.getElementById('admin-view-products');
    this.adminViewBrands = document.getElementById('admin-view-brands');
    this.adminViewOrders = document.getElementById('admin-view-orders');
    this.adminViewCyber = document.getElementById('admin-view-cyber');
    this.adminCyberPostureBadge = document.getElementById('admin-cyber-posture-badge');
    this.adminProductsTableBody = document.getElementById('admin-products-table-body');
    this.adminBrandsTableBody = document.getElementById('admin-brands-table-body');
    this.adminOrdersList = document.getElementById('admin-orders-list');
    this.adminProdCount = document.getElementById('admin-prod-count');
    this.adminBrandCount = document.getElementById('admin-brand-count');
    this.btnAdminModalAddProduct = document.getElementById('btn-admin-modal-add-product');
    this.btnAdminModalAddBrand = document.getElementById('btn-admin-modal-add-brand');
    this.btnAdminAddBrand = document.getElementById('btn-admin-add-brand');
    this.btnAdminAddProduct = document.getElementById('btn-admin-add-product');

    // Brand Form Modal
    this.brandFormModal = document.getElementById('brand-form-modal');
    this.brandFormModalClose = document.getElementById('brand-form-modal-close');
    this.brandForm = document.getElementById('brand-form');
    this.brandFormTitle = document.getElementById('brand-form-title');
    this.bfId = document.getElementById('bf-id');
    this.bfName = document.getElementById('bf-name');
    this.bfOrigin = document.getElementById('bf-origin');
    this.bfFounded = document.getElementById('bf-founded');
    this.bfTagline = document.getElementById('bf-tagline');
    this.bfDescription = document.getElementById('bf-description');
    this.bfColor = document.getElementById('bf-color');
    this.bfAccent = document.getElementById('bf-accent');
    this.bfBadge = document.getElementById('bf-badge');
    this.brandFormCancel = document.getElementById('brand-form-cancel');

    // Product Form Modal
    this.productFormModal = document.getElementById('product-form-modal');
    this.productFormModalClose = document.getElementById('product-form-modal-close');
    this.productForm = document.getElementById('product-form');
    this.productFormTitle = document.getElementById('product-form-title');
    this.pfId = document.getElementById('pf-id');
    this.pfBrand = document.getElementById('pf-brand');
    this.pfName = document.getElementById('pf-name');
    this.pfType = document.getElementById('pf-type');
    this.pfFormat = document.getElementById('pf-format');
    this.pfFilter = document.getElementById('pf-filter');
    this.pfTar = document.getElementById('pf-tar');
    this.pfNicotine = document.getElementById('pf-nicotine');
    this.pfCo = document.getElementById('pf-co');
    this.pfPrice = document.getElementById('pf-price');
    this.pfCartonPrice = document.getElementById('pf-carton-price');
    this.pfStock = document.getElementById('pf-stock');
    this.pfFlavor = document.getElementById('pf-flavor');
    this.pfBestseller = document.getElementById('pf-bestseller');
    this.pfBgStart = document.getElementById('pf-bg-start');
    this.pfBgEnd = document.getElementById('pf-bg-end');
    this.pfBorder = document.getElementById('pf-border');
    this.pfBadgeText = document.getElementById('pf-badge-text');
    this.pfTags = document.getElementById('pf-tags');
    this.pfRating = document.getElementById('pf-rating');
    this.pfInStock = document.getElementById('pf-in-stock');
    this.productFormCancel = document.getElementById('product-form-cancel');

    // Quick View Modal
    this.quickviewModal = document.getElementById('quickview-modal');
    this.quickviewModalClose = document.getElementById('quickview-modal-close');
    this.quickviewContent = document.getElementById('quickview-content');

    // Footer actions
    this.footerAdminLoginBtn = document.getElementById('footer-admin-login-btn');
    this.footerResetDbBtn = document.getElementById('footer-reset-db-btn');
  }

  bindEvents() {
    // Age verification
    this.btnAgeVerify?.addEventListener('click', () => {
      store.setAgeVerified(true);
      this.ageModal.classList.add('hidden');
      showToast('Age verified (21+). Welcome to SmokeVault.');
    });

    this.btnAgeDecline?.addEventListener('click', () => {
      window.location.href = 'https://www.google.com';
    });

    // Quick demo logins
    this.btnQuickAdmin?.addEventListener('click', () => this.handleQuickLogin('admin@smokevault.com', 'admin123'));
    this.btnQuickCustomer?.addEventListener('click', () => this.handleQuickLogin('customer@smokevault.com', 'demo123'));
    this.authQuickAdminFill?.addEventListener('click', () => {
      this.signinEmail.value = 'admin@smokevault.com';
      this.signinPassword.value = 'admin123';
      this.signinForm.requestSubmit();
    });
    this.authQuickCustomerFill?.addEventListener('click', () => {
      this.signinEmail.value = 'customer@smokevault.com';
      this.signinPassword.value = 'demo123';
      this.signinForm.requestSubmit();
    });

    // Auth Tabs & Modals
    this.authModalClose?.addEventListener('click', () => this.authModal.classList.add('hidden'));
    this.tabBtnSignin?.addEventListener('click', () => this.switchAuthTab('signin'));
    this.tabBtnRegister?.addEventListener('click', () => this.switchAuthTab('register'));
    this.signinForm?.addEventListener('submit', (e) => this.handleSignIn(e));
    this.registerForm?.addEventListener('submit', (e) => this.handleRegister(e));

    // Cart Drawer
    this.cartDrawerToggle?.addEventListener('click', () => this.toggleCartDrawer(true));
    this.cartCloseBtn?.addEventListener('click', () => this.toggleCartDrawer(false));
    this.cartDrawerBackdrop?.addEventListener('click', () => this.toggleCartDrawer(false));

    // Checkout
    this.btnProceedCheckout?.addEventListener('click', () => this.openCheckout());
    this.checkoutModalClose?.addEventListener('click', () => this.checkoutModal.classList.add('hidden'));
    this.checkoutForm?.addEventListener('submit', (e) => this.handleCheckout(e));
    this.btnSuccessClose?.addEventListener('click', () => this.orderSuccessModal.classList.add('hidden'));

    // Orders modal
    this.btnMyOrders?.addEventListener('click', () => this.openOrdersModal());
    this.ordersModalClose?.addEventListener('click', () => this.ordersModal.classList.add('hidden'));

    // Admin modal & tabs
    this.btnOpenAdminModal?.addEventListener('click', () => this.openAdminModal());
    this.navAdminLink?.addEventListener('click', () => this.openAdminModal());
    this.adminModalClose?.addEventListener('click', () => this.adminModal.classList.add('hidden'));
    this.adminTabProducts?.addEventListener('click', () => this.switchAdminTab('products'));
    this.adminTabBrands?.addEventListener('click', () => this.switchAdminTab('brands'));
    this.adminTabOrders?.addEventListener('click', () => this.switchAdminTab('orders'));
    this.adminTabCyber?.addEventListener('click', () => this.switchAdminTab('cyber'));

    // Cyber Defense Actions
    document.getElementById('btn-cyber-refresh')?.addEventListener('click', () => this.loadCyberTelemetry());
    document.getElementById('btn-cyber-toggle-mode')?.addEventListener('click', () => this.toggleCyberMode());
    document.getElementById('btn-cyber-reset')?.addEventListener('click', () => this.resetCyberPosture());
    document.querySelectorAll('.btn-sim-attack').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const attack = e.currentTarget.getAttribute('data-attack');
        this.simulateCyberAttack(attack);
      });
    });

    // Admin Add Brand & Product
    this.btnAdminAddBrand?.addEventListener('click', () => this.openBrandFormModal());
    this.btnAdminModalAddBrand?.addEventListener('click', () => this.openBrandFormModal());
    this.brandFormModalClose?.addEventListener('click', () => this.brandFormModal.classList.add('hidden'));
    this.brandFormCancel?.addEventListener('click', () => this.brandFormModal.classList.add('hidden'));
    this.brandForm?.addEventListener('submit', (e) => this.handleBrandFormSubmit(e));

    this.btnAdminAddProduct?.addEventListener('click', () => this.openProductFormModal());
    this.btnAdminModalAddProduct?.addEventListener('click', () => this.openProductFormModal());
    this.productFormModalClose?.addEventListener('click', () => this.productFormModal.classList.add('hidden'));
    this.productFormCancel?.addEventListener('click', () => this.productFormModal.classList.add('hidden'));
    this.productForm?.addEventListener('submit', (e) => this.handleProductFormSubmit(e));

    // Quickview modal
    this.quickviewModalClose?.addEventListener('click', () => this.quickviewModal.classList.add('hidden'));

    // Mobile Connect & QR code modal
    const btnMobileConnect = document.getElementById('btn-mobile-connect');
    const mobileConnectModal = document.getElementById('mobile-connect-modal');
    const mobileModalClose = document.getElementById('mobile-modal-close');
    const btnCopyMobileUrl = document.getElementById('btn-copy-mobile-url');

    btnMobileConnect?.addEventListener('click', async () => {
      try {
        const res = await fetch('/api/network-info');
        const data = await res.json();
        const qrImg = document.getElementById('mobile-qr-img');
        const netUrlEl = document.getElementById('mobile-network-url');
        if (netUrlEl) netUrlEl.textContent = data.networkUrl;
        if (qrImg) qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(data.networkUrl)}`;
      } catch (e) {}
      mobileConnectModal?.classList.remove('hidden');
    });

    mobileModalClose?.addEventListener('click', () => {
      mobileConnectModal?.classList.add('hidden');
    });

    btnCopyMobileUrl?.addEventListener('click', () => {
      const url = document.getElementById('mobile-network-url')?.textContent;
      if (url) {
        navigator.clipboard?.writeText(url);
        showToast('Copied mobile URL to clipboard!');
      }
    });

    // Filters & Sorting
    this.brandFilterSelect?.addEventListener('change', (e) => {
      store.setSelectedBrand(e.target.value);
      this.fetchAndRenderProducts();
    });

    this.sortSelect?.addEventListener('change', (e) => {
      store.setSortBy(e.target.value);
      this.fetchAndRenderProducts();
    });

    this.searchInput?.addEventListener('input', (e) => {
      const q = e.target.value.trim();
      store.setSearchQuery(q);
      if (q) {
        this.searchClearBtn.classList.remove('hidden');
      } else {
        this.searchClearBtn.classList.add('hidden');
      }
      this.fetchAndRenderProducts();
    });

    this.searchClearBtn?.addEventListener('click', () => {
      this.searchInput.value = '';
      this.searchClearBtn.classList.add('hidden');
      store.setSearchQuery('');
      this.fetchAndRenderProducts();
    });

    this.typeFilterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-type');
        this.typeFilterButtons.forEach(b => {
          b.className = 'type-filter-btn px-3 py-1.5 rounded-lg font-medium bg-slate-800 text-slate-300 hover:bg-slate-700';
        });
        btn.className = 'type-filter-btn px-3 py-1.5 rounded-lg font-medium bg-amber-500 text-black';
        store.setSelectedType(type);
        this.fetchAndRenderProducts();
      });
    });

    this.btnResetFilters?.addEventListener('click', () => this.resetFilters());
    this.btnEmptyReset?.addEventListener('click', () => this.resetFilters());

    // Footer actions
    this.footerAdminLoginBtn?.addEventListener('click', () => this.handleQuickLogin('admin@smokevault.com', 'admin123'));
    this.footerResetDbBtn?.addEventListener('click', async () => {
      if (confirm('Are you sure you want to reset the database to initial factory seed data?')) {
        try {
          await api.resetDatabase();
          showToast('Database reset to defaults.');
          await this.loadInitialData();
        } catch (err) {
          showToast(err.message, 'error');
        }
      }
    });

    // Subscribe to store updates
    store.subscribe(() => {
      this.updateAuthUI();
      this.renderCartUI();
    });
  }

  async initApp() {
    // 1. Age verification check
    if (!store.isAgeVerified) {
      this.ageModal?.classList.remove('hidden');
    }

    // 2. Auth check
    try {
      const me = await api.getMe();
      if (me) {
        store.setUser(me);
      }
    } catch {
      store.setUser(null);
    }

    // 3. Load initial catalog & brands
    await this.loadInitialData();

    // 4. Initialize Real-Time SSE live sync for all clients (including guests)
    this.initSSE();

    renderIcons();
  }

  initSSE() {
    if (!window.EventSource) return;
    try {
      if (this.eventSource) {
        this.eventSource.close();
      }
      this.eventSource = new EventSource('/api/events');

      this.eventSource.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data && data.type && data.type !== 'connected') {
            console.log('⚡ [Live Sync] Admin update broadcast received:', data.type);
            await this.loadInitialData(true);

            // If current viewer is a guest or customer, display real-time live update notification
            const isAdmin = store.user && store.user.role === 'admin';
            if (!isAdmin) {
              if (data.type === 'product_updated' || data.type === 'product_created') {
                showToast('⚡ Live Sync: Cigarette catalog updated by administrator.');
              } else if (data.type === 'brand_updated' || data.type === 'brand_created') {
                showToast('⚡ Live Sync: Brand houses updated by administrator.');
              } else if (data.type === 'product_deleted' || data.type === 'brand_deleted') {
                showToast('⚡ Live Sync: Inventory items refreshed.');
              } else if (data.type === 'database_reset') {
                showToast('⚡ Live Sync: Store inventory reset to default.');
              }
            } else {
              // Admin view: keep table views refreshed
              this.renderAdminProductsTable();
              this.renderAdminBrandsTable();
              if (data.type.includes('order')) {
                this.renderAdminOrders();
              }
            }
          }
        } catch (err) {
          console.error('SSE message processing error:', err);
        }
      };

      this.eventSource.onerror = () => {
        // Will auto-reconnect
      };
    } catch (e) {
      console.warn('Real-time SSE sync not available:', e);
    }
  }

  async loadInitialData(silent = false) {
    try {
      const [brands, products] = await Promise.all([
        api.getBrands(),
        api.getProducts({ 
          brandId: store.selectedBrandId,
          type: store.selectedType,
          search: store.searchQuery,
          sortBy: store.sortBy 
        })
      ]);

      store.setBrands(brands);
      store.setProducts(products);

      this.renderBrands();
      this.populateBrandSelectors();
      this.renderProducts();
      this.updateAdminCounts();
    } catch (err) {
      console.error('Failed to load initial data:', err);
      if (!silent) {
        showToast('Could not load catalog data. Please check connection.', 'error');
      }
    }
  }

  // --- Auth UI & Handlers ---
  updateAuthUI() {
    const user = store.user;

    if (user) {
      // Logged in state
      this.userGreeting.textContent = `Welcome back, ${user.name}`;
      this.userRoleBadge.textContent = user.role.toUpperCase();
      
      if (user.role === 'admin') {
        this.userRoleBadge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40';
        this.userLoyaltyText.textContent = 'Administrator Privilege Active • Full inventory, brand curation & order fulfillment control.';
        this.btnOpenAdminModal?.classList.remove('hidden');
        this.navAdminLink?.classList.remove('hidden');
        this.brandAdminActions?.classList.remove('hidden');
        this.productAdminActions?.classList.remove('hidden');
      } else {
        this.userRoleBadge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-blue-500/20 text-blue-300 border border-blue-500/40';
        this.userLoyaltyText.textContent = 'Premier Connoisseur Member • Guaranteed age-verified bonded delivery.';
        this.btnOpenAdminModal?.classList.add('hidden');
        this.navAdminLink?.classList.add('hidden');
        this.brandAdminActions?.classList.add('hidden');
        this.productAdminActions?.classList.add('hidden');
      }

      this.authNavContainer.innerHTML = `
        <div class="flex items-center gap-2">
          <div class="hidden sm:flex flex-col text-right">
            <span class="text-xs font-bold text-white truncate max-w-[120px]">${user.name}</span>
            <span class="text-[10px] text-amber-400 font-semibold uppercase tracking-wider">${user.role}</span>
          </div>
          <button id="btn-signout" title="Sign Out" class="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-red-400 rounded-xl border border-white/10 transition-colors">
            <i data-lucide="log-out" class="w-4 h-4"></i>
          </button>
        </div>
      `;

      document.getElementById('btn-signout')?.addEventListener('click', async () => {
        await api.logout();
        store.setUser(null);
        showToast('You have signed out.');
        renderIcons();
      });

    } else {
      // Guest state
      this.userGreeting.textContent = 'Welcome to SmokeVault Guest Portal';
      this.userRoleBadge.textContent = 'GUEST BROWSE';
      this.userRoleBadge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-slate-800 text-slate-300 border border-slate-700';
      this.userLoyaltyText.textContent = 'Sign in or use 1-click test buttons above to access customer cart or admin inventory manager.';
      this.btnOpenAdminModal?.classList.add('hidden');
      this.navAdminLink?.classList.add('hidden');
      this.brandAdminActions?.classList.add('hidden');
      this.productAdminActions?.classList.add('hidden');

      this.authNavContainer.innerHTML = `
        <button id="btn-open-login" class="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition-all shadow-md flex items-center gap-1.5">
          <i data-lucide="user" class="w-4 h-4"></i>
          <span>Sign In</span>
        </button>
      `;

      document.getElementById('btn-open-login')?.addEventListener('click', () => {
        this.switchAuthTab('signin');
        this.authModal.classList.remove('hidden');
      });
    }

    renderIcons();
  }

  switchAuthTab(tab) {
    if (tab === 'signin') {
      this.tabBtnSignin.className = 'text-base font-bold text-amber-400 border-b-2 border-amber-500 pb-2';
      this.tabBtnRegister.className = 'text-base font-medium text-slate-400 hover:text-white pb-2';
      this.signinForm.classList.remove('hidden');
      this.registerForm.classList.add('hidden');
      this.signinError.classList.add('hidden');
    } else {
      this.tabBtnSignin.className = 'text-base font-medium text-slate-400 hover:text-white pb-2';
      this.tabBtnRegister.className = 'text-base font-bold text-amber-400 border-b-2 border-amber-500 pb-2';
      this.signinForm.classList.add('hidden');
      this.registerForm.classList.remove('hidden');
      this.registerError.classList.add('hidden');
    }
    renderIcons();
  }

  async handleQuickLogin(email, password) {
    try {
      const data = await api.login(email, password);
      store.setUser(data.user);
      store.setAgeVerified(true);
      this.ageModal?.classList.add('hidden');
      this.authModal?.classList.add('hidden');
      showToast(`Logged in as ${data.user.name} (${data.user.role.toUpperCase()})`);
      await this.loadInitialData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async handleSignIn(e) {
    e.preventDefault();
    this.signinError.classList.add('hidden');
    const email = this.signinEmail.value.trim();
    const password = this.signinPassword.value;

    try {
      const data = await api.login(email, password);
      store.setUser(data.user);
      store.setAgeVerified(true);
      this.ageModal?.classList.add('hidden');
      this.authModal.classList.add('hidden');
      showToast(`Welcome back, ${data.user.name}`);
      await this.loadInitialData();
    } catch (err) {
      this.signinError.textContent = err.message;
      this.signinError.classList.remove('hidden');
    }
  }

  async handleRegister(e) {
    e.preventDefault();
    this.registerError.classList.add('hidden');
    const name = this.regName.value.trim();
    const email = this.regEmail.value.trim();
    const password = this.regPassword.value;
    const ageVerified = this.regAgeCheck.checked;

    if (!ageVerified) {
      this.registerError.textContent = 'You must certify that you are at least 21 years of age.';
      this.registerError.classList.remove('hidden');
      return;
    }

    try {
      const data = await api.register(name, email, password, ageVerified);
      store.setUser(data.user);
      store.setAgeVerified(true);
      this.ageModal?.classList.add('hidden');
      this.authModal.classList.add('hidden');
      showToast(`Account created for ${data.user.name}!`);
      await this.loadInitialData();
    } catch (err) {
      this.registerError.textContent = err.message;
      this.registerError.classList.remove('hidden');
    }
  }

  // --- Brands Rendering & Selection ---
  renderBrands() {
    if (!this.brandsContainer) return;
    const brands = store.brands;

    let html = `
      <!-- All Brands Option -->
      <button data-brand-id="all" class="brand-pill p-3.5 rounded-2xl glass-panel text-center flex flex-col items-center justify-center gap-2 group transition-all ${store.selectedBrandId === 'all' ? 'active' : ''}">
        <div class="w-10 h-10 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center text-slate-300 group-hover:border-amber-500/50 group-hover:text-amber-400 transition-colors">
          <i data-lucide="layers" class="w-5 h-5"></i>
        </div>
        <div>
          <span class="text-xs font-bold text-white block">All Houses</span>
          <span class="text-[10px] text-slate-400">${brands.reduce((s, b) => s + (b.productCount || 0), 0)} items</span>
        </div>
      </button>
    `;

    brands.forEach(b => {
      const isSelected = store.selectedBrandId === b.id;
      html += `
        <button data-brand-id="${b.id}" class="brand-pill p-3.5 rounded-2xl glass-panel text-center flex flex-col items-center justify-center gap-2 group transition-all ${isSelected ? 'active' : ''}">
          <div class="w-10 h-10 rounded-xl flex items-center justify-center shadow-md transition-transform group-hover:scale-105" style="background: linear-gradient(135deg, ${b.color}, ${b.accentColor});">
            <span class="font-serif-brand font-black text-white text-xs">${b.name.substring(0, 2).toUpperCase()}</span>
          </div>
          <div class="w-full">
            <span class="text-xs font-bold text-white truncate block group-hover:text-amber-400 transition-colors">${b.name}</span>
            <span class="text-[10px] text-amber-500/90 font-medium">${b.productCount || 0} varieties</span>
          </div>
        </button>
      `;
    });

    this.brandsContainer.innerHTML = html;

    // Attach click events
    this.brandsContainer.querySelectorAll('.brand-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const brandId = btn.getAttribute('data-brand-id');
        store.setSelectedBrand(brandId);
        this.brandFilterSelect.value = brandId;
        this.renderBrands();
        this.renderBrandSpotlight();
        this.fetchAndRenderProducts();
      });
    });

    this.renderBrandSpotlight();
    renderIcons();
  }

  renderBrandSpotlight() {
    if (!this.brandSpotlightCard) return;

    if (store.selectedBrandId === 'all') {
      this.brandSpotlightCard.classList.add('hidden');
      return;
    }

    const brand = store.brands.find(b => b.id === store.selectedBrandId);
    if (!brand) {
      this.brandSpotlightCard.classList.add('hidden');
      return;
    }

    const isAdmin = store.user && store.user.role === 'admin';

    this.brandSpotlightCard.innerHTML = `
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="flex items-start gap-4">
          <div class="w-14 h-14 rounded-2xl flex-shrink-0 flex items-center justify-center shadow-lg" style="background: linear-gradient(135deg, ${brand.color}, ${brand.accentColor}); border: 2px solid ${brand.color};">
            <span class="font-serif-brand font-black text-white text-lg">${brand.name.substring(0, 2).toUpperCase()}</span>
          </div>
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <h3 class="text-xl font-serif-brand font-bold text-white">${brand.name}</h3>
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40">${brand.badge || 'Heritage'}</span>
            </div>
            <p class="text-xs text-amber-400 font-semibold italic">"${brand.tagline || 'Excellence in tobacco curing'}"</p>
            <p class="text-xs text-slate-300 leading-relaxed max-w-2xl pt-1">${brand.description || ''}</p>
            <div class="flex items-center gap-4 text-[11px] text-slate-400 pt-1">
              <span>📍 Origin: <strong class="text-slate-200">${brand.origin}</strong></span>
              <span>⏳ Est: <strong class="text-slate-200">${brand.founded}</strong></span>
              <span>📦 Catalog: <strong class="text-amber-400">${brand.productCount || 0} varieties available</strong></span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2 flex-shrink-0">
          ${isAdmin ? `
            <button id="btn-spotlight-edit-brand" class="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-400 rounded-xl text-xs font-semibold border border-amber-500/30 flex items-center gap-1.5 transition-colors">
              <i data-lucide="edit-2" class="w-3.5 h-3.5"></i>
              <span>Edit Brand</span>
            </button>
          ` : ''}
          <button id="btn-spotlight-clear-filter" class="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold border border-white/10 flex items-center gap-1.5 transition-colors">
            <i data-lucide="x" class="w-3.5 h-3.5"></i>
            <span>View All Brands</span>
          </button>
        </div>
      </div>
    `;

    this.brandSpotlightCard.classList.remove('hidden');

    document.getElementById('btn-spotlight-clear-filter')?.addEventListener('click', () => {
      store.setSelectedBrand('all');
      this.brandFilterSelect.value = 'all';
      this.renderBrands();
      this.fetchAndRenderProducts();
    });

    document.getElementById('btn-spotlight-edit-brand')?.addEventListener('click', () => {
      this.openBrandFormModal(brand);
    });

    renderIcons();
  }

  populateBrandSelectors() {
    const brands = store.brands;

    // Filter select in catalog
    if (this.brandFilterSelect) {
      this.brandFilterSelect.innerHTML = `<option value="all">All Brands (${brands.reduce((s, b) => s + (b.productCount || 0), 0)})</option>` +
        brands.map(b => `<option value="${b.id}">${b.name} (${b.productCount || 0})</option>`).join('');
      this.brandFilterSelect.value = store.selectedBrandId;
    }

    // Modal product form brand select
    if (this.pfBrand) {
      this.pfBrand.innerHTML = brands.map(b => `<option value="${b.id}">${b.name}</option>`).join('');
    }
  }

  // --- Products Fetch & Rendering ---
  async fetchAndRenderProducts() {
    try {
      const params = {
        brandId: store.selectedBrandId,
        type: store.selectedType,
        search: store.searchQuery,
        sortBy: store.sortBy
      };

      const products = await api.getProducts(params);
      store.setProducts(products);
      this.renderProducts();
    } catch (err) {
      console.error('Failed to fetch filtered products:', err);
    }
  }

  renderProducts() {
    const products = store.products;
    const isAdmin = store.user && store.user.role === 'admin';

    // Update count indicator
    this.resultsCountText.textContent = `Showing ${products.length} cigarette ${products.length === 1 ? 'variety' : 'varieties'}`;
    
    // Check if any filter is active
    const hasActiveFilter = store.selectedBrandId !== 'all' || store.selectedType !== 'all' || store.searchQuery !== '';
    if (hasActiveFilter) {
      this.btnResetFilters.classList.remove('hidden');
    } else {
      this.btnResetFilters.classList.add('hidden');
    }

    if (!products.length) {
      this.productsGrid.innerHTML = '';
      this.productsEmptyState.classList.remove('hidden');
      return;
    }

    this.productsEmptyState.classList.add('hidden');

    let html = '';
    products.forEach(p => {
      const bgStyle = p.packTheme?.bg || 'linear-gradient(145deg, #1f2937, #111827)';
      const badgeText = p.packTheme?.badge || p.type.toUpperCase();
      const borderColor = p.packTheme?.border || '#d97706';

      html += `
        <article class="product-card glass-panel rounded-2xl overflow-hidden border border-white/10 flex flex-col justify-between group transition-all hover:border-amber-500/40 hover:shadow-xl hover:shadow-black/50" data-product-id="${p.id}">
          
          <!-- Card Header / Visual Pack Mockup -->
          <div class="relative p-5 pb-4 bg-gradient-to-b from-black/50 via-[#0f1623] to-[#151d2e] border-b border-white/5 flex flex-col items-center">
            
            <!-- Top Badges -->
            <div class="w-full flex items-center justify-between mb-3 text-[11px]">
              <span class="px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider bg-black/60 border border-white/10 text-slate-300">
                ${p.brandName}
              </span>
              ${p.isBestseller ? `
                <span class="px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                  <i data-lucide="flame" class="w-3 h-3 text-amber-400"></i>
                  <span>Bestseller</span>
                </span>
              ` : `
                <span class="text-slate-400 text-[10px]">${p.rating ? `★ ${p.rating}` : '★ 4.8'} (${p.reviewsCount || 40})</span>
              `}
            </div>

            <!-- 3D Cigarette Pack Art Visual -->
            <div class="pack-visual-container my-2">
              <div class="pack-visual-box w-36 h-52 rounded-xl relative overflow-hidden shadow-2xl flex flex-col justify-between p-3.5 select-none" style="background: ${bgStyle}; border: 1.5px solid ${borderColor};">
                
                <!-- Tax Stamp / Seal -->
                <div class="pack-seal-stamp">TAX STAMP</div>

                <!-- Flip Top Cut line -->
                <div class="pack-flip-top pb-2">
                  <div class="w-7 h-7 rounded-full bg-black/40 border border-white/20 flex items-center justify-center text-white font-serif-brand font-black text-xs shadow-inner">
                    ${p.brandName.substring(0, 1)}
                  </div>
                </div>

                <!-- Pack Middle Brand Artwork -->
                <div class="text-center my-auto space-y-1">
                  <h4 class="font-serif-brand font-black text-white text-sm tracking-wider uppercase drop-shadow-md">${p.brandName}</h4>
                  <div class="h-0.5 w-12 bg-white/40 mx-auto rounded"></div>
                  <span class="inline-block px-2 py-0.5 bg-black/50 rounded text-[9px] font-black tracking-widest text-white uppercase border border-white/20 shadow-sm">${badgeText}</span>
                </div>

                <!-- Pack Bottom Specs -->
                <div class="pt-2 border-t border-white/20 flex items-center justify-between text-[8px] font-mono-code text-white/80 font-bold uppercase">
                  <span>${p.format ? p.format.split(' ')[0] : 'KING SIZE'}</span>
                  <span>${p.tar || '10mg'}</span>
                </div>
              </div>
            </div>

            <!-- Cigarette Type Pill -->
            <div class="mt-2 text-center">
              <span class="text-xs font-bold text-amber-400 tracking-wide">${p.type}</span>
            </div>
          </div>

          <!-- Product Details Body -->
          <div class="p-5 space-y-4 flex-grow flex flex-col justify-between">
            
            <div class="space-y-2">
              <h3 class="text-base font-bold text-white group-hover:text-amber-400 transition-colors leading-snug">${p.name}</h3>
              <p class="text-xs text-slate-400 line-clamp-2 leading-relaxed">${p.flavorProfile || 'Premium cured tobacco blend with smooth pull.'}</p>
              
              <!-- Laboratory Specs Pills -->
              <div class="flex flex-wrap gap-1.5 pt-1">
                <span class="spec-pill text-slate-300" title="Tar Delivery">
                  <i data-lucide="gauge" class="w-3 h-3 text-red-400"></i>
                  <span>Tar: <strong>${p.tar || '10 mg'}</strong></span>
                </span>
                <span class="spec-pill text-slate-300" title="Nicotine Content">
                  <i data-lucide="zap" class="w-3 h-3 text-amber-400"></i>
                  <span>Nic: <strong>${p.nicotine || '0.8 mg'}</strong></span>
                </span>
                <span class="spec-pill text-slate-300" title="Filter Style">
                  <i data-lucide="filter" class="w-3 h-3 text-blue-400"></i>
                  <span>${p.filterType ? p.filterType.split(' ')[0] : 'Acetate'}</span>
                </span>
              </div>
            </div>

            <!-- Purchase Options & Pricing Toggle -->
            <div class="space-y-3 pt-3 border-t border-white/5">
              
              <!-- Pack vs Carton Selection Radio/Buttons -->
              <div class="grid grid-cols-2 gap-2 bg-[#090d14] p-1 rounded-xl border border-white/5 text-xs">
                <button type="button" class="btn-pack-toggle active py-1.5 px-2 rounded-lg font-bold text-center transition-all bg-amber-500 text-black" data-pack-type="pack" data-price="${p.price}">
                  <span>Single Pack</span>
                  <span class="block text-[11px] font-mono-code font-black">$${Number(p.price).toFixed(2)}</span>
                </button>
                <button type="button" class="btn-pack-toggle py-1.5 px-2 rounded-lg font-medium text-slate-400 hover:text-white text-center transition-all" data-pack-type="carton" data-price="${p.cartonPrice || (p.price * 9.2).toFixed(2)}">
                  <span>Carton (10x)</span>
                  <span class="block text-[11px] font-mono-code font-black text-amber-400">$${Number(p.cartonPrice || (p.price * 9.2)).toFixed(2)}</span>
                </button>
              </div>

              <!-- Stock & Quick View -->
              <div class="flex items-center justify-between text-xs">
                ${(p.inStock !== false && p.stock > 0) ? `
                  <span class="flex items-center gap-1.5 ${p.stock > 50 ? 'text-emerald-400' : 'text-amber-400'} font-medium">
                    <span class="w-1.5 h-1.5 rounded-full ${p.stock > 50 ? 'bg-emerald-400' : 'bg-amber-400'} animate-pulse"></span>
                    <span>${p.stock} in stock</span>
                  </span>
                ` : `
                  <span class="flex items-center gap-1.5 text-red-400 font-medium">
                    <span class="w-1.5 h-1.5 rounded-full bg-red-400"></span>
                    <span>Out of Stock</span>
                  </span>
                `}

                <button class="btn-quick-view text-slate-400 hover:text-amber-400 text-xs flex items-center gap-1 transition-colors">
                  <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                  <span>Blend Details</span>
                </button>
              </div>

              <!-- Add to Cart Button -->
              ${(p.inStock !== false && p.stock > 0) ? `
                <button class="btn-add-to-cart w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2">
                  <i data-lucide="shopping-bag" class="w-4 h-4"></i>
                  <span class="btn-add-text">Add to Cart • $${Number(p.price).toFixed(2)}</span>
                </button>
              ` : `
                <button disabled class="w-full py-2.5 bg-slate-800 text-slate-500 font-bold text-xs rounded-xl cursor-not-allowed border border-white/5 flex items-center justify-center gap-2 select-none">
                  <i data-lucide="ban" class="w-4 h-4"></i>
                  <span>Currently Unavailable</span>
                </button>
              `}

              <!-- Admin Quick Action Overlay/Buttons -->
              ${isAdmin ? `
                <div class="pt-2 border-t border-dashed border-amber-500/30 flex items-center justify-between text-xs">
                  <span class="text-amber-400 font-bold text-[10px] uppercase">Admin Control:</span>
                  <div class="flex items-center gap-2">
                    <button class="btn-card-edit-product text-slate-300 hover:text-amber-400 font-semibold text-xs flex items-center gap-1">
                      <i data-lucide="edit" class="w-3.5 h-3.5"></i>
                      <span>Edit</span>
                    </button>
                    <button class="btn-card-delete-product text-slate-400 hover:text-red-400 font-semibold text-xs flex items-center gap-1">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ` : ''}

            </div>

          </div>

        </article>
      `;
    });

    this.productsGrid.innerHTML = html;

    // Attach card interactions
    this.productsGrid.querySelectorAll('.product-card').forEach(card => {
      const prodId = card.getAttribute('data-product-id');
      const prod = products.find(p => p.id === prodId);
      if (!prod) return;

      let selectedPackType = 'pack';
      let selectedPrice = prod.price;

      const packToggles = card.querySelectorAll('.btn-pack-toggle');
      const addBtnText = card.querySelector('.btn-add-text');

      packToggles.forEach(toggle => {
        toggle.addEventListener('click', () => {
          packToggles.forEach(t => {
            t.className = 'btn-pack-toggle py-1.5 px-2 rounded-lg font-medium text-slate-400 hover:text-white text-center transition-all';
          });
          toggle.className = 'btn-pack-toggle active py-1.5 px-2 rounded-lg font-bold text-center transition-all bg-amber-500 text-black';
          
          selectedPackType = toggle.getAttribute('data-pack-type');
          selectedPrice = Number(toggle.getAttribute('data-price'));
          addBtnText.textContent = `Add to Cart • $${selectedPrice.toFixed(2)}`;
        });
      });

      // Add to cart click
      const addBtn = card.querySelector('.btn-add-to-cart');
      addBtn?.addEventListener('click', () => {
        store.addToCart(prod, selectedPackType, 1);
        showToast(`Added ${prod.name} (${selectedPackType === 'carton' ? 'Carton' : 'Pack'}) to cart!`);
        this.toggleCartDrawer(true);
      });

      // Quick View details click
      const quickViewBtn = card.querySelector('.btn-quick-view');
      quickViewBtn?.addEventListener('click', () => {
        this.openQuickView(prod);
      });

      // Admin Edit / Delete on Card
      const editBtn = card.querySelector('.btn-card-edit-product');
      editBtn?.addEventListener('click', () => {
        this.openProductFormModal(prod);
      });

      const deleteBtn = card.querySelector('.btn-card-delete-product');
      deleteBtn?.addEventListener('click', async () => {
        if (confirm(`Are you sure you want to remove "${prod.name}" from inventory?`)) {
          try {
            await api.deleteProduct(prod.id);
            showToast(`Product "${prod.name}" deleted.`);
            await this.loadInitialData();
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      });
    });

    renderIcons();
  }

  resetFilters() {
    store.setSelectedBrand('all');
    store.setSelectedType('all');
    store.setSearchQuery('');
    store.setSortBy('bestseller');

    if (this.brandFilterSelect) this.brandFilterSelect.value = 'all';
    if (this.sortSelect) this.sortSelect.value = 'bestseller';
    if (this.searchInput) this.searchInput.value = '';
    if (this.searchClearBtn) this.searchClearBtn.classList.add('hidden');

    this.typeFilterButtons.forEach(b => {
      if (b.getAttribute('data-type') === 'all') {
        b.className = 'type-filter-btn px-3 py-1.5 rounded-lg font-medium bg-amber-500 text-black';
      } else {
        b.className = 'type-filter-btn px-3 py-1.5 rounded-lg font-medium bg-slate-800 text-slate-300 hover:bg-slate-700';
      }
    });

    this.renderBrands();
    this.renderBrandSpotlight();
    this.fetchAndRenderProducts();
  }

  // --- Quick View Modal ---
  openQuickView(prod) {
    if (!this.quickviewModal || !this.quickviewContent) return;

    this.quickviewContent.innerHTML = `
      <div class="flex flex-col md:flex-row items-center gap-6 pb-6 border-b border-white/10">
        <div class="pack-visual-box w-40 h-56 rounded-2xl relative overflow-hidden shadow-2xl flex flex-col justify-between p-4 flex-shrink-0" style="background: ${prod.packTheme?.bg || '#1e293b'}; border: 2px solid ${prod.packTheme?.border || '#d97706'};">
          <div class="pack-seal-stamp">BONDED</div>
          <div class="pack-flip-top pb-2">
            <span class="font-serif-brand font-black text-white text-xs">${prod.brandName.substring(0, 2).toUpperCase()}</span>
          </div>
          <div class="text-center my-auto space-y-1">
            <h4 class="font-serif-brand font-black text-white text-base tracking-wider uppercase">${prod.brandName}</h4>
            <div class="h-0.5 w-12 bg-white/40 mx-auto rounded"></div>
            <span class="inline-block px-2 py-0.5 bg-black/50 rounded text-[9px] font-black text-white uppercase">${prod.packTheme?.badge || prod.type}</span>
          </div>
          <div class="pt-2 border-t border-white/20 flex justify-between text-[8px] font-mono-code text-white/80 font-bold uppercase">
            <span>${prod.format || 'KING SIZE'}</span>
            <span>${prod.tar || '10mg'}</span>
          </div>
        </div>

        <div class="space-y-3">
          <div class="flex items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40">${prod.brandName}</span>
            <span class="text-xs text-slate-400 font-semibold">${prod.type}</span>
          </div>
          <h3 class="text-2xl font-serif-brand font-bold text-white">${prod.name}</h3>
          <p class="text-xs text-slate-300 leading-relaxed">${prod.flavorProfile || 'Deep satisfying leaf curation with nuanced finish.'}</p>
          
          <div class="flex items-baseline gap-3 pt-1">
            <span class="text-2xl font-bold font-mono-code text-amber-400">$${Number(prod.price).toFixed(2)}</span>
            <span class="text-xs text-slate-400">per 20-stick pack</span>
            <span class="text-xs text-slate-400">•</span>
            <span class="text-sm font-bold font-mono-code text-white">$${Number(prod.cartonPrice || (prod.price * 9.2)).toFixed(2)}</span>
            <span class="text-xs text-slate-400">per 10-pack carton</span>
          </div>
        </div>
      </div>

      <!-- Laboratory Chemical Specs Breakdown -->
      <div class="space-y-3">
        <h4 class="text-xs font-bold uppercase tracking-wider text-amber-400">Laboratory Assay & Stick Specifications</h4>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div class="bg-black/50 p-3 rounded-xl border border-white/5 space-y-1">
            <span class="text-slate-400 text-[10px] block">Tar Yield</span>
            <strong class="text-red-400 font-mono-code text-sm">${prod.tar || '10 mg'}</strong>
          </div>
          <div class="bg-black/50 p-3 rounded-xl border border-white/5 space-y-1">
            <span class="text-slate-400 text-[10px] block">Nicotine Content</span>
            <strong class="text-amber-400 font-mono-code text-sm">${prod.nicotine || '0.8 mg'}</strong>
          </div>
          <div class="bg-black/50 p-3 rounded-xl border border-white/5 space-y-1">
            <span class="text-slate-400 text-[10px] block">Carbon Monoxide</span>
            <strong class="text-slate-300 font-mono-code text-sm">${prod.carbonMonoxide || '10 mg'}</strong>
          </div>
          <div class="bg-black/50 p-3 rounded-xl border border-white/5 space-y-1">
            <span class="text-slate-400 text-[10px] block">Current Stock</span>
            <strong class="text-emerald-400 font-mono-code text-sm">${prod.stock} packs</strong>
          </div>
        </div>
      </div>

      <!-- Filter & Paper Architecture -->
      <div class="space-y-2 text-xs">
        <h4 class="text-xs font-bold uppercase tracking-wider text-amber-400">Filtration & Paper Mechanics</h4>
        <div class="bg-black/40 p-4 rounded-xl border border-white/10 space-y-2">
          <p class="text-slate-300"><strong>Filter Core:</strong> ${prod.filterType || 'Standard Cellulose Acetate'}</p>
          <p class="text-slate-300"><strong>Stick Dimension:</strong> ${prod.format || 'Standard King Size (84mm x 7.8mm)'}</p>
          <p class="text-slate-400 text-[11px]">Manufactured under strict tobacco quality standards. Packaged in moisture-sealed protective cellophane.</p>
        </div>
      </div>

      <div class="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
        <button id="modal-quick-add-pack" class="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl border border-white/10 transition-colors">
          Add Pack ($${Number(prod.price).toFixed(2)})
        </button>
        <button id="modal-quick-add-carton" class="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-xl shadow-md transition-colors">
          Add Carton ($${Number(prod.cartonPrice || (prod.price * 9.2)).toFixed(2)})
        </button>
      </div>
    `;

    document.getElementById('modal-quick-add-pack')?.addEventListener('click', () => {
      store.addToCart(prod, 'pack', 1);
      showToast(`Added ${prod.name} (Pack) to cart.`);
      this.quickviewModal.classList.add('hidden');
      this.toggleCartDrawer(true);
    });

    document.getElementById('modal-quick-add-carton')?.addEventListener('click', () => {
      store.addToCart(prod, 'carton', 1);
      showToast(`Added ${prod.name} (Carton) to cart.`);
      this.quickviewModal.classList.add('hidden');
      this.toggleCartDrawer(true);
    });

    this.quickviewModal.classList.remove('hidden');
    renderIcons();
  }

  // --- Cart Drawer & Checkout ---
  toggleCartDrawer(open) {
    if (open) {
      this.cartDrawer.classList.remove('hidden');
      this.renderCartUI();
    } else {
      this.cartDrawer.classList.add('hidden');
    }
  }

  renderCartUI() {
    const count = store.getCartCount();
    const totals = store.getCartTotals();

    // Badge & header update
    if (this.cartBadgeCount) this.cartBadgeCount.textContent = count;
    if (this.cartNavTotal) this.cartNavTotal.textContent = `$${totals.total.toFixed(2)}`;
    if (this.cartItemsCountBadge) this.cartItemsCountBadge.textContent = `${count} ${count === 1 ? 'item' : 'items'}`;

    if (this.cartSubtotalText) this.cartSubtotalText.textContent = `$${totals.subtotal.toFixed(2)}`;
    if (this.cartTaxText) this.cartTaxText.textContent = `$${totals.tax.toFixed(2)}`;
    if (this.cartShippingText) this.cartShippingText.textContent = totals.shipping === 0 ? 'FREE' : `$${totals.shipping.toFixed(2)}`;
    if (this.cartTotalText) this.cartTotalText.textContent = `$${totals.total.toFixed(2)}`;

    if (!this.cartItemsContainer) return;

    if (!store.cart.length) {
      this.cartItemsContainer.innerHTML = `
        <div class="text-center py-16 space-y-3">
          <div class="w-14 h-14 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto text-slate-500">
            <i data-lucide="shopping-bag" class="w-6 h-6"></i>
          </div>
          <p class="text-sm font-bold text-slate-300">Your vault cart is empty</p>
          <p class="text-xs text-slate-500 max-w-xs mx-auto">Explore our cigarette houses and add your favorite blends.</p>
        </div>
      `;
      renderIcons();
      return;
    }

    let html = '';
    store.cart.forEach((item, index) => {
      const lineTotal = Number(item.unitPrice * item.quantity).toFixed(2);
      html += `
        <div class="p-3.5 bg-[#090d14] rounded-2xl border border-white/5 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="w-12 h-14 rounded-lg flex items-center justify-center shadow-md text-white font-serif-brand font-black text-xs flex-shrink-0" style="background: ${item.packTheme?.bg || '#1e293b'}; border: 1px solid ${item.packTheme?.border || '#d97706'};">
              ${item.brandName ? item.brandName.substring(0, 1) : 'C'}
            </div>
            <div class="space-y-0.5">
              <h4 class="text-xs font-bold text-white truncate max-w-[170px]">${item.name}</h4>
              <p class="text-[10px] text-amber-400 font-semibold uppercase tracking-wider">${item.packType === 'carton' ? 'Carton (10 Packs)' : 'Single Pack'}</p>
              <p class="text-xs text-slate-400 font-mono-code">$${Number(item.unitPrice).toFixed(2)} each</p>
            </div>
          </div>

          <div class="flex flex-col items-end gap-1.5 flex-shrink-0">
            <span class="text-xs font-mono-code font-bold text-white">$${lineTotal}</span>
            <div class="flex items-center gap-1.5 bg-slate-800 rounded-lg p-0.5 border border-white/10">
              <button class="btn-cart-minus px-2 py-0.5 text-slate-400 hover:text-white font-bold text-xs" data-index="${index}">-</button>
              <span class="text-xs font-bold font-mono-code text-amber-400 px-1">${item.quantity}</span>
              <button class="btn-cart-plus px-2 py-0.5 text-slate-400 hover:text-white font-bold text-xs" data-index="${index}">+</button>
            </div>
          </div>
        </div>
      `;
    });

    this.cartItemsContainer.innerHTML = html;

    // Attach cart +/- buttons
    this.cartItemsContainer.querySelectorAll('.btn-cart-minus').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-index'));
        store.updateCartQuantity(idx, store.cart[idx].quantity - 1);
      });
    });

    this.cartItemsContainer.querySelectorAll('.btn-cart-plus').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-index'));
        store.updateCartQuantity(idx, store.cart[idx].quantity + 1);
      });
    });

    renderIcons();
  }

  openCheckout() {
    if (!store.cart.length) {
      showToast('Your cart is empty. Please select products first.', 'error');
      return;
    }

    if (!store.user) {
      this.switchAuthTab('signin');
      this.authModal.classList.remove('hidden');
      showToast('Please sign in to proceed with age-verified checkout.');
      return;
    }

    const totals = store.getCartTotals();
    this.chkTotalDisplay.textContent = `$${totals.total.toFixed(2)}`;
    this.chkName.value = store.user.name || '';

    this.toggleCartDrawer(false);
    this.checkoutModal.classList.remove('hidden');
  }

  async handleCheckout(e) {
    e.preventDefault();

    if (!this.checkoutForm.checkValidity()) {
      this.checkoutForm.reportValidity();
      return;
    }

    const ageDecl = document.getElementById('chk-age-declaration').checked;
    if (!ageDecl) {
      showToast('Age declaration is required by law.', 'error');
      return;
    }

    const paymentMethodEl = document.querySelector('input[name="paymentMethod"]:checked');
    const paymentMethod = paymentMethodEl ? paymentMethodEl.value : 'Cash on Delivery (Age Verified)';

    const shippingAddress = {
      street: this.chkStreet.value.trim(),
      city: this.chkCity.value.trim(),
      state: this.chkState.value.trim(),
      postalCode: this.chkZip.value.trim(),
      phone: this.chkPhone.value.trim(),
      country: 'USA'
    };

    try {
      const order = await api.placeOrder({
        items: store.cart,
        shippingAddress,
        paymentMethod,
        ageVerified: true
      });

      store.clearCart();
      this.checkoutModal.classList.add('hidden');

      // Show order confirmation modal
      this.successOrderId.textContent = order.id;
      this.successTrackingNo.textContent = order.trackingNumber || 'TRK-9832104-US';
      this.orderSuccessModal.classList.remove('hidden');

      showToast(`Order ${order.id} placed successfully!`);
      await this.loadInitialData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async openOrdersModal() {
    if (!store.user) {
      this.switchAuthTab('signin');
      this.authModal.classList.remove('hidden');
      return;
    }

    try {
      const orders = await api.getOrders();
      store.setOrders(orders);
      this.renderOrdersList(orders);
      this.ordersModal.classList.remove('hidden');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  renderOrdersList(orders) {
    if (!this.ordersListContainer) return;

    if (!orders.length) {
      this.ordersListContainer.innerHTML = `
        <div class="text-center py-12 space-y-2">
          <p class="text-sm font-bold text-slate-300">No past orders found</p>
          <p class="text-xs text-slate-500">Your placed cigarette orders will be listed here with tracking.</p>
        </div>
      `;
      return;
    }

    let html = '';
    orders.forEach(o => {
      const date = new Date(o.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
      html += `
        <div class="glass-panel p-5 rounded-2xl border border-white/10 space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-sm font-bold font-mono-code text-amber-400">${o.id}</span>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                  o.status === 'Delivered' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' :
                  o.status === 'Shipped' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40' :
                  'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                }">${o.status}</span>
              </div>
              <p class="text-[11px] text-slate-400 pt-0.5">Placed on ${date} • Age Verified: 21+ Confirmed</p>
            </div>
            <div class="text-right">
              <span class="text-base font-bold font-serif-brand text-white">$${Number(o.total).toFixed(2)}</span>
              <p class="text-[10px] text-slate-400">${o.paymentMethod || 'Cash on Delivery'}</p>
            </div>
          </div>

          <!-- Items list -->
          <div class="space-y-1.5 text-xs">
            ${o.items.map(item => `
              <div class="flex items-center justify-between text-slate-300">
                <span>• ${item.name} (${item.packType === 'carton' ? 'Carton' : 'Pack'}) × ${item.quantity}</span>
                <span class="font-mono-code">$${Number(item.lineTotal).toFixed(2)}</span>
              </div>
            `).join('')}
          </div>

          <!-- Tracking & Address -->
          <div class="pt-2 border-t border-white/5 flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-400 gap-2">
            <span>Destination: <strong class="text-slate-300">${o.shippingAddress?.street}, ${o.shippingAddress?.city}</strong></span>
            <span>Tracking ID: <strong class="text-amber-400 font-mono-code">${o.trackingNumber || 'TRK-BONDED-US'}</strong></span>
          </div>
        </div>
      `;
    });

    this.ordersListContainer.innerHTML = html;
  }

  // --- Admin Master Portal ---
  openAdminModal() {
    if (!store.user || store.user.role !== 'admin') {
      showToast('Admin privilege required.', 'error');
      return;
    }

    this.switchAdminTab('products');
    this.adminModal.classList.remove('hidden');
    this.renderAdminProductsTable();
    this.renderAdminBrandsTable();
    this.renderAdminOrders();
    this.loadCyberTelemetry();
  }

  switchAdminTab(tab) {
    const tabs = [this.adminTabProducts, this.adminTabBrands, this.adminTabOrders, this.adminTabCyber].filter(Boolean);
    const views = [this.adminViewProducts, this.adminViewBrands, this.adminViewOrders, this.adminViewCyber].filter(Boolean);

    tabs.forEach(t => t.className = 'admin-tab-btn px-4 py-2 rounded-xl font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 flex items-center gap-2');
    views.forEach(v => v.classList.add('hidden'));

    if (tab === 'products' && this.adminTabProducts) {
      this.adminTabProducts.className = 'admin-tab-btn px-4 py-2 rounded-xl font-bold bg-amber-500 text-black flex items-center gap-2';
      this.adminViewProducts?.classList.remove('hidden');
      this.renderAdminProductsTable();
    } else if (tab === 'brands' && this.adminTabBrands) {
      this.adminTabBrands.className = 'admin-tab-btn px-4 py-2 rounded-xl font-bold bg-amber-500 text-black flex items-center gap-2';
      this.adminViewBrands?.classList.remove('hidden');
      this.renderAdminBrandsTable();
    } else if (tab === 'orders' && this.adminTabOrders) {
      this.adminTabOrders.className = 'admin-tab-btn px-4 py-2 rounded-xl font-bold bg-amber-500 text-black flex items-center gap-2';
      this.adminViewOrders?.classList.remove('hidden');
      this.renderAdminOrders();
    } else if (tab === 'cyber' && this.adminTabCyber) {
      this.adminTabCyber.className = 'admin-tab-btn px-4 py-2 rounded-xl font-bold bg-amber-500 text-black flex items-center gap-2';
      this.adminViewCyber?.classList.remove('hidden');
      this.loadCyberTelemetry();
    }

    renderIcons();
  }

  async loadCyberTelemetry() {
    try {
      const res = await fetch('/api/admin/cybersecurity/telemetry', {
        headers: { 'Authorization': `Bearer ${store.token}` }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      this.renderCyberTelemetry(data);
    } catch (err) {
      console.warn('Cyber telemetry fetch notice:', err.message);
    }
  }

  renderCyberTelemetry(data) {
    const postureEl = document.getElementById('cyber-stat-posture');
    const modeEl = document.getElementById('cyber-stat-mode');
    const scoreEl = document.getElementById('cyber-stat-score');
    const scoreBar = document.getElementById('cyber-score-bar');
    const inspectedEl = document.getElementById('cyber-stat-inspected');
    const anomaliesEl = document.getElementById('cyber-stat-anomalies');
    const modeBtnText = document.getElementById('btn-cyber-toggle-mode-text');
    const auditTbody = document.getElementById('cyber-audit-table-body');

    const posture = data.posture || 'NORMAL';
    const score = Number(data.anomaly_score || 0);
    const isShadow = data.is_shadow_mode !== false;

    if (this.adminCyberPostureBadge) {
      this.adminCyberPostureBadge.textContent = posture;
      this.adminCyberPostureBadge.className = posture === 'NORMAL' ? 'text-emerald-400 font-bold' : (posture === 'ELEVATED' ? 'text-amber-400 font-bold' : 'text-red-400 font-bold');
    }

    if (postureEl) {
      postureEl.textContent = posture;
      postureEl.className = `text-xl font-black ${posture === 'NORMAL' ? 'text-emerald-400' : posture === 'ELEVATED' ? 'text-amber-400' : 'text-red-400'}`;
    }

    if (modeEl) {
      modeEl.textContent = isShadow ? 'SHADOW' : 'ACTIVE';
      modeEl.className = `text-[10px] px-2 py-0.5 rounded-full font-mono ${isShadow ? 'bg-slate-800 text-slate-300' : 'bg-red-900/60 text-red-300 font-bold'}`;
    }

    if (modeBtnText) {
      modeBtnText.textContent = isShadow ? 'Switch to Active' : 'Switch to Shadow';
    }

    if (scoreEl) scoreEl.textContent = score.toFixed(4);
    if (scoreBar) {
      const pct = Math.min(Math.round(score * 100), 100);
      scoreBar.style.width = `${Math.max(pct, 4)}%`;
      scoreBar.className = `h-1.5 rounded-full transition-all duration-300 ${score < 0.3 ? 'bg-emerald-500' : score < 0.5 ? 'bg-amber-500' : 'bg-red-500'}`;
    }

    if (inspectedEl && data.stats) inspectedEl.textContent = data.stats.total_inspected || 0;
    if (anomaliesEl && data.stats) anomaliesEl.textContent = `(${data.stats.total_anomalies || 0} anomalous)`;

    if (auditTbody) {
      const events = data.recent_events || [];
      if (events.length === 0) {
        auditTbody.innerHTML = `<tr><td colspan="7" class="p-4 text-center text-slate-500">No security events recorded yet</td></tr>`;
      } else {
        auditTbody.innerHTML = events.map(ev => {
          const timeStr = new Date(ev.timestamp * 1000).toLocaleTimeString();
          const scoreVal = Number(ev.anomaly_score || 0).toFixed(3);
          const isAnom = scoreVal >= (data.anomaly_threshold || 0.5);
          const actionColor = ev.decision === 'DROP' ? 'text-red-400' : ev.decision === 'THROTTLE' ? 'text-amber-400' : 'text-emerald-400';
          return `
            <tr class="hover:bg-white/5 transition-colors">
              <td class="p-2.5 text-slate-400">${timeStr}</td>
              <td class="p-2.5 font-bold text-slate-200">${escapeHtml(ev.client_ip || '127.0.0.1')}</td>
              <td class="p-2.5 text-amber-300 font-semibold">${escapeHtml(ev.method || 'GET')} ${escapeHtml(ev.endpoint || '/')}</td>
              <td class="p-2.5 ${isAnom ? 'text-red-400 font-bold' : 'text-slate-400'}">${scoreVal}</td>
              <td class="p-2.5"><span class="px-1.5 py-0.5 rounded text-[10px] ${ev.posture === 'NORMAL' ? 'bg-emerald-950 text-emerald-400' : 'bg-red-950 text-red-400'}">${escapeHtml(ev.posture || 'NORMAL')}</span></td>
              <td class="p-2.5 font-bold ${actionColor}">${escapeHtml(ev.decision || 'ALLOW')}</td>
              <td class="p-2.5 text-slate-400">${ev.processing_time_ms ? ev.processing_time_ms + 'ms' : '<1ms'}</td>
            </tr>
          `;
        }).join('');
      }
    }
    renderIcons();
  }

  async toggleCyberMode() {
    const modeEl = document.getElementById('cyber-stat-mode');
    const currentMode = modeEl?.textContent?.toLowerCase() || 'shadow';
    const targetMode = currentMode === 'shadow' ? 'active' : 'shadow';

    try {
      const res = await fetch('/api/admin/cybersecurity/mode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${store.token}`
        },
        body: JSON.stringify({ mode: targetMode })
      });
      const data = await res.json();
      showToast(`🛡️ CyberRNA Mode: ${data.operating_mode?.toUpperCase()}`, 'success');
      this.loadCyberTelemetry();
    } catch (err) {
      showToast('Failed to switch mode', 'error');
    }
  }

  async simulateCyberAttack(attackType) {
    showToast(`⚡ Simulating ${attackType} traffic burst...`, 'info');
    try {
      const res = await fetch('/api/admin/cybersecurity/simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${store.token}`
        },
        body: JSON.stringify({ attack_type: attackType, count: 12 })
      });
      const data = await res.json();
      showToast(`⚠️ Posture escalated to ${data.new_posture} (Score: ${data.anomaly_score})`, data.new_posture === 'NORMAL' ? 'success' : 'warning');
      this.loadCyberTelemetry();
    } catch (err) {
      showToast('Simulation failed', 'error');
    }
  }

  async resetCyberPosture() {
    try {
      const res = await fetch('/api/admin/cybersecurity/reset', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${store.token}` }
      });
      const data = await res.json();
      showToast(`✅ Defense posture reset to ${data.posture}`, 'success');
      this.loadCyberTelemetry();
    } catch (err) {
      showToast('Reset failed', 'error');
    }
  }

  updateAdminCounts() {
    if (this.adminProdCount) this.adminProdCount.textContent = store.products.length;
    if (this.adminBrandCount) this.adminBrandCount.textContent = store.brands.length;
  }

  renderAdminProductsTable() {
    const products = store.products;
    this.updateAdminCounts();

    if (!this.adminProductsTableBody) return;

    let html = '';
    products.forEach(p => {
      html += `
        <tr class="hover:bg-white/5 transition-colors">
          <td class="p-3 font-semibold text-white">
            ${p.name}
            ${p.isBestseller ? '<span class="ml-1 text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 font-bold uppercase">Bestseller</span>' : ''}
          </td>
          <td class="p-3 text-slate-300">${p.brandName}</td>
          <td class="p-3 text-amber-400">${p.type}</td>
          <td class="p-3 font-mono-code text-slate-400">${p.tar || '10mg'} / ${p.nicotine || '0.8mg'}</td>
          <td class="p-3 font-mono-code text-white">$${Number(p.price).toFixed(2)} / $${Number(p.cartonPrice || (p.price * 9.2)).toFixed(2)}</td>
          <td class="p-3 font-mono-code ${p.stock > 50 ? 'text-emerald-400' : 'text-amber-400'}">${p.stock}</td>
          <td class="p-3 text-right whitespace-nowrap">
            <button class="btn-admin-edit-prod text-amber-400 hover:text-amber-300 mr-2 p-1" data-id="${p.id}" title="Edit Product">
              <i data-lucide="edit-2" class="w-4 h-4 inline"></i>
            </button>
            <button class="btn-admin-del-prod text-red-400 hover:text-red-300 p-1" data-id="${p.id}" title="Delete Product">
              <i data-lucide="trash-2" class="w-4 h-4 inline"></i>
            </button>
          </td>
        </tr>
      `;
    });

    this.adminProductsTableBody.innerHTML = html;

    // Attach row events
    this.adminProductsTableBody.querySelectorAll('.btn-admin-edit-prod').forEach(btn => {
      btn.addEventListener('click', () => {
        const prod = products.find(p => p.id === btn.getAttribute('data-id'));
        if (prod) this.openProductFormModal(prod);
      });
    });

    this.adminProductsTableBody.querySelectorAll('.btn-admin-del-prod').forEach(btn => {
      btn.addEventListener('click', async () => {
        const prod = products.find(p => p.id === btn.getAttribute('data-id'));
        if (prod && confirm(`Delete "${prod.name}" permanently from catalog?`)) {
          try {
            await api.deleteProduct(prod.id);
            showToast(`Deleted ${prod.name}`);
            await this.loadInitialData();
            this.renderAdminProductsTable();
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      });
    });

    renderIcons();
  }

  renderAdminBrandsTable() {
    const brands = store.brands;
    this.updateAdminCounts();

    if (!this.adminBrandsTableBody) return;

    let html = '';
    brands.forEach(b => {
      html += `
        <tr class="hover:bg-white/5 transition-colors">
          <td class="p-3">
            <div class="flex items-center gap-2.5">
              <div class="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-serif-brand font-bold" style="background: linear-gradient(135deg, ${b.color}, ${b.accentColor});">
                ${b.name.substring(0, 1)}
              </div>
              <strong class="text-white">${b.name}</strong>
            </div>
          </td>
          <td class="p-3 text-slate-300">${b.origin} (${b.founded})</td>
          <td class="p-3 text-slate-400 italic">"${b.tagline || ''}"</td>
          <td class="p-3 font-mono-code text-amber-400 font-bold">${b.productCount || 0}</td>
          <td class="p-3 text-right whitespace-nowrap">
            <button class="btn-admin-edit-brand text-amber-400 hover:text-amber-300 mr-2 p-1" data-id="${b.id}" title="Edit Brand">
              <i data-lucide="edit-2" class="w-4 h-4 inline"></i>
            </button>
            <button class="btn-admin-del-brand text-red-400 hover:text-red-300 p-1" data-id="${b.id}" title="Delete Brand">
              <i data-lucide="trash-2" class="w-4 h-4 inline"></i>
            </button>
          </td>
        </tr>
      `;
    });

    this.adminBrandsTableBody.innerHTML = html;

    this.adminBrandsTableBody.querySelectorAll('.btn-admin-edit-brand').forEach(btn => {
      btn.addEventListener('click', () => {
        const brand = brands.find(b => b.id === btn.getAttribute('data-id'));
        if (brand) this.openBrandFormModal(brand);
      });
    });

    this.adminBrandsTableBody.querySelectorAll('.btn-admin-del-brand').forEach(btn => {
      btn.addEventListener('click', async () => {
        const brand = brands.find(b => b.id === btn.getAttribute('data-id'));
        if (brand && confirm(`Delete "${brand.name}" and all associated products?`)) {
          try {
            await api.deleteBrand(brand.id);
            showToast(`Deleted brand "${brand.name}".`);
            await this.loadInitialData();
            this.renderAdminBrandsTable();
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      });
    });

    renderIcons();
  }

  async renderAdminOrders() {
    if (!this.adminOrdersList) return;

    try {
      const orders = await api.getOrders();
      if (!orders.length) {
        this.adminOrdersList.innerHTML = `<p class="text-xs text-slate-400 py-6 text-center">No customer orders placed yet.</p>`;
        return;
      }

      let html = '';
      orders.forEach(o => {
        html += `
          <div class="glass-panel p-4 rounded-xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <span class="font-bold font-mono-code text-amber-400">${o.id}</span>
                <span class="text-slate-300 font-semibold">${o.customerName} (${o.userEmail})</span>
              </div>
              <p class="text-slate-400">${o.items.length} items • Total: <strong class="text-white">$${Number(o.total).toFixed(2)}</strong> • Shipping to: ${o.shippingAddress?.city}, ${o.shippingAddress?.state}</p>
            </div>

            <div class="flex items-center gap-2">
              <label class="text-[10px] uppercase text-slate-400 font-bold">Status:</label>
              <select class="order-status-select bg-[#090d14] border border-white/20 text-white rounded-lg px-2.5 py-1 text-xs focus:border-amber-500" data-order-id="${o.id}">
                <option value="Pending" ${o.status === 'Pending' ? 'selected' : ''}>Pending</option>
                <option value="Processing" ${o.status === 'Processing' ? 'selected' : ''}>Processing</option>
                <option value="Shipped" ${o.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
                <option value="Delivered" ${o.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
              </select>
            </div>
          </div>
        `;
      });

      this.adminOrdersList.innerHTML = html;

      // Attach change listeners for order status
      this.adminOrdersList.querySelectorAll('.order-status-select').forEach(sel => {
        sel.addEventListener('change', async (e) => {
          const orderId = sel.getAttribute('data-order-id');
          const newStatus = e.target.value;
          try {
            await api.updateOrderStatus(orderId, newStatus);
            showToast(`Order ${orderId} status updated to ${newStatus}`);
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

    } catch (err) {
      console.error(err);
    }
  }

  // --- Add/Edit Brand Form ---
  openBrandFormModal(brand = null) {
    if (brand) {
      this.brandFormTitle.textContent = `Edit Brand: ${brand.name}`;
      this.bfId.value = brand.id;
      this.bfName.value = brand.name;
      this.bfOrigin.value = brand.origin || '';
      this.bfFounded.value = brand.founded || '';
      this.bfTagline.value = brand.tagline || '';
      this.bfDescription.value = brand.description || '';
      this.bfColor.value = brand.color || '#d92626';
      this.bfAccent.value = brand.accentColor || '#7f1d1d';
      this.bfBadge.value = brand.badge || '';
    } else {
      this.brandFormTitle.textContent = 'Add New Cigarette Brand';
      this.brandForm.reset();
      this.bfId.value = '';
      this.bfColor.value = '#d92626';
      this.bfAccent.value = '#7f1d1d';
    }

    this.brandFormModal.classList.remove('hidden');
  }

  async handleBrandFormSubmit(e) {
    e.preventDefault();
    const id = this.bfId.value;
    const payload = {
      name: this.bfName.value.trim(),
      origin: this.bfOrigin.value.trim(),
      founded: Number(this.bfFounded.value),
      tagline: this.bfTagline.value.trim(),
      description: this.bfDescription.value.trim(),
      color: this.bfColor.value,
      accentColor: this.bfAccent.value,
      badge: this.bfBadge.value.trim()
    };

    try {
      if (id) {
        await api.updateBrand(id, payload);
        showToast(`Updated brand "${payload.name}" successfully!`);
      } else {
        await api.createBrand(payload);
        showToast(`Created brand "${payload.name}" successfully!`);
      }
      this.brandFormModal.classList.add('hidden');
      await this.loadInitialData();
      this.renderAdminBrandsTable();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // --- Add/Edit Product (Cigarette Type) Form ---
  openProductFormModal(prod = null) {
    this.populateBrandSelectors();

    if (prod) {
      this.productFormTitle.textContent = `Edit Cigarette: ${prod.name}`;
      this.pfId.value = prod.id;
      this.pfBrand.value = prod.brandId;
      this.pfName.value = prod.name;
      this.pfType.value = prod.type || 'Full Flavor';
      this.pfFormat.value = prod.format || 'King Size (84mm)';
      this.pfFilter.value = prod.filterType || 'Standard Cork Acetate';
      this.pfTar.value = prod.tar || '10 mg';
      this.pfNicotine.value = prod.nicotine || '0.8 mg';
      this.pfCo.value = prod.carbonMonoxide || '10 mg';
      this.pfPrice.value = prod.price || 13.99;
      this.pfCartonPrice.value = prod.cartonPrice || (prod.price * 9.2).toFixed(2);
      this.pfStock.value = prod.stock || 100;
      this.pfFlavor.value = prod.flavorProfile || '';
      this.pfBestseller.checked = !!prod.isBestseller;

      // Pack Theme & Colors
      if (this.pfBgStart) this.pfBgStart.value = prod.packTheme?.bgStart || '#b91c1c';
      if (this.pfBgEnd) this.pfBgEnd.value = prod.packTheme?.bgEnd || '#7f1d1d';
      if (this.pfBorder) this.pfBorder.value = prod.packTheme?.border || '#ef4444';
      if (this.pfBadgeText) this.pfBadgeText.value = prod.packTheme?.badge || prod.type || 'RED';
      if (this.pfTags) this.pfTags.value = Array.isArray(prod.tags) ? prod.tags.join(', ') : (prod.tags || '');
      if (this.pfRating) this.pfRating.value = prod.rating || 4.8;
      if (this.pfInStock) this.pfInStock.checked = prod.inStock !== false && prod.stock > 0;
    } else {
      this.productFormTitle.textContent = 'Add Cigarette Variety';
      this.productForm.reset();
      this.pfId.value = '';
      if (store.selectedBrandId !== 'all') {
        this.pfBrand.value = store.selectedBrandId;
      }
      this.pfFormat.value = 'King Size (84mm)';
      this.pfFilter.value = 'Standard Cork Acetate';
      this.pfTar.value = '10 mg';
      this.pfNicotine.value = '0.8 mg';
      this.pfCo.value = '10 mg';
      this.pfPrice.value = '13.99';
      this.pfCartonPrice.value = '129.99';
      this.pfStock.value = '250';
      if (this.pfBgStart) this.pfBgStart.value = '#b91c1c';
      if (this.pfBgEnd) this.pfBgEnd.value = '#7f1d1d';
      if (this.pfBorder) this.pfBorder.value = '#ef4444';
      if (this.pfBadgeText) this.pfBadgeText.value = 'RED';
      if (this.pfTags) this.pfTags.value = 'Full Flavor, King Size';
      if (this.pfRating) this.pfRating.value = '4.8';
      if (this.pfInStock) this.pfInStock.checked = true;
    }

    this.productFormModal.classList.remove('hidden');
  }

  async handleProductFormSubmit(e) {
    e.preventDefault();
    const id = this.pfId.value;
    const payload = {
      brandId: this.pfBrand.value,
      name: this.pfName.value.trim(),
      type: this.pfType.value,
      format: this.pfFormat.value.trim(),
      filterType: this.pfFilter.value.trim(),
      tar: this.pfTar.value.trim(),
      nicotine: this.pfNicotine.value.trim(),
      carbonMonoxide: this.pfCo.value.trim(),
      price: Number(this.pfPrice.value),
      cartonPrice: Number(this.pfCartonPrice.value),
      stock: Number(this.pfStock.value),
      inStock: this.pfInStock ? this.pfInStock.checked : (Number(this.pfStock.value) > 0),
      rating: this.pfRating ? Number(this.pfRating.value) : 4.8,
      tags: this.pfTags ? this.pfTags.value.split(',').map(t => t.trim()).filter(Boolean) : [],
      bgStart: this.pfBgStart ? this.pfBgStart.value : undefined,
      bgEnd: this.pfBgEnd ? this.pfBgEnd.value : undefined,
      borderColor: this.pfBorder ? this.pfBorder.value : undefined,
      badgeText: this.pfBadgeText ? this.pfBadgeText.value.trim() : undefined,
      flavorProfile: this.pfFlavor.value.trim(),
      isBestseller: this.pfBestseller.checked
    };

    try {
      if (id) {
        await api.updateProduct(id, payload);
        showToast(`Updated cigarette "${payload.name}" successfully!`);
      } else {
        await api.createProduct(payload);
        showToast(`Added cigarette "${payload.name}" to inventory!`);
      }
      this.productFormModal.classList.add('hidden');
      await this.loadInitialData();
      this.renderAdminProductsTable();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }
}

// Instantiate App when DOM is loaded
window.addEventListener('DOMContentLoaded', () => {
  window.smokeVault = new SmokeVaultApp();
});
