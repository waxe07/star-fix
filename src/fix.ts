/**
 * A sent message whose words can be corrected in place. The word from the input field travels to the bubble in one piece and lands on the wrong one,
 * the rest of the line moves aside if it has to.
 */
import type { Feed, Item } from './feed';
import { CHECKS } from './feed';
import { clamp, lerp, part, smooth, Spring } from './motion';
import { el } from './screen';

type Box = { x: number; y: number; w: number };
type Word = { node: HTMLElement; dx: Spring; dy: Spring };
const PAD = 4, TALL = 24;
/** Colours of the chip: in the input field it is as violet as the button next to it, over the bubble it is a bit lighter than the bubble. */
const NEAR = [139, 77, 255], FAR = [166, 122, 255];

export class Fix {
  readonly words: Word[];
  private mark: HTMLElement;
  private chip: HTMLElement;
  private ghost: HTMLElement;
  private glow = new Spring(0, { stiffness: 320, damping: 26 });
  private at = -1;
  private fly?: { p: Spring; from: Box; to: Box; run: number };
  private hand = new Spring(0, { stiffness: 300, damping: 34 });          // the chip gives its place to the text of the bubble
  private stamp = new Spring(1, { stiffness: 200, damping: 26 });
  private late = 0;

  constructor(private phone: HTMLElement, private feed: Feed, readonly item: Item) {
    const span = item.text!.firstElementChild as HTMLElement;
    span.innerHTML = item.m.text!.split(/(\s+)/).map((s) => /\s/.test(s) ? s : '<b class="w"></b>').join('');
    const parts = item.m.text!.split(/\s+/);
    this.words = [...span.querySelectorAll<HTMLElement>('.w')].map((node, i) => { node.textContent = parts[i]; const s = () => { const q = new Spring(0, { stiffness: 260, damping: 27 }); q.unit = 20; return q; }; return { node, dx: s(), dy: s() }; });
    this.mark = el('mark', item.node); item.node.insertBefore(this.mark, item.text!);
    this.ghost = el('ghost', item.node);
    this.chip = el('chip fly', phone); this.chip.style.visibility = 'hidden';
  }
  remove() { this.mark.remove(); this.ghost.remove(); this.chip.remove(); }
  get texts() { return this.words.map((w) => w.node.textContent!); }
  get busy() { return !!this.fly; }

  /** Shows which word is going to change. */
  aim(index: number) {
    if (index >= 0 && index !== this.at && !this.fly) this.at = index;
    this.glow.to(index >= 0 ? 1 : 0);
  }
  /** Is this point of the screen on the word that is lit. */
  hit(x: number, y: number) { if (this.at < 0 || this.glow.target < 1 || this.fly) return false; const b = this.place(this.at); return x > b.x - 12 && x < b.x + b.w + 12 && y > b.y - 12 && y < b.y + TALL + 12; }
  /** Where the chip lies on a word, in points of the screen. */
  private place(i: number): Box { const n = this.words[i].node, t = this.item.text!; return { x: this.item.x + t.offsetLeft + n.offsetLeft - PAD, y: this.feed.screenY(this.item.y) + t.offsetTop + n.offsetTop - 0.5, w: n.offsetWidth + PAD * 2 }; }

  /** from - the word in the input field: its left edge and top, in points of the screen. */
  apply(word: string, from: { x: number; y: number; w: number }) {
    const w = this.words[this.at], old = w.node.textContent!, tail = /[^\p{L}\p{N}]*$/u.exec(old)![0], bare = word.replace(/[^\p{L}\p{N}]+$/u, ''), extra = word.slice(bare.length) || tail;
    const before = this.words.map((q) => ({ x: q.node.offsetLeft, y: q.node.offsetTop })), t = this.item.text!;
    this.ghost.textContent = old; this.ghost.style.transform = `translate(${t.offsetLeft + w.node.offsetLeft}px,${t.offsetTop + w.node.offsetTop}px)`;
    w.node.textContent = bare + extra;
    w.node.style.opacity = '0';
    this.words.forEach((q, i) => { if (i === this.at) return; const x = before[i].x - q.node.offsetLeft, y = before[i].y - q.node.offsetTop; if (x || y) { q.dx.value += x; q.dy.value += y; q.dx.to(0); q.dy.to(0); } });
    this.chip.textContent = bare + extra;
    const p = new Spring(0, { stiffness: 125, damping: 18.5 });
    this.fly = { p, from: { x: from.x - PAD, y: from.y, w: from.w + PAD * 2 }, to: this.place(this.at), run: 0 }; p.to(1);
    this.hand.set(0); this.stamp.set(0); this.stamp.to(0); this.late = 0.42; this.glow.to(1);
    const stamp = this.item.node.querySelector<HTMLElement>('.stamp')!;
    stamp.innerHTML = `<span class="time"><em>edited</em> ${this.item.m.time}${CHECKS}</span>`;
  }

  get resting() { return !this.fly && this.late <= 0 && this.glow.resting && this.stamp.resting && this.words.every((w) => w.dx.resting && w.dy.resting); }
  step(dt: number) {
    this.glow.step(dt); this.stamp.step(dt);
    for (const w of this.words) { w.dx.step(dt); w.dy.step(dt); }
    if (this.late > 0) { this.late -= dt; if (this.late <= 0) this.stamp.to(1); }
    const f = this.fly;
    if (!f) return;
    f.p.step(dt); f.run += dt;
    if (f.p.resting && f.run > 0.75) { this.hand.to(1); this.glow.set(0); this.hand.step(dt); if (this.hand.resting) { this.fly = undefined; this.words[this.at].node.style.opacity = ''; this.at = -1; } }
  }
  draw() {
    const g = Math.max(0, this.glow.value), f = this.fly;
    for (const w of this.words) w.node.style.transform = w.dx.value || w.dy.value ? `translate(${w.dx.value.toFixed(2)}px,${w.dy.value.toFixed(2)}px)` : '';
    if (this.at >= 0) {
      const b = this.place(this.at), top = this.feed.screenY(this.item.y);
      this.mark.style.width = `${b.w}px`;
      this.mark.style.transform = `translate(${(b.x - this.item.x).toFixed(2)}px,${(b.y - top).toFixed(2)}px) scale(${(0.8 + 0.2 * g).toFixed(4)})`;
      if (f) {
        const p = f.p.value, q = clamp(p), h = clamp(this.hand.value), v = clamp(Math.abs(f.p.velocity) / 9), x = lerp(f.from.x, b.x, p), y = lerp(f.from.y, b.y, p), w = lerp(f.from.w, b.w, q);
        const c = NEAR.map((n, i) => Math.round(lerp(n, FAR[i], smooth(part(q, 0.35, 1)))));
        this.chip.style.width = `${w.toFixed(2)}px`;
        this.chip.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${(1 - 0.05 * v + 0.07 * Math.sin(Math.PI * q)).toFixed(4)},${(1 + 0.16 * v + 0.07 * Math.sin(Math.PI * q)).toFixed(4)})`;
        this.chip.style.background = `rgba(${c.join(',')},${(1 - h).toFixed(3)})`;
        this.chip.style.boxShadow = `0 6px 16px rgba(20,0,60,${(0.4 * Math.sin(Math.PI * q)).toFixed(3)})`;
        this.words[this.at].node.style.opacity = h > 0.98 ? '1' : '0';
        this.ghost.style.opacity = String(1 - smooth(part(q, 0.62, 0.92)));
      }
    }
    this.chip.style.visibility = f && this.hand.value < 0.98 ? '' : 'hidden'; this.ghost.style.visibility = f ? '' : 'hidden';
    this.mark.style.opacity = String(clamp(g)); this.mark.style.visibility = g < 0.004 || (f && this.hand.value > 0) ? 'hidden' : '';
    this.item.node.querySelector<HTMLElement>('.stamp')!.style.opacity = String(clamp(this.stamp.value));
  }
}
