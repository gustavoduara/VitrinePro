import { CriticalSpring, FEEL } from './spring.js';

class RunwaySection extends HTMLElement {
  constructor() {
    super();
    this.spring = new CriticalSpring(...FEEL.balanced);
    this.activeIndex = 0;
    this.modelCount = 0;
    this.dragging = false;
    this.dragStartX = 0;
    this.dragStartVal = 0;
    this.lastPointerX = 0;
    this.lastTime = 0;
    this.raf = null;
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
  }

  _setupEvents() {
    this.addEventListener('pointerdown', this._onPointerDown.bind(this));
    window.addEventListener('pointermove', this._onPointerMove.bind(this));
    window.addEventListener('pointerup', this._onPointerUp.bind(this));
    this.addEventListener('wheel', this._onWheel.bind(this), { passive: false });
  }

  _onPointerDown(e) {
    if (e.target.closest('.pin')) return;
    this.dragging = true;
    this.dragStartX = e.clientX;
    this.dragStartVal = this.spring.value;
    this.lastPointerX = e.clientX;
    this.lastTime = performance.now();
    this.setPointerCapture(e.pointerId);
    e.preventDefault();
  }

  _onPointerMove(e) {
    if (!this.dragging) return;
    const dx = e.clientX - this.dragStartX;
    const now = performance.now();
    this.lastPointerX = e.clientX;
    this.lastTime = now;

    const pxPerModel = this.clientWidth * 0.22;
    this.spring.value = this.dragStartVal - (dx / pxPerModel);
    this.spring.target = this.spring.value;
    this.spring.velocity = 0;
  }

  _onPointerUp() {
    if (!this.dragging) return;
    this.dragging = false;
    const nearest = Math.round(this.spring.value);
    const clamped = Math.max(0, Math.min(this.modelCount - 1, nearest));
    this.spring.set(clamped);
  }

  _onWheel(e) {
    e.preventDefault();
    const dir = Math.sign(e.deltaY);
    const nextTarget = Math.round(this.spring.target) + dir;
    const clamped = Math.max(0, Math.min(this.modelCount - 1, nextTarget));
    this.spring.set(clamped);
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
    const val = this.spring.value;
    const stageW = this.clientWidth;
    const centerX = stageW * 0.38;
    const spacing = stageW * 0.18;

    for (let i = 0; i < this.modelCount; i++) {
      const offset = i - val;
      const x = centerX + offset * spacing;
      const dist = Math.abs(offset);

      const scale = dist < 0.5 ? 1 : Math.max(0.65, 1 - dist * 0.12);
      const opacity = dist < 0.5 ? 1 : Math.max(0.4, 1 - dist * 0.2);
      const zIndex = 100 - Math.round(dist * 10);

      const el = this.models[i];
      el.style.transform = `translateX(${x}px) scale(${scale})`;
      el.style.opacity = opacity;
      el.style.zIndex = zIndex;
      el.style.left = '0';
    }

    const closestIdx = Math.max(0, Math.min(this.modelCount - 1, Math.round(val)));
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
    const clamped = Math.max(0, Math.min(this.modelCount - 1, idx));
    this.spring.set(clamped);
  }
}

customElements.define('runway-section', RunwaySection);
