// Real-time spring-pendulum physics for artist lanyard badges on hehe.cafe

function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

class LanyardBody {
  constructor(root, index = 0) {
    this.root = root;
    this.strap = root.querySelector('.lanyard-strap');
    this.pass = root.querySelector('.artist-lanyard-pass');
    this.index = index;

    // Pendulum state
    this.angle = 0;        // badge Z rotation (deg)
    this.vel = 0;          // angular velocity (deg/s)
    this.tiltX = 0;        // 3D pitch (deg)
    this.tiltY = 0;        // 3D yaw (deg)
    this.targetTiltX = 0;
    this.targetTiltY = 0;
    this.pullY = 0;        // vertical stretch when tugged (px)
    this.pullVel = 0;

    // Interaction state
    this.dragging = false;
    this.touchPending = false;
    this.dragMoved = false;
    this.suppressNextClick = false;
    this.startX = 0;
    this.startY = 0;
    this.lastX = 0;
    this.lastY = 0;
    this.lastMoveTime = 0;
    this.lastHoverX = null;
    this.lastHoverTime = 0;
    this.hovering = false;

    this.rafId = 0;
    this.lastTick = 0;
    this.destroyed = false;

    this.root._lanyardBody = this;
    this.root.classList.add('has-lanyard-physics');
    this.bindEvents();

    // Subtle natural entrance sway when mounted (skip when FLIP flight is landing)
    if (this.root.closest('.artist-detail-page')?.dataset.artistFlightActive !== '1') {
      const dir = index % 2 === 0 ? 1 : -1;
      this.impulse(dir * (36 + (index % 3) * 10), dir * 3.5);
    }
  }

  get strapLength() {
    return (this.strap?.offsetHeight || 138) * 0.72;
  }

  impulse(velDelta = 0, angleNudge = 0) {
    if (this.destroyed) return;
    this.vel = Math.max(-220, Math.min(220, this.vel + velDelta));
    this.angle = Math.max(-28, Math.min(28, this.angle + angleNudge));
    this.wake();
  }

  wake() {
    if (this.destroyed || this.rafId) return;
    this.lastTick = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  tick = now => {
    this.rafId = 0;
    if (this.destroyed || !this.root.isConnected) return;
    if (this.root.dataset.flightBusy === '1') return;

    const dt = Math.min(0.033, Math.max(0.004, (now - this.lastTick) / 1000));
    this.lastTick = now;

    if (!this.dragging) {
      // Damped harmonic pendulum (gravity restoring force + air/clasp friction)
      const stiffness = 62;   // natural swing frequency
      const damping = 4.2;    // realistic settling decay
      const accel = -stiffness * this.angle - damping * this.vel;
      this.vel += accel * dt;
      this.angle += this.vel * dt;

      // Vertical elastic strap rebound
      const pullAccel = -140 * this.pullY - 14 * this.pullVel;
      this.pullVel += pullAccel * dt;
      this.pullY += this.pullVel * dt;
    }

    // Smooth 3D tilt interpolation (coupled slightly with swing velocity for realism)
    const swingTwistY = Math.max(-10, Math.min(10, this.vel * 0.08));
    const goalX = this.hovering || this.dragging ? this.targetTiltX : 0;
    const goalY = (this.hovering || this.dragging ? this.targetTiltY : 0) + swingTwistY;
    const lerp = 1 - Math.exp(-12 * dt);
    this.tiltX += (goalX - this.tiltX) * lerp;
    this.tiltY += (goalY - this.tiltY) * lerp;

    this.applyTransform();

    const moving =
      this.dragging ||
      Math.abs(this.angle) > 0.03 ||
      Math.abs(this.vel) > 0.08 ||
      Math.abs(this.pullY) > 0.05 ||
      Math.abs(this.pullVel) > 0.1 ||
      Math.abs(this.tiltX - goalX) > 0.05 ||
      Math.abs(this.tiltY - goalY) > 0.05;

    if (moving) {
      this.rafId = requestAnimationFrame(this.tick);
    } else {
      this.angle = 0;
      this.vel = 0;
      this.pullY = 0;
      this.pullVel = 0;
      this.tiltX = 0;
      this.tiltY = 0;
      this.applyTransform();
    }
  };

  applyTransform() {
    if (!this.pass || this.root.dataset.flightBusy === '1') return;
    // Strap rotates a fraction of the badge's swing from its top anchor
    const strapAngle = this.angle * 0.30;
    const strapRad = (strapAngle * Math.PI) / 180;
    // Keep the badge slot locked onto the tip of the metal swivel clasp
    const claspShiftX = -Math.sin(strapRad) * this.strapLength;
    const stretchScaleY = 1 + Math.max(0, this.pullY) / 260;

    if (this.strap) {
      this.strap.style.transform = `translate3d(0, ${(this.pullY * 0.25).toFixed(2)}px, 0) rotate(${strapAngle.toFixed(2)}deg) scaleY(${stretchScaleY.toFixed(4)})`;
    }

    this.pass.style.transform =
      `perspective(1000px) ` +
      `translate3d(${claspShiftX.toFixed(2)}px, ${this.pullY.toFixed(2)}px, 0) ` +
      `rotateZ(${this.angle.toFixed(2)}deg) ` +
      `rotateX(${this.tiltX.toFixed(2)}deg) ` +
      `rotateY(${this.tiltY.toFixed(2)}deg)`;

    // Dynamic glossy sheen shifts with angle & tilt
    const glareX = 50 + this.angle * 2.2 + this.tiltY * 3;
    const glareY = 30 - this.tiltX * 3;
    const glareOpacity = Math.min(0.32, (Math.abs(this.angle) * 0.012 + Math.abs(this.tiltY) * 0.014 + (this.hovering ? 0.12 : 0)));
    this.pass.style.setProperty('--lanyard-glare-x', `${Math.max(5, Math.min(95, glareX)).toFixed(1)}%`);
    this.pass.style.setProperty('--lanyard-glare-y', `${Math.max(5, Math.min(95, glareY)).toFixed(1)}%`);
    this.pass.style.setProperty('--lanyard-glare-o', glareOpacity.toFixed(3));
  }

  onPointerEnter = event => {
    this.hovering = true;
    this.lastHoverX = event.clientX;
    this.lastHoverTime = performance.now();
    this.wake();
  };

  onPointerMove = event => {
    const now = performance.now();

    if (this.touchPending) {
      const dx = event.clientX - this.startX;
      const dy = event.clientY - this.startY;
      if (Math.hypot(dx, dy) > 8) {
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
          this.touchPending = false;
          this.dragging = true;
          this.root.classList.add('is-lanyard-dragging');
        } else {
          this.touchPending = false;
          return;
        }
      } else {
        return;
      }
    }

    if (this.dragging) {
      const dx = event.clientX - this.startX;
      const dy = event.clientY - this.startY;
      if (Math.hypot(dx, dy) > 8) this.dragMoved = true;

      const dtMs = Math.max(8, now - this.lastMoveTime);
      const vx = (event.clientX - this.lastX) / dtMs; // px/ms

      // Pulling right swings the bottom of the badge right (negative CSS rotateZ)
      const targetAngle = Math.max(-26, Math.min(26, -dx * 0.19));
      this.vel = Math.max(-200, Math.min(200, -vx * 115));
      this.angle = targetAngle;
      this.pullY = Math.max(-4, Math.min(16, dy * 0.16));
      this.targetTiltY = Math.max(-14, Math.min(14, dx * 0.09));
      this.targetTiltX = Math.max(-10, Math.min(10, -dy * 0.06));

      this.lastX = event.clientX;
      this.lastY = event.clientY;
      this.lastMoveTime = now;
      this.wake();
      return;
    }

    const rect = this.pass.getBoundingClientRect();
    if (!this.hovering || !rect.width || !rect.height) return;

    // Hover sweep velocity imparts gentle pendulum swing
    if (this.lastHoverX !== null) {
      const dtMs = Math.max(10, now - this.lastHoverTime);
      const vx = (event.clientX - this.lastHoverX) / dtMs;
      if (Math.abs(vx) > 0.08) {
        this.impulse(-vx * 18, 0);
      }
    }
    this.lastHoverX = event.clientX;
    this.lastHoverTime = now;

    // Gentle 3D tilt following cursor
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    this.targetTiltY = nx * 12;
    this.targetTiltX = -ny * 9;
    this.wake();
  };

  onPointerLeave = () => {
    this.hovering = false;
    this.lastHoverX = null;
    this.targetTiltX = 0;
    this.targetTiltY = 0;
    this.wake();
  };

  onPointerDown = event => {
    if (event.button !== 0) return;
    this.dragMoved = false;
    this.startX = this.lastX = event.clientX;
    this.startY = this.lastY = event.clientY;
    this.lastMoveTime = performance.now();
    if (event.pointerType === 'touch') {
      // Wait for predominantly horizontal swipe before dragging so vertical page scroll works naturally
      this.touchPending = true;
      this.dragging = false;
      return;
    }
    this.touchPending = false;
    this.dragging = true;
    this.root.classList.add('is-lanyard-dragging');
    try { this.pass.setPointerCapture(event.pointerId); } catch {}
    this.wake();
  };

  onPointerUp = event => {
    this.touchPending = false;
    if (!this.dragging) return;
    this.dragging = false;
    this.root.classList.remove('is-lanyard-dragging');
    try { this.pass.releasePointerCapture(event.pointerId); } catch {}
    if (this.dragMoved) {
      this.suppressNextClick = true;
      setTimeout(() => { this.suppressNextClick = false; }, 120);
    }
    this.wake();
  };

  onClick = event => {
    if (this.suppressNextClick) {
      event.preventDefault();
      event.stopPropagation();
      this.suppressNextClick = false;
    }
  };

  onDragStart = event => {
    event.preventDefault();
  };

  bindEvents() {
    if (!this.pass) return;
    this.pass.addEventListener('pointerenter', this.onPointerEnter, { passive: true });
    this.pass.addEventListener('pointermove', this.onPointerMove, { passive: true });
    this.pass.addEventListener('pointerleave', this.onPointerLeave, { passive: true });
    this.pass.addEventListener('pointerdown', this.onPointerDown);
    this.pass.addEventListener('pointerup', this.onPointerUp);
    this.pass.addEventListener('pointercancel', this.onPointerUp);
    this.pass.addEventListener('dragstart', this.onDragStart);
    this.root.addEventListener('click', this.onClick, true);
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.pass) {
      this.pass.removeEventListener('pointerenter', this.onPointerEnter);
      this.pass.removeEventListener('pointermove', this.onPointerMove);
      this.pass.removeEventListener('pointerleave', this.onPointerLeave);
      this.pass.removeEventListener('pointerdown', this.onPointerDown);
      this.pass.removeEventListener('pointerup', this.onPointerUp);
      this.pass.removeEventListener('pointercancel', this.onPointerUp);
      this.pass.removeEventListener('dragstart', this.onDragStart);
    }
    this.root.removeEventListener('click', this.onClick, true);
  }
}

export function mountLanyardPhysics(root = document) {
  if (typeof window === 'undefined' || prefersReducedMotion()) return () => {};
  const containers = [...root.querySelectorAll('.artist-lanyard-card, .artist-lanyard-wrap')]
    .filter(el => el.querySelector('.lanyard-strap') && el.querySelector('.artist-lanyard-pass'));
  if (!containers.length) return () => {};

  const bodies = containers.map((el, idx) => new LanyardBody(el, idx));

  // Scroll inertia gently sways visible lanyard badges
  let lastScrollY = window.scrollY;
  let lastScrollTime = performance.now();
  const onScroll = () => {
    const now = performance.now();
    const dt = Math.max(12, now - lastScrollTime);
    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    lastScrollTime = now;
    const speed = dy / dt;
    if (Math.abs(speed) < 0.25) return;
    const clamped = Math.max(-22, Math.min(22, speed * 9));
    bodies.forEach((body, idx) => {
      const dir = idx % 2 === 0 ? 1 : -1;
      body.impulse(clamped * dir, 0);
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  return () => {
    window.removeEventListener('scroll', onScroll);
    bodies.forEach(body => body.destroy());
  };
}
