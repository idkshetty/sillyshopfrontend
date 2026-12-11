// Real-time spring-pendulum physics for artist lanyard badges on hehe.cafe

let ribbonSvgUid = 0;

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

    // Continuous arrival flight springs (for zero-seam page entry)
    this.flightX = 0;
    this.flightVX = 0;
    this.flightY = 0;
    this.flightVY = 0;
    this.flightScale = 1;
    this.flightVS = 0;
    this.flightOpacity = 1;
    this.flightActive = false;
    this.strapBend = 0;

    // Trailing mid-ribbon cloth physics (makes fabric curve & bow fluidly without kinking)
    this.midX = 0;
    this.midVX = 0;
    this.midY = 0;
    this.midVY = 0;
    this.claspAngle = 0;
    this._strapHeight = 0;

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
    this.mountFabricRibbon();
    this.bindEvents();

    // Subtle natural entrance sway when mounted (skip when FLIP flight is landing)
    if (this.root.closest('.artist-detail-page')?.dataset.artistFlightActive !== '1') {
      const dir = index % 2 === 0 ? 1 : -1;
      this.impulse(dir * (36 + (index % 3) * 10), dir * 3.5);
    }
  }

  mountFabricRibbon() {
    if (!this.strap) return;
    let svg = this.strap.querySelector('.lanyard-ribbon-svg');
    let claspImg = this.strap.querySelector('.lanyard-clasp-img');
    if (!svg) {
      const uid = ++ribbonSvgUid;
      const patId = `lanyard-weave-${uid}`;
      const maskGradId = `lanyard-fade-grad-${uid}`;
      const maskId = `lanyard-fade-mask-${uid}`;
      this.strap.insertAdjacentHTML(
        'beforeend',
        `<svg class="lanyard-ribbon-svg" viewBox="0 0 320 220" aria-hidden="true">` +
          `<defs>` +
            `<pattern id="${patId}" width="26" height="4" patternUnits="userSpaceOnUse">` +
              `<rect width="26" height="4" fill="#323335"/>` +
              `<rect y="0" width="26" height="1.6" fill="#46484a"/>` +
              `<rect x="0" y="0" width="2.2" height="4" fill="#232426" opacity="0.65"/>` +
              `<rect x="23.8" y="0" width="2.2" height="4" fill="#232426" opacity="0.65"/>` +
              `<line x1="2" y1="0.8" x2="24" y2="0.8" stroke="#5a5c5f" stroke-width="0.6" stroke-dasharray="1.6 1.6" opacity="0.55"/>` +
              `<line x1="3" y1="2.8" x2="23" y2="2.8" stroke="#1e1f21" stroke-width="0.6" stroke-dasharray="1.6 1.6" opacity="0.5"/>` +
            `</pattern>` +
            `<linearGradient id="${maskGradId}" x1="0" y1="0" x2="0" y2="1">` +
              `<stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>` +
              `<stop offset="16%" stop-color="#ffffff" stop-opacity="1"/>` +
              `<stop offset="100%" stop-color="#ffffff" stop-opacity="1"/>` +
            `</linearGradient>` +
            `<mask id="${maskId}" maskUnits="userSpaceOnUse" x="-400" y="0" width="1120" height="420">` +
              `<rect x="-400" y="0" width="1120" height="420" fill="url(#${maskGradId})"/>` +
            `</mask>` +
          `</defs>` +
          `<g class="lanyard-ribbon-group" mask="url(#${maskId})">` +
            `<path class="lanyard-ribbon-shadow" d="M 160 0 C 160 22, 160 44, 160 64" fill="none" stroke="rgba(24,23,21,0.22)" stroke-width="26" stroke-linecap="butt"/>` +
            `<path class="lanyard-ribbon-body" d="M 160 0 C 160 22, 160 44, 160 64" fill="none" stroke="url(#${patId})" stroke-width="25" stroke-linecap="butt"/>` +
            `<path class="lanyard-ribbon-sheen" d="M 160 0 C 160 22, 160 44, 160 64" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="6" stroke-linecap="butt"/>` +
          `</g>` +
        `</svg>` +
        `<img class="lanyard-clasp-img" src="assets/lanyard-clasp.webp?v=3" alt="" aria-hidden="true" decoding="async">`
      );
      svg = this.strap.querySelector('.lanyard-ribbon-svg');
      claspImg = this.strap.querySelector('.lanyard-clasp-img');
    }
    this.strap.classList.add('has-fabric-ribbon');
    this.ribbonGroup = svg?.querySelector('.lanyard-ribbon-group') || null;
    this.ribbonMaskId = svg?.querySelector('mask')?.id || '';
    this.ribbonShadow = svg?.querySelector('.lanyard-ribbon-shadow') || null;
    this.ribbonBody = svg?.querySelector('.lanyard-ribbon-body') || null;
    this.ribbonSheen = svg?.querySelector('.lanyard-ribbon-sheen') || null;
    this.claspImg = claspImg || null;
    this.measureStrap();
  }

  measureStrap() {
    this._strapHeight = this.strap?.offsetHeight || 148;
  }

  get strapLength() {
    return (this._strapHeight || 138) * 0.72;
  }

  impulse(velDelta = 0, angleNudge = 0, pullVelDelta = 0) {
    if (this.destroyed) return;
    this.vel = Math.max(-220, Math.min(220, this.vel + velDelta));
    this.angle = Math.max(-28, Math.min(28, this.angle + angleNudge));
    if (pullVelDelta) {
      this.pullVel = Math.max(-180, Math.min(180, this.pullVel + pullVelDelta));
    }
    this.wake();
  }

  launchArrival({ dx = 0, dy = 0, scale = 0.65, fadeIn = false, dir = 1 } = {}) {
    if (this.destroyed) return;
    this.measureStrap();
    this.root.dataset.flightActive = '1';
    this.root.style.transform = '';
    this.pass.style.transform = '';
    const rootRect = this.root.getBoundingClientRect();
    const passRect = this.pass.getBoundingClientRect();
    const originY = (this._strapHeight || 148) < 125 ? 14 : 18;
    const ox = (passRect.left + passRect.width / 2) - rootRect.left;
    const oy = (passRect.top - rootRect.top) + originY;
    this.root.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`;

    this.flightActive = true;
    this.flightX = dx;
    this.flightY = dy;
    this.flightVX = 0;
    this.flightVY = 0;
    this.flightScale = scale;
    this.flightVS = 0;
    this.flightOpacity = fadeIn ? 0 : 1;

    // Zero-jump frame-1 launch for card-to-card FLIP; gentle arc for non-card links
    if (fadeIn) {
      this.angle = dir * 2.5;
      this.vel = -dir * 16;
      this.pullY = -4;
      this.pullVel = 12;
      this.tiltY = dir * 3.5;
      this.tiltX = 4;
    } else {
      this.angle = 0;
      this.vel = -dir * 11;
      this.pullY = 0;
      this.pullVel = 9;
      this.tiltY = dir * 3;
      this.tiltX = 1;
    }
    this.strapBend = 0;
    this.midX = 0;
    this.midVX = 0;
    this.midY = 0;
    this.midVY = 0;
    this.claspAngle = 0;

    this.applyTransform();
    this.wake();
  }

  wake() {
    if (this.destroyed || this.rafId) return;
    this.measureStrap();
    this.lastTick = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  tick = now => {
    this.rafId = 0;
    if (this.destroyed || !this.root.isConnected) return;
    if (this.root.dataset.flightBusy === '1') return;

    const dt = Math.min(0.032, Math.max(0.004, (now - this.lastTick) / 1000));
    this.lastTick = now;

    // 3 sub-steps per frame keep spring trajectories silky smooth across 60Hz–144Hz
    const steps = 3;
    const sdt = dt / steps;
    let goalX = 0;
    let goalY = 0;

    for (let i = 0; i < steps; i++) {
      if (this.flightActive) {
        const posK = 34;
        const posC = 11.5;
        const ax = -posK * this.flightX - posC * this.flightVX;
        const ay = -posK * this.flightY - posC * this.flightVY;
        this.flightVX += ax * sdt;
        this.flightVY += ay * sdt;
        this.flightX += this.flightVX * sdt;
        this.flightY += this.flightVY * sdt;

        const scaleK = 34;
        const scaleC = 11.5;
        const as = -scaleK * (this.flightScale - 1) - scaleC * this.flightVS;
        this.flightVS += as * sdt;
        this.flightScale += this.flightVS * sdt;

        if (this.flightOpacity < 1) {
          this.flightOpacity = Math.min(1, this.flightOpacity + sdt * 3.4);
        }

        // Couple horizontal deceleration gently into pendulum follow-through
        this.vel += -ax * 0.014 * sdt;

        const settledFlight =
          Math.abs(this.flightX) < 0.12 &&
          Math.abs(this.flightY) < 0.12 &&
          Math.abs(this.flightVX) < 0.4 &&
          Math.abs(this.flightVY) < 0.4 &&
          Math.abs(this.flightScale - 1) < 0.001 &&
          Math.abs(this.flightVS) < 0.01;

        if (settledFlight) {
          this.flightX = 0;
          this.flightY = 0;
          this.flightVX = 0;
          this.flightVY = 0;
          this.flightScale = 1;
          this.flightVS = 0;
          this.flightOpacity = 1;
          this.flightActive = false;
          delete this.root.dataset.flightActive;
        }
      }

      if (!this.dragging) {
        const stiffness = 32;
        const damping = 3.0;
        const accel = -stiffness * this.angle - damping * this.vel;
        this.vel += accel * sdt;
        this.angle += this.vel * sdt;

        const pullAccel = -78 * this.pullY - 10.8 * this.pullVel;
        this.pullVel += pullAccel * sdt;
        this.pullY += this.pullVel * sdt;
      }

      const targetBend = Math.max(-10, Math.min(10, this.flightVX * 0.01 + this.vel * 0.035));
      const bendLerp = 1 - Math.exp(-14 * sdt);
      this.strapBend += (targetBend - this.strapBend) * bendLerp;

      // Local midpoint cloth & G1 tension-aligned clasp kinematics
      const restStrapRad = (this.angle * 0.30 * Math.PI) / 180;
      const claspShiftX = -Math.sin(restStrapRad) * Math.max(40, this.strapLength);
      const slotX = claspShiftX;
      const slotY = this.pullY;
      const isCompact = (this._strapHeight || 148) < 125;
      const ribbonBaseH = isCompact ? 41 : 56;
      const claspH = isCompact ? 66 : 84;
      const pivotY = Math.max(48, ribbonBaseH + claspH + slotY);
      const tensionAngle = -Math.atan2(slotX, pivotY) * (180 / Math.PI);
      const targetClaspAngle = Math.max(-28, Math.min(28, tensionAngle + this.angle * 0.06));
      const claspLerp = 1 - Math.exp(-18 * sdt);
      this.claspAngle += (targetClaspAngle - this.claspAngle) * claspLerp;

      const claspRad = (this.claspAngle * Math.PI) / 180;
      const cuffX = slotX + Math.sin(claspRad) * claspH;
      const midAx = -28 * (this.midX - cuffX * 0.5) - 7.0 * this.midVX - this.vel * 0.22;
      const midAy = -30 * (this.midY - slotY * 0.5) - 7.2 * this.midVY;
      this.midVX += midAx * sdt;
      this.midVY += midAy * sdt;
      this.midX += this.midVX * sdt;
      this.midY += this.midVY * sdt;

      const swingTwistY = Math.max(-9, Math.min(9, this.vel * 0.07));
      goalX = this.hovering || this.dragging ? this.targetTiltX : 0;
      goalY = (this.hovering || this.dragging ? this.targetTiltY : 0) + swingTwistY;
      const tiltLerp = 1 - Math.exp(-12 * sdt);
      this.tiltX += (goalX - this.tiltX) * tiltLerp;
      this.tiltY += (goalY - this.tiltY) * tiltLerp;
    }

    this.applyTransform();

    const settleIsCompact = (this._strapHeight || 148) < 125;
    const settleClaspH = settleIsCompact ? 66 : 84;
    const settleSlotX = -Math.sin((this.angle * 0.30 * Math.PI) / 180) * Math.max(40, this.strapLength);
    const restMidX = (settleSlotX + Math.sin((this.claspAngle * Math.PI) / 180) * settleClaspH) * 0.5;
    const moving =
      this.flightActive ||
      this.dragging ||
      Math.abs(this.angle) > 0.03 ||
      Math.abs(this.vel) > 0.08 ||
      Math.abs(this.pullY) > 0.05 ||
      Math.abs(this.pullVel) > 0.1 ||
      Math.abs(this.midX - restMidX) > 0.15 ||
      Math.abs(this.midVX) > 0.5 ||
      Math.abs(this.midY - this.pullY * 0.5) > 0.15 ||
      Math.abs(this.claspAngle) > 0.05 ||
      Math.abs(this.strapBend) > 0.05 ||
      Math.abs(this.tiltX - goalX) > 0.05 ||
      Math.abs(this.tiltY - goalY) > 0.05;

    if (moving) {
      this.rafId = requestAnimationFrame(this.tick);
    } else {
      this.angle = 0;
      this.vel = 0;
      this.pullY = 0;
      this.pullVel = 0;
      this.midX = 0;
      this.midVX = 0;
      this.midY = 0;
      this.midVY = 0;
      this.claspAngle = 0;
      this.strapBend = 0;
      this.tiltX = 0;
      this.tiltY = 0;
      this.applyTransform();
    }
  };

  applyTransform() {
    if (!this.pass || this.root.dataset.flightBusy === '1') return;

    // Camera zoom lives on this.root so the ribbon always keeps its natural physical length
    const hasFlight =
      this.flightActive ||
      Math.abs(this.flightX) > 0.05 ||
      Math.abs(this.flightY) > 0.05 ||
      Math.abs(this.flightScale - 1) > 0.0005;
    this.root.style.transform = hasFlight
      ? `translate3d(${this.flightX.toFixed(2)}px, ${this.flightY.toFixed(2)}px, 0) scale(${this.flightScale.toFixed(4)})`
      : '';
    if (!hasFlight) this.root.style.transformOrigin = '';
    this.root.style.opacity = this.flightOpacity < 0.999 ? this.flightOpacity.toFixed(3) : '';

    // Unified local strap-to-slot kinematics with monotonic C-bow cubic Bézier cloth curve
    const L = Math.max(40, this.strapLength);
    const restStrapRad = (this.angle * 0.30 * Math.PI) / 180;
    const claspShiftX = -Math.sin(restStrapRad) * L;
    const slotX = claspShiftX;
    const slotY = this.pullY;
    const strapScaleX = 1;

    if (this.ribbonBody && this.claspImg) {
      this.strap.style.transform = '';
      this.strap.style.opacity = '';

      const isCompact = (this._strapHeight || 148) < 125;
      const ribbonBaseH = isCompact ? 41 : 56;
      const ribbonWidth = (isCompact ? 20 : 25) * strapScaleX;
      const claspH = isCompact ? 66 : 84;
      const claspAngle = this.claspAngle;
      const claspRad = (claspAngle * Math.PI) / 180;
      const cuffX = slotX + Math.sin(claspRad) * claspH;
      const cuffY = slotY + (1 - Math.cos(claspRad)) * claspH;
      const cx = 160;
      const endX = cx + cuffX;
      const endY = Math.max(18, ribbonBaseH + cuffY);

      const bow = 8 * Math.tanh((this.midX - cuffX * 0.5) / 14);
      const cp1X = cx + cuffX * 0.30 + bow * 0.6;
      const cp1Y = endY * 0.34;
      const tanLen = endY * 0.44;
      const cp2X = endX + Math.sin(claspRad) * tanLen;
      const cp2Y = endY - Math.cos(claspRad) * tanLen;

      if (this.ribbonGroup && this.ribbonMaskId) {
        this.ribbonGroup.setAttribute('mask', `url(#${this.ribbonMaskId})`);
      }

      const d = `M ${cx} 0 C ${cp1X.toFixed(1)} ${cp1Y.toFixed(1)}, ${cp2X.toFixed(1)} ${cp2Y.toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`;
      const shadowD = `M ${cx + 2} 0 C ${(cp1X + 3).toFixed(1)} ${(cp1Y + 4).toFixed(1)}, ${(cp2X + 3).toFixed(1)} ${(cp2Y + 4).toFixed(1)}, ${(endX + 2).toFixed(1)} ${(endY + 3).toFixed(1)}`;

      this.ribbonBody.setAttribute('d', d);
      this.ribbonBody.setAttribute('stroke-width', ribbonWidth.toFixed(1));
      if (this.ribbonShadow) {
        this.ribbonShadow.setAttribute('d', shadowD);
        this.ribbonShadow.setAttribute('stroke-width', (ribbonWidth + 1.5).toFixed(1));
      }
      if (this.ribbonSheen) {
        this.ribbonSheen.setAttribute('d', d);
        this.ribbonSheen.setAttribute('stroke-width', (ribbonWidth * 0.26).toFixed(1));
      }

      this.claspImg.style.transform =
        `translate3d(${slotX.toFixed(2)}px, ${slotY.toFixed(2)}px, 0) ` +
        `rotate(${claspAngle.toFixed(2)}deg)`;
    } else if (this.strap) {
      const targetY = Math.max(24, L + slotY);
      const aimAngle = Math.max(-56, Math.min(56, -Math.atan2(slotX, targetY) * (180 / Math.PI)));
      const strapScaleY = Math.max(0.6, Math.min(2.6, Math.hypot(slotX, targetY) / L));
      this.strap.style.transform = `rotate(${aimAngle.toFixed(2)}deg) skewX(${this.strapBend.toFixed(2)}deg) scaleX(${strapScaleX.toFixed(4)}) scaleY(${strapScaleY.toFixed(4)})`;
      this.strap.style.opacity = '';
    }

    this.pass.style.transform =
      `perspective(1000px) ` +
      `translate3d(${slotX.toFixed(2)}px, ${slotY.toFixed(2)}px, 0) ` +
      `rotateZ(${this.angle.toFixed(2)}deg) ` +
      `rotateX(${this.tiltX.toFixed(2)}deg) ` +
      `rotateY(${this.tiltY.toFixed(2)}deg)`;
    this.pass.style.opacity = '';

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
    if (Math.abs(speed) < 0.45) return;
    const clamped = Math.max(-5.5, Math.min(5.5, speed * 2.4));
    bodies.forEach((body, idx) => {
      if (Math.abs(body.vel) < 34) {
        const dir = idx % 2 === 0 ? 1 : -1;
        body.impulse(clamped * dir, 0);
      }
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  return () => {
    window.removeEventListener('scroll', onScroll);
    bodies.forEach(body => body.destroy());
  };
}
