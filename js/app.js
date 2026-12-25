/* ==========================================================================
   FUJI ATELIER — Interactive Storefront Logic
   Vanilla ES6, accessible keyboard/focus handling, localStorage cart
   ========================================================================== */

(function () {
  'use strict';

  const DATA = window.FUJI_DATA;
  const FREE_SHIP_THRESHOLD = 3000000;
  const CART_KEY = 'fuji_atelier_cart_v1';

  const state = {
    category: 'all',
    search: '',
    sort: 'featured',
    cart: loadCart(),
    activeSim: 'provia',
    lastFocused: null
  };

  function formatVND(amount) {
    return amount.toLocaleString('vi-VN') + '₫';
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignore storage quota errors
    }
  }

  function findProduct(id) {
    return DATA.products.find((p) => p.id === id) || null;
  }

  function showToast(message) {
    const region = document.getElementById('toast-region');
    if (!region) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    region.appendChild(toast);
    window.setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      window.setTimeout(() => toast.remove(), 260);
    }, 2800);
  }

  /* ========================================================================
     Catalog Rendering & Filtering
     ======================================================================== */
  function getFilteredProducts() {
    const q = state.search.trim().toLowerCase();
    let list = DATA.products.filter((p) => {
      const matchCat = state.category === 'all' || p.category === state.category;
      if (!matchCat) return false;
      if (!q) return true;
      const haystack = `${p.name} ${p.shortSpec} ${p.description} ${DATA.categoryLabels[p.category]}`.toLowerCase();
      return haystack.includes(q);
    });

    if (state.sort === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (state.sort === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else if (state.sort === 'name-asc') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    } else {
      list = [...list].sort((a, b) => a.featured - b.featured);
    }

    return list;
  }

  function renderCatalog(animate = true) {
    const grid = document.getElementById('product-grid');
    const empty = document.getElementById('catalog-empty');
    const counter = document.getElementById('catalog-count');
    if (!grid || !empty || !counter) return;

    const list = getFilteredProducts();
    counter.textContent = `Hiển thị ${list.length} sản phẩm`;

    if (list.length === 0) {
      grid.innerHTML = '';
      empty.hidden = false;
      return;
    }

    empty.hidden = true;
    grid.innerHTML = list
      .map((p) => {
        const badgeClass =
          p.badgeTone === 'green' ? 'is-green' : p.badgeTone === 'brass' ? 'is-brass' : '';
        const oldPriceHtml = p.oldPrice
          ? `<span class="product-old-price">${formatVND(p.oldPrice)}</span>`
          : '';
        return `
        <article class="product-card" role="listitem">
          <div class="product-media" data-quick-view="${p.id}">
            <img src="${p.image}" alt="${p.name}" loading="lazy" width="800" height="600" />
            <span class="product-badge ${badgeClass}">${p.badge}</span>
            <button type="button" class="quick-view-pill" data-quick-view="${p.id}" aria-label="Xem nhanh ${p.name}">
              Xem nhanh
            </button>
          </div>
          <div class="product-body">
            <div class="product-meta-row">
              <span class="product-cat">${DATA.categoryLabels[p.category]}</span>
              <span class="product-stock ${p.lowStock ? 'is-low' : ''}">${p.stockText}</span>
            </div>
            <h3 class="product-title" data-quick-view="${p.id}">${p.name}</h3>
            <p class="product-spec-line">${p.shortSpec}</p>
            <div class="product-footer">
              <div class="product-price-wrap">
                <span class="product-price">${formatVND(p.price)}</span>
                ${oldPriceHtml}
              </div>
              <button type="button" class="add-btn" data-add-cart="${p.id}" aria-label="Thêm ${p.name} vào giỏ hàng">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Thêm giỏ
              </button>
            </div>
          </div>
        </article>`;
      })
      .join('');

    if (animate && window.FUJI_MOTION) {
      window.FUJI_MOTION.animateCards();
    }
    if (window.FUJI_MOTION) {
      window.setTimeout(() => window.FUJI_MOTION.refresh(), 120);
    }
  }

  function setCategory(cat, shouldScroll = false) {
    state.category = cat;
    document.querySelectorAll('.filter-tab').forEach((tab) => {
      const active = tab.dataset.category === cat;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    renderCatalog(true);
    if (shouldScroll) {
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ========================================================================
     Cart Logic & Drawer
     ======================================================================== */
  function addToCart(productId, variant) {
    const product = findProduct(productId);
    if (!product) return;
    const chosenVariant = variant || product.variants[0] || 'Tiêu chuẩn';
    const existing = state.cart.find(
      (item) => item.id === product.id && item.variant === chosenVariant
    );
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        variant: chosenVariant,
        qty: 1
      });
    }
    saveCart();
    renderCart();
    if (window.FUJI_MOTION) window.FUJI_MOTION.pulseCart();
    showToast(`Đã thêm “${product.name}” (${chosenVariant}) vào giỏ hàng`);
  }

  function updateQty(index, delta) {
    if (!state.cart[index]) return;
    state.cart[index].qty += delta;
    if (state.cart[index].qty <= 0) {
      state.cart.splice(index, 1);
    }
    saveCart();
    renderCart();
  }

  function removeItem(index) {
    if (!state.cart[index]) return;
    const removed = state.cart.splice(index, 1)[0];
    saveCart();
    renderCart();
    showToast(`Đã xóa “${removed.name}” khỏi giỏ hàng`);
  }

  function getCartTotals() {
    return state.cart.reduce(
      (acc, item) => {
        acc.count += item.qty;
        acc.subtotal += item.price * item.qty;
        return acc;
      },
      { count: 0, subtotal: 0 }
    );
  }

  function renderCart() {
    const { count, subtotal } = getCartTotals();
    const badge = document.getElementById('cart-count');
    const summary = document.getElementById('cart-items-summary');
    const body = document.getElementById('cart-body');
    const footer = document.getElementById('cart-footer');
    const subtotalEl = document.getElementById('cart-subtotal');
    const shipMsg = document.getElementById('shipping-message');
    const shipFill = document.getElementById('shipping-fill');

    if (badge) {
      badge.textContent = String(count);
      badge.setAttribute('aria-label', `${count} sản phẩm trong giỏ hàng`);
    }
    if (summary) summary.textContent = `${count} sản phẩm`;
    if (!body || !footer) return;

    if (state.cart.length === 0) {
      footer.hidden = true;
      body.innerHTML = `
        <div class="cart-empty">
          <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">
            <path d="M6 8h12l1.2 12.2a1 1 0 0 1-1 1.1H5.8a1 1 0 0 1-1-1.1L6 8Z" />
            <path d="M9 8V6a3 3 0 1 1 6 0v2" />
          </svg>
          <h3>Giỏ hàng đang trống</h3>
          <p>Khám phá máy ảnh Fujifilm, ống kính XF và túi da thủ công để bắt đầu bộ sưu tập của bạn.</p>
          <button type="button" class="btn btn-dark" id="cart-browse-btn">Xem sản phẩm</button>
        </div>`;
      document.getElementById('cart-browse-btn')?.addEventListener('click', () => {
        closeCart();
        document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
      });
      return;
    }

    footer.hidden = false;
    body.innerHTML = state.cart
      .map(
        (item, idx) => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}" class="cart-item-img" />
        <div class="cart-item-info">
          <p class="cart-item-title">${item.name}</p>
          <p class="cart-item-variant">${item.variant}</p>
          <div class="cart-item-row">
            <div class="qty-control" aria-label="Số lượng ${item.name}">
              <button type="button" data-qty-idx="${idx}" data-qty-delta="-1" aria-label="Giảm số lượng">−</button>
              <span>${item.qty}</span>
              <button type="button" data-qty-idx="${idx}" data-qty-delta="1" aria-label="Tăng số lượng">+</button>
            </div>
            <strong class="mono">${formatVND(item.price * item.qty)}</strong>
          </div>
          <div>
            <button type="button" class="cart-remove-btn" data-remove-idx="${idx}">Xóa</button>
          </div>
        </div>
      </div>`
      )
      .join('');

    if (subtotalEl) subtotalEl.textContent = formatVND(subtotal);
    const ratio = Math.min(100, Math.round((subtotal / FREE_SHIP_THRESHOLD) * 100));
    if (shipFill) shipFill.style.width = `${ratio}%`;
    if (shipMsg) {
      if (subtotal >= FREE_SHIP_THRESHOLD) {
        shipMsg.innerHTML = 'Bạn đã được <strong>miễn phí giao hàng toàn quốc</strong>!';
      } else {
        shipMsg.textContent = `Mua thêm ${formatVND(FREE_SHIP_THRESHOLD - subtotal)} để miễn phí vận chuyển.`;
      }
    }
  }

  /* ========================================================================
     Overlays Management (Accessible Focus & Escape)
     ======================================================================== */
  function openCart() {
    state.lastFocused = document.activeElement;
    const drawer = document.getElementById('cart-drawer');
    const backdrop = document.getElementById('cart-backdrop');
    const btn = document.getElementById('cart-open-btn');
    if (!drawer || !backdrop) return;
    backdrop.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    btn?.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => {
      backdrop.classList.add('is-open');
      drawer.classList.add('is-open');
      document.getElementById('cart-close-btn')?.focus();
    });
  }

  function closeCart() {
    const drawer = document.getElementById('cart-drawer');
    const backdrop = document.getElementById('cart-backdrop');
    const btn = document.getElementById('cart-open-btn');
    if (!drawer || !backdrop) return;
    backdrop.classList.remove('is-open');
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    btn?.setAttribute('aria-expanded', 'false');
    window.setTimeout(() => {
      backdrop.hidden = true;
      state.lastFocused?.focus?.();
    }, 280);
  }

  function openMobileMenu() {
    state.lastFocused = document.activeElement;
    const drawer = document.getElementById('mobile-drawer');
    const backdrop = document.getElementById('mobile-drawer-backdrop');
    const btn = document.getElementById('mobile-menu-btn');
    if (!drawer || !backdrop) return;
    backdrop.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    btn?.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => {
      backdrop.classList.add('is-open');
      drawer.classList.add('is-open');
      document.getElementById('mobile-menu-close')?.focus();
    });
  }

  function closeMobileMenu() {
    const drawer = document.getElementById('mobile-drawer');
    const backdrop = document.getElementById('mobile-drawer-backdrop');
    const btn = document.getElementById('mobile-menu-btn');
    if (!drawer || !backdrop) return;
    backdrop.classList.remove('is-open');
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    btn?.setAttribute('aria-expanded', 'false');
    window.setTimeout(() => {
      backdrop.hidden = true;
    }, 280);
  }

  function openProductModal(productId) {
    const p = findProduct(productId);
    if (!p) return;
    state.lastFocused = document.activeElement;
    const modal = document.getElementById('product-modal');
    const backdrop = document.getElementById('product-modal-backdrop');
    const content = document.getElementById('product-modal-content');
    if (!modal || !backdrop || !content) return;

    let selectedVariant = p.variants[0] || 'Tiêu chuẩn';

    const specsHtml = Object.entries(p.specs)
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
      .join('');

    const variantsHtml = p.variants
      .map(
        (v, idx) =>
          `<button type="button" class="variant-pill ${idx === 0 ? 'is-selected' : ''}" data-variant="${v}">${v}</button>`
      )
      .join('');

    content.innerHTML = `
      <div class="modal-grid">
        <div class="modal-media">
          <img src="${p.image}" alt="${p.name}" />
        </div>
        <div class="modal-details">
          <span class="mono-label section-kicker">${DATA.categoryLabels[p.category]} · ${p.stockText}</span>
          <h2 id="modal-product-title" class="modal-title">${p.name}</h2>
          <p class="modal-price">${formatVND(p.price)}</p>
          <p class="modal-desc">${p.description}</p>
          <div class="variant-group">
            <span class="mono-label">Phiên bản / Tùy chọn</span>
            <div class="variant-options">${variantsHtml}</div>
          </div>
          <dl class="specs-table">${specsHtml}</dl>
          <button type="button" class="btn btn-brass btn-full" id="modal-add-btn">
            Thêm vào giỏ hàng — ${formatVND(p.price)}
          </button>
        </div>
      </div>`;

    content.querySelectorAll('.variant-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        selectedVariant = pill.dataset.variant;
        content.querySelectorAll('.variant-pill').forEach((el) => el.classList.remove('is-selected'));
        pill.classList.add('is-selected');
      });
    });

    document.getElementById('modal-add-btn')?.addEventListener('click', () => {
      addToCart(p.id, selectedVariant);
      closeProductModal();
      openCart();
    });

    backdrop.hidden = false;
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => {
      backdrop.classList.add('is-open');
      modal.classList.add('is-open');
      document.getElementById('modal-close-btn')?.focus();
    });
  }

  function closeProductModal() {
    const modal = document.getElementById('product-modal');
    const backdrop = document.getElementById('product-modal-backdrop');
    if (!modal || !backdrop || modal.hidden) return;
    backdrop.classList.remove('is-open');
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    window.setTimeout(() => {
      modal.hidden = true;
      backdrop.hidden = true;
      state.lastFocused?.focus?.();
    }, 240);
  }

  function openCheckout() {
    closeCart();
    const modal = document.getElementById('checkout-modal');
    const backdrop = document.getElementById('checkout-backdrop');
    const form = document.getElementById('checkout-form');
    const success = document.getElementById('checkout-success');
    const summaryBox = document.getElementById('checkout-summary-box');
    if (!modal || !backdrop || !form || !success || !summaryBox) return;

    const { count, subtotal } = getCartTotals();
    summaryBox.innerHTML = `
      <div><strong>Tổng cộng (${count} sản phẩm):</strong> <span class="mono">${formatVND(subtotal)}</span></div>
      <div>Phí giao hàng: <strong>${subtotal >= FREE_SHIP_THRESHOLD ? 'Miễn phí' : '45.000₫'}</strong></div>`;

    form.hidden = false;
    success.hidden = true;
    backdrop.hidden = false;
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => {
      backdrop.classList.add('is-open');
      modal.classList.add('is-open');
      document.getElementById('co-name')?.focus();
    });
  }

  function closeCheckout() {
    const modal = document.getElementById('checkout-modal');
    const backdrop = document.getElementById('checkout-backdrop');
    if (!modal || !backdrop || modal.hidden) return;
    backdrop.classList.remove('is-open');
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    window.setTimeout(() => {
      modal.hidden = true;
      backdrop.hidden = true;
    }, 240);
  }

  /* ========================================================================
     Film Simulation Dial
     ======================================================================== */
  function initFilmSimulations() {
    const container = document.querySelector('.sim-controls');
    const img = document.getElementById('film-sample-img');
    const grain = document.getElementById('film-grain-overlay');
    const hudMode = document.getElementById('film-hud-mode');
    const code = document.getElementById('sim-code');
    const desc = document.getElementById('sim-description');
    const contrast = document.getElementById('sim-contrast');
    const sat = document.getElementById('sim-sat');
    const grainLbl = document.getElementById('sim-grain');
    const wb = document.getElementById('sim-wb');
    if (!container || !img) return;

    container.innerHTML = DATA.filmSimulations
      .map(
        (s, idx) => `
      <button type="button" role="tab" class="sim-btn ${idx === 0 ? 'is-active' : ''}" aria-selected="${idx === 0}" data-sim-id="${s.id}">
        <span class="sim-swatch" style="background:${s.swatch}" aria-hidden="true"></span>
        ${s.name}
      </button>`
      )
      .join('');

    function applySim(id) {
      const sim = DATA.filmSimulations.find((s) => s.id === id) || DATA.filmSimulations[0];
      state.activeSim = sim.id;
      img.style.filter = sim.filter;
      if (grain) grain.style.opacity = String(sim.grain);
      if (hudMode) hudMode.textContent = `${sim.name} / ${sim.code.split('/')[0].trim()}`;
      if (code) code.textContent = sim.code;
      if (desc) desc.textContent = sim.description;
      if (contrast) contrast.textContent = sim.contrast;
      if (sat) sat.textContent = sim.sat;
      if (grainLbl) grainLbl.textContent = sim.grainLabel;
      if (wb) wb.textContent = sim.wb;

      container.querySelectorAll('.sim-btn').forEach((btn) => {
        const active = btn.dataset.simId === sim.id;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }

    container.addEventListener('click', (e) => {
      const btn = e.target.closest('.sim-btn');
      if (btn) applySim(btn.dataset.simId);
    });

    document.querySelectorAll('.sample-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        img.src = pill.dataset.sample;
        document.querySelectorAll('.sample-pill').forEach((el) => el.classList.remove('is-active'));
        pill.classList.add('is-active');
      });
    });

    applySim('provia');
  }

  /* ========================================================================
     Form Validation
     ======================================================================== */
  function initForms() {
    const bookingForm = document.getElementById('booking-form');
    if (bookingForm) {
      bookingForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('booking-name');
        const phone = document.getElementById('booking-phone');
        const nameErr = document.getElementById('booking-name-error');
        const phoneErr = document.getElementById('booking-phone-error');
        const success = document.getElementById('booking-success');

        let valid = true;
        nameErr.textContent = '';
        phoneErr.textContent = '';

        if (!name.value.trim() || name.value.trim().length < 2) {
          nameErr.textContent = 'Vui lòng nhập họ và tên.';
          valid = false;
        }
        const cleanedPhone = phone.value.replace(/\D/g, '');
        if (cleanedPhone.length < 9 || cleanedPhone.length > 12) {
          phoneErr.textContent = 'Vui lòng nhập số điện thoại hợp lệ (9–12 số).';
          valid = false;
        }

        if (!valid) return;
        const branchText = document.getElementById('booking-branch').selectedOptions[0].textContent;
        success.hidden = false;
        success.textContent = `Cảm ơn ${name.value.trim()}! Fuji Atelier đã ghi nhận lịch hẹn tại ${branchText} và sẽ gọi xác nhận qua số ${phone.value.trim()}.`;
        bookingForm.reset();
        showToast('Đặt lịch cầm thử thành công!');
      });
    }

    const checkoutForm = document.getElementById('checkout-form');
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('co-name');
        const phone = document.getElementById('co-phone');
        const address = document.getElementById('co-address');
        const nameErr = document.getElementById('co-name-error');
        const phoneErr = document.getElementById('co-phone-error');
        const addrErr = document.getElementById('co-address-error');

        let valid = true;
        nameErr.textContent = '';
        phoneErr.textContent = '';
        addrErr.textContent = '';

        if (!name.value.trim()) {
          nameErr.textContent = 'Nhập tên người nhận.';
          valid = false;
        }
        if (phone.value.replace(/\D/g, '').length < 9) {
          phoneErr.textContent = 'Nhập số điện thoại hợp lệ.';
          valid = false;
        }
        if (!address.value.trim() || address.value.trim().length < 6) {
          addrErr.textContent = 'Nhập địa chỉ giao hàng chi tiết.';
          valid = false;
        }
        if (!valid) return;

        const orderCode = 'FA-' + Math.floor(100000 + Math.random() * 900000);
        document.getElementById('checkout-order-code').textContent = `Mã đơn hàng: ${orderCode}`;
        checkoutForm.hidden = true;
        document.getElementById('checkout-success').hidden = false;

        state.cart = [];
        saveCart();
        renderCart();
        checkoutForm.reset();
      });
    }
  }

  /* ========================================================================
     Event Wiring
     ======================================================================== */
  function initEvents() {
    // Filter tabs
    document.querySelectorAll('.filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => setCategory(tab.dataset.category));
    });

    // Nav & Bento shortcuts
    document.querySelectorAll('[data-nav-category]').forEach((link) => {
      link.addEventListener('click', () => {
        closeMobileMenu();
        setCategory(link.dataset.navCategory, true);
      });
    });

    document.querySelectorAll('[data-jump-category]').forEach((btn) => {
      btn.addEventListener('click', () => setCategory(btn.dataset.jumpCategory, true));
    });

    // Search (debounced 150ms)
    const searchInput = document.getElementById('catalog-search');
    let searchTimer;
    searchInput?.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        state.search = searchInput.value;
        renderCatalog(false);
      }, 150);
    });

    document.getElementById('search-jump-btn')?.addEventListener('click', () => {
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => searchInput?.focus(), 420);
    });

    // Sort
    document.getElementById('catalog-sort')?.addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderCatalog(true);
    });

    // Reset empty state
    document.getElementById('reset-filters-btn')?.addEventListener('click', () => {
      state.search = '';
      state.sort = 'featured';
      if (searchInput) searchInput.value = '';
      const sortEl = document.getElementById('catalog-sort');
      if (sortEl) sortEl.value = 'featured';
      setCategory('all');
    });

    // Delegated quick-view & add-to-cart clicks
    document.addEventListener('click', (e) => {
      const addBtn = e.target.closest('[data-add-cart]');
      if (addBtn) {
        addToCart(addBtn.dataset.addCart);
        return;
      }

      const qv = e.target.closest('[data-quick-view]');
      if (qv) {
        openProductModal(qv.dataset.quickView);
        return;
      }

      const qtyBtn = e.target.closest('[data-qty-idx]');
      if (qtyBtn) {
        updateQty(Number(qtyBtn.dataset.qtyIdx), Number(qtyBtn.dataset.qtyDelta));
        return;
      }

      const rmBtn = e.target.closest('[data-remove-idx]');
      if (rmBtn) {
        removeItem(Number(rmBtn.dataset.removeIdx));
      }
    });

    // Drawers & Modals
    document.getElementById('cart-open-btn')?.addEventListener('click', openCart);
    document.getElementById('cart-close-btn')?.addEventListener('click', closeCart);
    document.getElementById('cart-backdrop')?.addEventListener('click', closeCart);

    document.getElementById('mobile-menu-btn')?.addEventListener('click', openMobileMenu);
    document.getElementById('mobile-menu-close')?.addEventListener('click', closeMobileMenu);
    document.getElementById('mobile-drawer-backdrop')?.addEventListener('click', closeMobileMenu);

    document.getElementById('modal-close-btn')?.addEventListener('click', closeProductModal);
    document.getElementById('product-modal-backdrop')?.addEventListener('click', closeProductModal);

    document.getElementById('open-checkout-btn')?.addEventListener('click', openCheckout);
    document.getElementById('checkout-close-btn')?.addEventListener('click', closeCheckout);
    document.getElementById('checkout-backdrop')?.addEventListener('click', closeCheckout);
    document.getElementById('checkout-done-btn')?.addEventListener('click', closeCheckout);

    // Global Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeProductModal();
        closeCheckout();
        closeCart();
        closeMobileMenu();
      }
    });
  }

  function init() {
    renderCatalog(false);
    renderCart();
    initFilmSimulations();
    initForms();
    initEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
