# SmokeVault — Fine Tobacconist & Cigarette E-Commerce Platform

A fully functional, luxury e-commerce web platform for selling authentic cigarettes and fine tobaccos, complete with role-based authentication, real-time inventory management for administrators, multi-tier brand filtering, and custom sorting for customers.

---

## 🌟 Key Features

### 1. Customer Post-Login Experience & Dashboard
- **Personalized Dashboard**: Greets authenticated users, displays loyalty standing (*Connoisseur Member*), and provides quick access to past orders and tracking.
- **Interactive Brand Explorer Ribbon**: Visual house badges for top brands (**Marlboro**, **Camel**, **Lucky Strike**, **Natural American Spirit**, **Dunhill**, **Parliament**, **Newport**, **Sobranie**).
- **Brand Spotlight**: Clicking any brand brings up its history, tobacco leaf blending philosophy, origin, and instantly filters the catalog down to that brand's specific cigarette varieties.
- **Dynamic Sorting & Filtering**:
  - **Filter by House/Brand**: One-click pills or dropdown selector.
  - **Filter by Cigarette Type**: Full Flavor, Light / Smooth, Menthol & Capsule Crush, Ultra Light, 100% Additive-Free & Organic, Recessed Filter, Slims / Charcoal, Luxury & Artisanal.
  - **Sort Options**:
    - Brand (A → Z and Z → A)
    - Price (Low to High and High to Low)
    - Strength / Tar Yield (Strong to Mild and Mild to Strong)
    - Customer Rating
    - Bestsellers & Featured
  - **Real-Time Live Search**: Searches name, blend notes, and specifications instantly.

### 2. High-Fidelity 3D Cigarette Pack Presentation
- Dynamic 3D pack perspective mockups styled according to each house's iconic identity (Marlboro red/gold chevron, Camel sand/pyramid, Lucky Strike toasted red bullseye, Sobranie 24k gold foil, etc.).
- **Laboratory Assay Specs**: Tar yield (mg), Nicotine content (mg), Carbon Monoxide (mg), and filter architecture (Recessed, Ice Click Capsule, Charcoal Core, Unbleached Cellulose).
- **Pack vs. Carton Toggle**: Customers can select between single 20-stick packs or 10-pack cartons with built-in bundle discounts.
- **Blend Details Modal (Quick View)**: Detailed deep dive into leaf curation, format dimensions, and tasting notes.

### 3. Administrator Master Inventory Portal
- **Brand Management**:
  - Add new tobacco houses/brands (Name, Origin, Founded Year, Tagline, Tobacco Philosophy, Brand Colors, Badges).
  - Edit existing brands in real-time.
  - Delete brands (with cascading safety checks).
- **Cigarette Variety & Type Management**:
  - Add new cigarette varieties with full specifications (Brand, Name, Category Type, Format, Filter type, Tar/Nicotine/CO assays, Single Pack & Carton pricing, Inventory stock, Bestseller flag).
  - Edit existing products directly from the admin table or via inline edit buttons on cards.
  - Delete products with immediate catalog sync.
- **Order Fulfillment & Dispatch**:
  - View all customer orders.
  - Update dispatch statuses in real time (`Pending` ➔ `Processing` ➔ `Shipped` ➔ `Delivered`).
- **Database Reset**: One-click restore to pristine default seed data.

### 4. Legal Compliance & E-Commerce Flow
- **21+ Legal Age Verification Gate**: Enforces adult age certification before entering the store.
- **Slide-out Cart Drawer**: Quantity increments, pack/carton indicators, 8% Tobacco Excise calculation, and free courier shipping on orders over $100.
- **Age-Verified Checkout**: Mandatory adult certification checkbox, delivery address form, and payment selection (Cash on Delivery with 21+ ID check, or simulated card).
- **Order Tracking & Receipts**: Instant order ID and tracking number generation.

---

## 🔑 Demo Credentials & Instant 1-Click Login

The website features **1-Click Test Login Buttons** right on the top bar and sign-in modal for quick testing:

| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@smokevault.com` | `admin123` | Full access to add, edit, delete brands & cigarette types, update stock, and manage orders |
| **Customer** | `customer@smokevault.com` | `demo123` | Browse brands, sort cigarette types, add to cart, and complete orders |

---

## 🚀 Running the Project

The server is currently running live at:
```
http://localhost:3000
```

To run manually or restart at any time:
```bash
cd smoke-vault
npm start
```

For development auto-reload:
```bash
npm run dev
```

---

## 🧪 Automated Testing
Run the automated test suite verifying all database operations, brand filtering, sorting logic, and order creation:
```bash
cd smoke-vault
node tests/test_api.js
```
