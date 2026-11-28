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

function formatPrice(v) {
  return 'R$ ' + v.toFixed(2).replace('.', ',');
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

    card.innerHTML = `
      <div class="piece-thumb">
        <img src="${model.image}" alt="${piece.name}" style="${thumbStyle}" draggable="false">
      </div>
      <div class="piece-info">
        <div class="piece-name">${piece.name}</div>
        <div class="piece-price">${formatPrice(piece.price)}</div>
      </div>
      <button class="piece-add" data-model="${model.id}" data-piece="${i}" title="Add to bag">+</button>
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
    c.style.background = i === idx ? 'rgba(0,0,0,.03)' : '';
  });
}

// ── Add to Bag ───────────────────────────────
lookPieces.addEventListener('click', (e) => {
  const btn = e.target.closest('.piece-add');
  if (!btn) return;
  const modelId = btn.dataset.model;
  const pieceIdx = parseInt(btn.dataset.piece, 10);
  const model = siteData.find(m => m.id === modelId);
  if (!model) return;
  addToBag(model.pieces[pieceIdx], modelId);
});

function addToBag(piece, modelId) {
  bag.push({ ...piece, modelId, uid: Date.now() + Math.random() });
  renderBag();
  pulseCount();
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
      <button class="bag-item-remove" data-uid="${item.uid}">Remove</button>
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
  bagCount.style.transform = 'scale(1.4)';
  setTimeout(() => bagCount.style.transform = '', 200);
}

// ── Bag Drawer ───────────────────────────────
bagToggle.addEventListener('click', () => bagDrawer.classList.add('open'));
bagClose.addEventListener('click', () => bagDrawer.classList.remove('open'));
bagOverlay.addEventListener('click', () => bagDrawer.classList.remove('open'));

// ── Init ─────────────────────────────────────
if (siteData[0]) updatePanel(siteData[0], 0);
