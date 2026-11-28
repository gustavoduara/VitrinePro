import { CriticalSpring, FEEL } from './spring.js';

const TAU = Math.PI * 2;

class RunwaySection extends HTMLElement {
  constructor() {
    super();
    this.spring = new CriticalSpring(...FEEL.balanced);
    this.angle = 0;
    this.activeIndex = 0;
    this.modelCount = 0;
    this.dragging = false;
    this.lastPointer = 0;
    this.lastTime = 0;
    this.raf = null;
    this._scrollY0 = 0;
    this._boundTick = this._tick.bind(this);
  }

  connectedCallback() {
    this.models = this.querySelectorAll('.runway-model');
    this.modelCount = this.models.length;
    if (!this.modelCount) return;

    this.spring.snap(0);
    this._setupEvents();
    this._startLoop();
    this._updateActive(0);
  }

  disconnectedCallback() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this._teardownEvents();
  }

  static get observedAttributes() { return ['mode']; }

  attributeChangedCallback(name, oldVal, newVal) {
    if (name === 'mode') {
      this._onModeChange(newVal);
    }
  }

  get mode() { return this.getAttribute('mode') || 'ring'; }
  set mode(v) { this.setAttribute('mode', v); }

  _onModeChange(mode) {
    if (mode === 'scroll') {
      this._scrollY0 = window.scrollY;
      if (!this._scrollSpacer) {
        this._scrollSpacer = document.createElement('div');
        this._scrollSpacer.className = 'scroll-spacer';
        this.after(this._scrollSpacer);
      }
    } else {
      if (this._scrollSpacer) {
        this._scrollSpacer.remove();
        this._scrollSpacer = null;
      }
    }
  }

  _setupEvents() {
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp   = this._onPointerUp.bind(this);
    this._onWheel        = this._onWheel.bind(this);
    this._onScroll       = this._onScroll.bind(this);

    this.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    this.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('scroll', this._onScroll, { passive: true });
  }

  _teardownEvents() {
    this.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('scroll', this._onScroll);
  }

  _onPointerDown(e) {
    if (e.target.closest('.pin')) return;
    this.dragging = true;
    this.lastPointer = e.clientX;
    this.lastTime = performance.now();
    this.setPointerCapture(e.pointerId);
    e.preventDefault();
  }

  _onPointerMove(e) {
    if (!this.dragging) return;
    const dx = e.clientX - this.lastPointer;
    const now = performance.now();
    const dt = Math.max(now - this.lastTime, 1);
    this.lastPointer = e.clientX;
    this.lastTime = now;

    const angleDelta = (dx / this.clientWidth) * TAU * 0.5;
    this.spring.value += angleDelta;
    this.spring.target += angleDelta;
    this.spring.velocity = (angleDelta / dt) * 1000;
  }

  _onPointerUp(e) {
    if (!this.dragging) return;
    this.dragging = false;

    const step = TAU / this.modelCount;
    const nearest = Math.round(this.spring.value / step) * step;
    this.spring.set(nearest);
  }

  _onWheel(e) {
    if (this.mode !== 'ring') return;
    e.preventDefault();
    const step = TAU / this.modelCount;
    const delta = Math.sign(e.deltaY) * step;
    this.spring.set(this.spring.target + delta);
  }

  _onScroll() {
    if (this.mode !== 'scroll') return;
    const progress = (window.scrollY - this._scrollY0) / (window.innerHeight * 3);
    const clamped = Math.max(0, Math.min(1, progress));
    const targetAngle = clamped * TAU * ((this.modelCount - 1) / this.modelCount);
    this.spring.set(targetAngle);
  }

  _startLoop() {
    let prev = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;
      this._tick(dt);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  _tick(dt) {
    this.spring.step(dt);
    const angle = this.spring.value;

    const step = TAU / this.modelCount;
    let closestIdx = 0;
    let closestDist = Infinity;

    const cx = this.clientWidth / 2;
    const cy = this.clientHeight / 2;
    const radius = Math.min(cx, cy) * 0.7;

    const depthOrder = [];

    for (let i = 0; i < this.modelCount; i++) {
      const theta = (i * step) - angle;
      const normTheta = ((theta % TAU) + TAU) % TAU;
      const dist = Math.min(normTheta, TAU - normTheta);

      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }

      const x = Math.sin(theta) * radius;
      const z = (Math.cos(theta) - 1) * radius * 0.5;
      const scale = 0.5 + 0.5 * ((z / (radius * 0.5)) + 1);
      const blur = dist * 2.5;
      const opacity = Math.max(0.3, 1 - dist * 0.5);

      depthOrder.push({ i, z, x, scale, blur, opacity, dist });
    }

    depthOrder.sort((a, b) => a.z - b.z);
    depthOrder.forEach((item, order) => {
      const el = this.models[item.i];
      el.style.transform = `translate3d(${item.x}px, 0, ${item.z}px) scale(${item.scale})`;
      el.style.filter = `blur(${Math.max(0, item.blur - 0.5)}px)`;
      el.style.opacity = item.opacity;
      el.style.zIndex = order;
    });

    if (closestIdx !== this.activeIndex) {
      this._updateActive(closestIdx);
    }
  }

  _updateActive(idx) {
    this.models[this.activeIndex]?.classList.remove('active');
    this.activeIndex = idx;
    this.models[idx]?.classList.add('active');

    this.dispatchEvent(new CustomEvent('model-change', {
      detail: { index: idx, id: this.models[idx]?.dataset.lookId },
      bubbles: true
    }));
  }

  goTo(idx) {
    const step = TAU / this.modelCount;
    this.spring.set(idx * step);
  }
}

customElements.define('runway-section', RunwaySection);
