// Componente orologio analogico in SVG, riutilizzabile da tutti i giochi.
import { normalize, handAngles, pointerAngle, angleDelta, snap } from './time.js';

const NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  parent?.appendChild(e);
  return e;
}

function polar(r, deg) {
  const a = ((deg - 90) * Math.PI) / 180;
  return [r * Math.cos(a), r * Math.sin(a)];
}

const DEFAULTS = {
  time: 0,              // minuti 0..719
  step: 1,              // aggancio al rilascio: 60, 30, 15, 5, 1
  interactive: false,   // lancette trascinabili
  showNumbers: true,    // numeri delle ore 1..12
  showMinuteRing: false,// anello esterno 0, 5, 10, ... 55
  showSweep: false,     // spicchio blu dei minuti passati
  onGrab: null,         // (hand) => {}
  onInput: null,        // (time) => {} durante il trascinamento
  onTick: null,         // () => {} quando si supera una tacca
  onChange: null,       // (time) => {} dopo il rilascio e l'aggancio
};

export class Clock {
  constructor(container, options = {}) {
    this.o = { ...DEFAULTS, ...options };
    this.t = normalize(this.o.time);
    this.shown = this.t;
    this.drag = null;
    this.raf = 0;
    this.svg = el('svg', { viewBox: '-125 -125 250 250', class: 'clock', role: 'img', 'aria-label': 'Orologio' });
    container.appendChild(this.svg);
    this.build();
    this.setOptions({});
    this.render(this.t);
    this.bind();
  }

  build() {
    const s = this.svg;
    this.ring = el('g', { class: 'minute-ring' }, s);
    for (let m = 0; m < 60; m += 5) {
      const [x, y] = polar(114, m * 6);
      el('text', { x, y, dy: '0.35em', 'text-anchor': 'middle' }, this.ring).textContent = m;
    }
    el('circle', { r: 100, class: 'face' }, s);
    this.sweep = el('path', { class: 'sweep' }, s);
    const ticks = el('g', { class: 'ticks' }, s);
    for (let i = 0; i < 60; i++) {
      const major = i % 5 === 0;
      const [x1, y1] = polar(major ? 85 : 91, i * 6);
      const [x2, y2] = polar(95, i * 6);
      el('line', { x1, y1, x2, y2, class: major ? 'tick major' : 'tick' }, ticks);
    }
    this.numbers = el('g', { class: 'numbers' }, s);
    for (let h = 1; h <= 12; h++) {
      const [x, y] = polar(71, h * 30);
      el('text', { x, y, dy: '0.35em', 'text-anchor': 'middle' }, this.numbers).textContent = h;
    }
    this.ghost = el('g', { class: 'ghost' }, s);
    this.ghostHour = el('line', { x1: 0, y1: 0, x2: 0, y2: -46, class: 'ghost-hour' }, this.ghost);
    this.ghostMinute = el('line', { x1: 0, y1: 0, x2: 0, y2: -86, class: 'ghost-minute' }, this.ghost);
    this.ghost.style.display = 'none';
    this.hourHand = el('g', { class: 'hand hour' }, s);
    el('line', { x1: 0, y1: 12, x2: 0, y2: -46, class: 'hand-body' }, this.hourHand);
    el('circle', { cx: 0, cy: -46, r: 9, class: 'hand-knob' }, this.hourHand);
    this.minuteHand = el('g', { class: 'hand minute' }, s);
    el('line', { x1: 0, y1: 14, x2: 0, y2: -86, class: 'hand-body' }, this.minuteHand);
    el('circle', { cx: 0, cy: -86, r: 6.5, class: 'hand-knob' }, this.minuteHand);
    el('circle', { r: 7, class: 'pin' }, s);
  }

  setOptions(opts) {
    Object.assign(this.o, opts);
    this.svg.classList.toggle('interactive', !!this.o.interactive);
    this.ring.style.display = this.o.showMinuteRing ? '' : 'none';
    this.numbers.style.display = this.o.showNumbers ? '' : 'none';
    this.sweep.style.display = this.o.showSweep ? '' : 'none';
    this.render(this.shown);
  }

  get time() { return this.t; }

  /** Lancette trasparenti che mostrano dove andare (aiuto). null per nasconderle. */
  setGhost(total) {
    if (total == null) { this.ghost.style.display = 'none'; return; }
    const { hour, minute } = handAngles(total);
    this.ghostHour.setAttribute('transform', `rotate(${hour})`);
    this.ghostMinute.setAttribute('transform', `rotate(${minute})`);
    this.ghost.style.display = '';
  }

  setTime(total, { animate = false } = {}) {
    if (animate) return this.animateTo(total);
    cancelAnimationFrame(this.raf);
    this.t = normalize(total);
    this.render(this.t);
    return Promise.resolve();
  }

  render(total) {
    this.shown = normalize(total);
    const { hour, minute } = handAngles(this.shown);
    this.hourHand.setAttribute('transform', `rotate(${hour})`);
    this.minuteHand.setAttribute('transform', `rotate(${minute})`);
    if (this.o.showSweep) {
      const m = this.shown % 60;
      if (m < 0.05) this.sweep.setAttribute('d', '');
      else {
        const [x, y] = polar(95, m * 6);
        this.sweep.setAttribute('d', `M0 0 L0 -95 A95 95 0 ${m > 30 ? 1 : 0} 1 ${x} ${y} Z`);
      }
    }
  }

  animateTo(target, ms = 250) {
    cancelAnimationFrame(this.raf);
    target = normalize(target);
    const from = this.shown;
    let d = normalize(target - from);
    if (d > 360) d -= 720;
    this.t = target;
    if (Math.abs(d) < 0.001) { this.render(target); return Promise.resolve(); }
    const dur = Math.min(900, ms + Math.abs(d) * 1.5);
    return new Promise(resolve => {
      const t0 = performance.now();
      const frame = now => {
        const k = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - k, 3);
        this.render(from + d * e);
        if (k < 1) this.raf = requestAnimationFrame(frame);
        else { this.render(target); resolve(); }
      };
      this.raf = requestAnimationFrame(frame);
    });
  }

  // --- interazione touch / mouse (Pointer Events) ---

  bind() {
    const s = this.svg;
    s.addEventListener('pointerdown', e => this.down(e));
    s.addEventListener('pointermove', e => this.move(e));
    s.addEventListener('pointerup', e => this.up(e));
    s.addEventListener('pointercancel', e => this.up(e));
    s.addEventListener('lostpointercapture', e => this.up(e));
  }

  local(e) {
    const pt = this.svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    return pt.matrixTransform(this.svg.getScreenCTM().inverse());
  }

  pickHand(p) {
    const a = pointerAngle(p.x, p.y);
    const r = Math.hypot(p.x, p.y);
    const { hour, minute } = handAngles(this.t);
    const dh = Math.abs(angleDelta(a, hour));
    const dm = Math.abs(angleDelta(a, minute));
    if (Math.abs(dh - dm) < 20) return r < 55 ? 'hour' : 'minute'; // lancette sovrapposte: decide la distanza dal centro
    return dh < dm ? 'hour' : 'minute';
  }

  unit(hand) {
    return hand === 'minute' ? Math.max(this.o.step, 5) : 60;
  }

  down(e) {
    if (!this.o.interactive || this.drag) return;
    const p = this.local(e);
    const r = Math.hypot(p.x, p.y);
    if (r < 6 || r > 124) return;
    e.preventDefault();
    cancelAnimationFrame(this.raf);
    this.t = this.shown;
    const hand = this.pickHand(p);
    this.drag = { id: e.pointerId, hand, boundary: Math.floor(this.t / this.unit(hand)) };
    try { this.svg.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    (hand === 'hour' ? this.hourHand : this.minuteHand).classList.add('grabbed');
    this.o.onGrab?.(hand);
    this.follow(p);
  }

  move(e) {
    if (!this.drag || e.pointerId !== this.drag.id) return;
    e.preventDefault();
    this.follow(this.local(e));
  }

  follow(p) {
    const a = pointerAngle(p.x, p.y);
    const { hour, minute } = handAngles(this.t);
    const delta = this.drag.hand === 'minute' ? angleDelta(minute, a) / 6 : angleDelta(hour, a) * 2;
    this.t = normalize(this.t + delta);
    this.render(this.t);
    const b = Math.floor(this.t / this.unit(this.drag.hand));
    if (b !== this.drag.boundary) {
      this.drag.boundary = b;
      this.o.onTick?.();
    }
    this.o.onInput?.(this.t);
  }

  up(e) {
    if (!this.drag || e.pointerId !== this.drag.id) return;
    this.drag = null;
    try { if (this.svg.hasPointerCapture(e.pointerId)) this.svg.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    this.hourHand.classList.remove('grabbed');
    this.minuteHand.classList.remove('grabbed');
    this.animateTo(snap(this.t, this.o.step)).then(() => this.o.onChange?.(this.t));
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.svg.remove();
  }
}
