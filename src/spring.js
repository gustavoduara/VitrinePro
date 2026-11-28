/**
 * Critically-damped spring – smooth, no bounce.
 * Based on: x'' + c*x' + k*x = 0  where c = 2*sqrt(k)
 */
export class CriticalSpring {
  constructor(stiffness = 95, precision = 0.04) {
    this.k = stiffness;
    this.c = 2 * Math.sqrt(this.k);
    this.precision = precision;
    this.value = 0;
    this.target = 0;
    this.velocity = 0;
  }

  set(target) {
    this.target = target;
  }

  snap(value) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }

  addVelocity(v) {
    this.velocity += v;
  }

  step(dt) {
    const dx = this.value - this.target;
    const springForce = -this.k * dx;
    const dampForce = -this.c * this.velocity;
    this.velocity += (springForce + dampForce) * dt;
    this.value += this.velocity * dt;

    if (Math.abs(dx) < this.precision && Math.abs(this.velocity) < this.precision) {
      this.value = this.target;
      this.velocity = 0;
      return true;
    }
    return false;
  }

  get settled() {
    return this.value === this.target && this.velocity === 0;
  }
}

export const FEEL = {
  balanced: [95, 0.04],
  snappy:   [180, 0.06],
  gentle:   [50, 0.02],
};
