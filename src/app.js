const runway     = document.querySelector('runway-section');
const panel      = document.getElementById('lookPanel');
const lookName   = document.getElementById('lookName');
const lookPieces = document.getElementById('lookPieces');
const bagToggle  = document.getElementById('bagToggle');
const bagDrawer  = document.getElementById('bagDrawer');
const bagOverlay = document.getElementById('bagOverlay');
const bagClose   = document.getElementById('bagClose');
const bagItems   = document.getElementById('bagItems');
const bagFooter  = document.getElementById('bagFooter');
const bagCount   = document.getElementById('bagCount');
const bagTotal   = document.getElementById('bagTotal');
const dots       = document.querySelectorAll('.runway-dot');

const siteData = JSON.parse(runway.dataset.models);
let bag = [];

// ── Wishlist (localStorage) ─────────────────
let wishlist = [];
try { wishlist = JSON.parse(localStorage.getItem('vitrine-wishlist') || '[]'); } catch {}
function saveWishlist() {
  try { localStorage.setItem('vitrine-wishlist', JSON.stringify(wishlist)); } catch {}
}
function isWished(modelId, pieceIdx) {
  return wishlist.some(w => w.modelId === modelId && w.pieceIdx === pieceIdx);
}
function toggleWish(modelId, pieceIdx) {
  const idx = wishlist.findIndex(w => w.modelId === modelId && w.pieceIdx === pieceIdx);
  if (idx >= 0) wishlist.splice(idx, 1);
  else wishlist.push({ modelId, pieceIdx });
  saveWishlist();
}

function formatPrice(v) {
  return 'R$ ' + v.toFixed(2).replace('.', ',');
}

// ── Search ──────────────────────────────────
const searchToggle  = document.getElementById('searchToggle');
const searchOverlay = document.getElementById('searchOverlay');
const searchInput   = document.getElementById('searchInput');
const searchClose   = document.getElementById('searchClose');
const searchFilters = document.getElementById('searchFilters');
const searchResults = document.getElementById('searchResults');
let searchCat = 'all';

searchToggle.addEventListener('click', () => {
  searchOverlay.classList.add('open');
  setTimeout(() => searchInput.focus(), 100);
  renderSearch();
});
searchClose.addEventListener('click', () => {
  searchOverlay.classList.remove('open');
  searchInput.value = '';
});

searchFilters.addEventListener('click', (e) => {
  const chip = e.target.closest('.search-chip');
  if (!chip) return;
  searchFilters.querySelectorAll('.search-chip').forEach(c => c.classList.remove('active'));
  chip.classList.add('active');
  searchCat = chip.dataset.cat;
  renderSearch();
});

searchInput.addEventListener('input', () => renderSearch());

function renderSearch() {
  const q = searchInput.value.toLowerCase().trim();
  let results = [];
  siteData.forEach((model, mi) => {
    model.pieces.forEach((piece, pi) => {
      if (searchCat !== 'all' && piece.category !== searchCat) return;
      if (q && !piece.name.toLowerCase().includes(q) && !piece.category.toLowerCase().includes(q)) return;
      results.push({ piece, model, mi, pi });
    });
  });

  if (results.length === 0) {
    searchResults.innerHTML = '<p class="search-empty">Nenhum resultado encontrado.</p>';
    return;
  }

  searchResults.innerHTML = '';
  results.forEach(({ piece, model, mi, pi }) => {
    const el = document.createElement('div');
    el.className = 'search-result';
    const [px, py] = piece.pin;
    el.innerHTML = `
      <div class="search-result-thumb">
        <img src="${model.image}" alt="${piece.name}" style="object-fit:cover;object-position:${px*100}% ${py*100}%;transform:scale(2);">
      </div>
      <div class="search-result-info">
        <div class="search-result-name">${piece.name}</div>
        <div class="search-result-meta">${model.name} · ${piece.category}</div>
      </div>
      <span class="search-result-price">${formatPrice(piece.price)}</span>
    `;
    el.addEventListener('click', () => {
      searchOverlay.classList.remove('open');
      searchInput.value = '';
      runway.goTo(mi);
      setTimeout(() => highlightPiece(pi), 300);
    });
    searchResults.appendChild(el);
  });
}

// ── Theme Toggle ────────────────────────────
const themeToggle = document.getElementById('themeToggle');
let isDark = true;
try { isDark = localStorage.getItem('vitrine-theme') !== 'light'; } catch {}
if (!isDark) document.documentElement.classList.add('light');
themeToggle.textContent = isDark ? '☾' : '☀';

themeToggle.addEventListener('click', () => {
  isDark = !isDark;
  document.documentElement.classList.toggle('light', !isDark);
  themeToggle.textContent = isDark ? '☾' : '☀';
  try { localStorage.setItem('vitrine-theme', isDark ? 'dark' : 'light'); } catch {}
});

// ── Loading Screen ──────────────────────────
const loadingScreen = document.getElementById('loadingScreen');
window.addEventListener('load', () => {
  setTimeout(() => {
    loadingScreen.classList.add('fade-out');
    startEntryAnimations();
    loadingScreen.addEventListener('transitionend', () => {
      loadingScreen.remove();
    }, { once: true });
  }, 1200);
});

// ── Entry Animations (stagger) ──────────────
function startEntryAnimations() {
  const els = document.querySelectorAll('.anim-hidden');
  els.forEach((el, i) => {
    setTimeout(() => {
      el.classList.add('anim-in');
    }, i * 120);
  });
}

// ── Dots Navigation ──────────────────────────
dots.forEach(dot => {
  dot.addEventListener('click', () => {
    runway.goTo(parseInt(dot.dataset.index, 10));
  });
});

function updateDots(idx) {
  dots.forEach((d, i) => d.classList.toggle('active', i === idx));
}

// ── Model Change → Update Panel ──────────────
runway.addEventListener('model-change', (e) => {
  const model = siteData[e.detail.index];
  if (!model) return;
  updatePanel(model, e.detail.index);
  updateDots(e.detail.index);
});

function updatePanel(model, modelIdx) {
  lookName.textContent = model.name;
  lookPieces.innerHTML = '';

  model.pieces.forEach((piece, i) => {
    const card = document.createElement('div');
    card.className = 'piece-card';

    const thumbStyle = buildThumbStyle(piece, model.image);

    const wished = isWished(model.id, i);
    card.innerHTML = `
      <div class="piece-thumb">
        <img src="${model.image}" alt="${piece.name}" style="${thumbStyle}" draggable="false">
      </div>
      <div class="piece-info">
        <div class="piece-name">${piece.name}</div>
        <div class="piece-price">${formatPrice(piece.price)}</div>
      </div>
      <div class="piece-actions">
        <button class="piece-wish${wished ? ' active' : ''}" data-model="${model.id}" data-piece="${i}" title="Favoritar">&#9829;</button>
        <button class="piece-add" data-model="${model.id}" data-piece="${i}" title="Adicionar à sacola">+</button>
      </div>
    `;
    lookPieces.appendChild(card);
  });
}

function buildThumbStyle(piece) {
  const [px, py] = piece.pin;
  const ox = px * 100;
  const oy = py * 100;
  return `object-fit: cover; object-position: ${ox}% ${oy}%; transform: scale(2.2);`;
}

// ── Pin Interactions ─────────────────────────
runway.addEventListener('pointerenter', (e) => {
  const pin = e.target.closest('.pin');
  if (!pin) return;
  showTooltip(pin);
}, true);

runway.addEventListener('pointerleave', (e) => {
  const pin = e.target.closest('.pin');
  if (!pin) return;
  hideTooltip(pin);
}, true);

runway.addEventListener('click', (e) => {
  const pin = e.target.closest('.pin');
  if (!pin) return;
  e.stopPropagation();

  const model = pin.closest('.runway-model');
  const modelIdx = parseInt(model.dataset.index, 10);
  const pieceIdx = parseInt(pin.dataset.piece, 10);
  const data = siteData[modelIdx];
  if (!data) return;

  updatePanel(data, modelIdx);
  highlightPiece(pieceIdx);
});

function showTooltip(pin) {
  if (pin.querySelector('.pin-tooltip')) return;
  const model = pin.closest('.runway-model');
  const modelIdx = parseInt(model.dataset.index, 10);
  const pieceIdx = parseInt(pin.dataset.piece, 10);
  const piece = siteData[modelIdx]?.pieces[pieceIdx];
  if (!piece) return;

  const tip = document.createElement('div');
  tip.className = 'pin-tooltip';
  tip.innerHTML = `<span class="tooltip-name">${piece.name}</span><span class="tooltip-price">${formatPrice(piece.price)}</span>`;
  pin.appendChild(tip);
  requestAnimationFrame(() => tip.style.opacity = '1');
}

function hideTooltip(pin) {
  const tip = pin.querySelector('.pin-tooltip');
  if (tip) tip.remove();
}

function highlightPiece(idx) {
  const cards = lookPieces.querySelectorAll('.piece-card');
  cards.forEach((c, i) => {
    c.style.background = i === idx ? 'rgba(201,168,76,.06)' : '';
  });
}

// ── Product Detail Overlay ───────────────────
const productOverlay  = document.getElementById('productOverlay');
const productClose    = document.getElementById('productClose');
const productImage    = document.getElementById('productImage');
const productCategory = document.getElementById('productCategory');
const productName     = document.getElementById('productName');
const productPrice    = document.getElementById('productPrice');
const productSizes    = document.getElementById('productSizes');
const productAddBtn   = document.getElementById('productAddBtn');

const defaultSizes = ['P', 'M', 'G', 'GG'];
const shoeSizes    = ['38', '39', '40', '41', '42', '43'];
let currentProduct = null;

function openProduct(piece, modelImage, modelId) {
  currentProduct = { piece, modelId };
  productImage.innerHTML = `<img src="${modelImage}" alt="${piece.name}" style="object-position: ${piece.pin[0]*100}% ${piece.pin[1]*100}%;">`;
  productCategory.textContent = piece.category;
  productName.textContent = piece.name;
  productPrice.textContent = formatPrice(piece.price);

  const sizes = piece.category === 'Sneakers' ? shoeSizes : defaultSizes;
  productSizes.innerHTML = '';
  sizes.forEach((s, i) => {
    const btn = document.createElement('button');
    btn.className = 'product-size-btn' + (i === 1 ? ' active' : '');
    btn.textContent = s;
    btn.addEventListener('click', () => {
      productSizes.querySelectorAll('.product-size-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
    productSizes.appendChild(btn);
  });

  productOverlay.classList.add('open');
}

productClose.addEventListener('click', () => productOverlay.classList.remove('open'));
productOverlay.addEventListener('click', (e) => {
  if (e.target === productOverlay) productOverlay.classList.remove('open');
});
productAddBtn.addEventListener('click', () => {
  if (!currentProduct) return;
  addToBag(currentProduct.piece, currentProduct.modelId, productAddBtn);
  productOverlay.classList.remove('open');
});

// ── Add to Bag / Wishlist ────────────────────
lookPieces.addEventListener('click', (e) => {
  const wishBtn = e.target.closest('.piece-wish');
  if (wishBtn) {
    const modelId = wishBtn.dataset.model;
    const pieceIdx = parseInt(wishBtn.dataset.piece, 10);
    toggleWish(modelId, pieceIdx);
    wishBtn.classList.toggle('active');
    return;
  }
  const btn = e.target.closest('.piece-add');
  if (btn) {
    const modelId = btn.dataset.model;
    const pieceIdx = parseInt(btn.dataset.piece, 10);
    const model = siteData.find(m => m.id === modelId);
    if (model) addToBag(model.pieces[pieceIdx], modelId, btn);
    return;
  }
  const card = e.target.closest('.piece-card');
  if (!card) return;
  const addBtn = card.querySelector('.piece-add');
  if (!addBtn) return;
  const modelId = addBtn.dataset.model;
  const pieceIdx = parseInt(addBtn.dataset.piece, 10);
  const model = siteData.find(m => m.id === modelId);
  if (model) openProduct(model.pieces[pieceIdx], model.image, modelId);
});

function addToBag(piece, modelId, originEl) {
  bag.push({ ...piece, modelId, uid: Date.now() + Math.random() });
  renderBag();
  if (originEl) flyToBag(originEl, piece);
  else pulseCount();
}

function flyToBag(originEl, piece) {
  const rect = originEl.getBoundingClientRect();
  const bagRect = bagToggle.getBoundingClientRect();

  const model = siteData.find(m => m.pieces.includes(piece));
  const fly = document.createElement('div');
  fly.className = 'fly-item';
  fly.innerHTML = `<img src="${model ? model.image : ''}" alt="" style="object-position:${piece.pin[0]*100}% ${piece.pin[1]*100}%;transform:scale(2);">`;

  fly.style.left = rect.left + rect.width / 2 - 24 + 'px';
  fly.style.top  = rect.top + rect.height / 2 - 24 + 'px';
  document.body.appendChild(fly);

  requestAnimationFrame(() => {
    fly.style.left = bagRect.left + bagRect.width / 2 - 24 + 'px';
    fly.style.top  = bagRect.top + bagRect.height / 2 - 24 + 'px';
    fly.classList.add('flying');
  });

  fly.addEventListener('transitionend', () => {
    fly.remove();
    pulseCount();
  }, { once: true });
}

function removeBag(uid) {
  bag = bag.filter(b => b.uid !== uid);
  renderBag();
}

function renderBag() {
  bagCount.textContent = bag.length;
  if (bag.length === 0) {
    bagItems.innerHTML = '<p class="bag-empty">Sua sacola está vazia.</p>';
    bagFooter.hidden = true;
    return;
  }
  bagFooter.hidden = false;
  let total = 0;
  bagItems.innerHTML = '';
  bag.forEach(item => {
    total += item.price;
    const el = document.createElement('div');
    el.className = 'bag-item';
    el.innerHTML = `
      <div class="bag-item-info">
        <div class="bag-item-name">${item.name}</div>
        <div class="bag-item-price">${formatPrice(item.price)}</div>
      </div>
      <button class="bag-item-remove" data-uid="${item.uid}">Remover</button>
    `;
    bagItems.appendChild(el);
  });
  bagTotal.textContent = formatPrice(total);
}

bagItems.addEventListener('click', (e) => {
  const btn = e.target.closest('.bag-item-remove');
  if (btn) removeBag(parseFloat(btn.dataset.uid));
});

function pulseCount() {
  bagCount.classList.remove('bag-count-pulse');
  void bagCount.offsetWidth;
  bagCount.classList.add('bag-count-pulse');
}

// ── Bag Drawer ───────────────────────────────
bagToggle.addEventListener('click', () => bagDrawer.classList.add('open'));
bagClose.addEventListener('click', () => bagDrawer.classList.remove('open'));
bagOverlay.addEventListener('click', () => bagDrawer.classList.remove('open'));

// ── Checkout ─────────────────────────────────
const checkoutOverlay = document.getElementById('checkoutOverlay');
const checkoutSummary = document.getElementById('checkoutSummary');
const checkoutBack    = document.getElementById('checkoutBack');
const checkoutForm    = document.getElementById('checkoutForm');
const bagCheckout     = document.getElementById('bagCheckout');

const couponInput = document.getElementById('couponInput');
const couponApply = document.getElementById('couponApply');
const couponMsg   = document.getElementById('couponMsg');

const coupons = { KINGS10: 10, RUAL20: 20, FIRST15: 15 };
let appliedCoupon = null;

couponApply.addEventListener('click', () => {
  const code = couponInput.value.trim().toUpperCase();
  if (coupons[code]) {
    appliedCoupon = { code, pct: coupons[code] };
    couponMsg.textContent = `Cupom ${code} aplicado! -${coupons[code]}%`;
    couponMsg.className = 'coupon-msg success';
    updateCheckoutSummary();
  } else {
    appliedCoupon = null;
    couponMsg.textContent = 'Cupom inválido.';
    couponMsg.className = 'coupon-msg error';
    updateCheckoutSummary();
  }
});

function updateCheckoutSummary() {
  let total = 0;
  let html = '';
  bag.forEach(item => {
    total += item.price;
    html += `<div class="checkout-line"><span>${item.name}</span><span>${formatPrice(item.price)}</span></div>`;
  });
  if (appliedCoupon) {
    const disc = total * appliedCoupon.pct / 100;
    html += `<div class="checkout-line" style="color:#4CAF50"><span>Desconto (${appliedCoupon.pct}%)</span><span>-${formatPrice(disc)}</span></div>`;
    total -= disc;
  }
  html += `<div class="checkout-line total"><span>Total</span><span>${formatPrice(total)}</span></div>`;
  checkoutSummary.innerHTML = html;
}

bagCheckout.addEventListener('click', () => {
  if (bag.length === 0) return;
  bagDrawer.classList.remove('open');
  appliedCoupon = null;
  couponInput.value = '';
  couponMsg.textContent = '';
  couponMsg.className = 'coupon-msg';
  updateCheckoutSummary();
  setTimeout(() => checkoutOverlay.classList.add('open'), 200);
});

checkoutBack.addEventListener('click', () => {
  checkoutOverlay.classList.remove('open');
  setTimeout(() => bagDrawer.classList.add('open'), 300);
});

checkoutForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const btn = checkoutForm.querySelector('.checkout-submit');
  btn.textContent = 'Processando...';
  btn.disabled = true;

  setTimeout(() => {
    bag = [];
    renderBag();
    checkoutOverlay.classList.remove('open');
    btn.textContent = 'Confirmar Pagamento';
    btn.disabled = false;

    const toast = document.createElement('div');
    toast.style.cssText = `
      position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);
      background:var(--accent);color:var(--bg);padding:20px 32px;border-radius:8px;
      font-family:var(--heading);font-size:1.2rem;text-transform:uppercase;
      letter-spacing:.06em;z-index:9999;animation:slideUp .5s cubic-bezier(.22,1,.36,1);
      box-shadow:0 8px 32px rgba(201,168,76,.4);
    `;
    toast.textContent = 'Pedido confirmado!';
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.transition = 'opacity .4s';
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 400);
    }, 2000);
  }, 1800);
});

// ── Parallax on Hero ────────────────────────
const heroTitle = document.querySelector('.hero-title');
const heroSub   = document.querySelector('.hero-sub');
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  if (y < 400) {
    const offset = y * 0.15;
    heroTitle.style.transform = `translateY(${offset}px)`;
    heroSub.style.opacity = Math.max(0, 1 - y / 300);
  }
}, { passive: true });

// ── Mobile Panel Toggle ─────────────────────
const lookPanelTab = document.querySelector('.look-panel-tab');
lookPanelTab.addEventListener('click', () => {
  if (window.innerWidth <= 900) {
    panel.classList.toggle('open');
  }
});

runway.addEventListener('model-change', () => {
  if (window.innerWidth <= 900) {
    panel.classList.add('open');
  }
});

// ── Init ─────────────────────────────────────
if (siteData[0]) updatePanel(siteData[0], 0);
