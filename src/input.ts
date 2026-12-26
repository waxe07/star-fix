/** The input field over the keyboard: typed text, the cursor, and the round button that sends. */
import { clamp, lerp, part, smooth, Spring } from './motion';
import { el } from './screen';

const ARROW = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M10 16.500v-13M4.500 8.700L10 3.300l5.500 5.400"/></svg>';
const CHECK = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.600l4 4L16 5.800"/></svg>';
export const FIELD = { x: 72, y: 806, w: 258, h: 40, text: 85 };

export class Input {
  text = '';
  readonly node: HTMLElement;
  readonly send: HTMLElement;
  private caret: HTMLElement;
  private hint: HTMLElement;
  private mic: HTMLElement;
  private full = new Spring(0, { stiffness: 420, damping: 32 });
  private done = new Spring(0, { stiffness: 420, damping: 28 });
  private push = new Spring(0, { stiffness: 700, damping: 40 });
  private age = 0;
  /** The text is about to do something else than being sent: the arrow becomes a tick. */
  other = false;

  constructor(field: HTMLElement) {
    this.hint = field.querySelector<HTMLElement>('.hint')!;
    this.mic = field.lastElementChild as HTMLElement;
    this.node = el('typed', field); this.caret = el('caret', field);
    this.send = el('sender', field, `<i>${ARROW}</i><i>${CHECK}</i>`);
    this.draw();
  }
  set(text: string) { this.text = text; this.age = 0; this.write(); }
  /** The word that is going to correct a message gets a chip, the star next to it steps back. */
  private write() {
    const m = /^(\*\s*)(\S+)(\s*)$|^(\S+)(\*)$/.exec(this.text);
    if (!this.other || !m) { this.node.textContent = this.text; return; }
    const span = (cls: string, text: string) => { const s = document.createElement('span'); s.className = cls; s.textContent = text; return s; };
    this.node.replaceChildren(...(m[1] ? [span('star', m[1]), span('aim', m[2]), m[3]] : [span('aim', m[4]), span('star', m[5])]));
  }
  point(on: boolean) { if (this.other !== on) { this.other = on; this.write(); } }
  /** Where the word is on the screen of the phone. */
  word() { const a = this.node.querySelector<HTMLElement>('.aim')!; return { x: this.left + a.offsetLeft, y: FIELD.y + 7.8, w: a.offsetWidth }; }
  private left = FIELD.text;
  type(key: string) { this.set(key === 'del' ? [...this.text].slice(0, -1).join('') : key === 'enter' ? this.text : this.text + key); }
  press(on: boolean) { this.push.to(on ? 1 : 0); }
  /** Is this point on the button, in the coordinates of the field. */
  hit(x: number, y: number) { return this.text !== '' && x > 330 && x < 384 && y > 800 && y < 852; }
  get resting() { return this.full.resting && this.done.resting && this.push.resting; }
  step(dt: number) { this.age += dt; this.full.to(this.text ? 1 : 0); this.done.to(this.other ? 1 : 0); for (const s of [this.full, this.done, this.push]) s.step(dt); }
  draw() {
    const f = clamp(this.full.value, 0, 1.08), d = this.done.value, [arrow, check] = [...this.send.children] as HTMLElement[];
    this.hint.style.visibility = this.text ? 'hidden' : ''; this.hint.style.opacity = String(clamp(1 - f * 1.4));
    this.node.style.setProperty('--aim', clamp(d, 0, 1.1).toFixed(3));
    const w = this.node.offsetWidth, over = Math.max(0, w - 226);
    this.left = FIELD.text - over; this.node.style.transform = `translate(${FIELD.text - over}px,${FIELD.y}px)`; this.node.style.clipPath = `inset(-4px -8px -4px ${over ? over : -8}px)`;
    this.caret.style.transform = `translate(${(FIELD.text + w - over + (w ? 0.5 : -1.5)).toFixed(1)}px,${FIELD.y + 9}px)`;
    this.caret.style.opacity = String(this.age < 0.5 ? 1 : 1 - smooth(part((this.age % 1.06), 0.5, 0.62)) + smooth(part(this.age % 1.06, 0.94, 1.06)));
    this.send.style.transform = `translate(336px,806px) scale(${(lerp(0.4, 1, f) * (1 - 0.1 * this.push.value)).toFixed(4)})`; this.send.style.opacity = String(clamp(f * 1.6)); this.send.style.visibility = f < 0.01 ? 'hidden' : '';
    this.mic.style.opacity = String(clamp(1 - f * 1.6));
    arrow.style.transform = `scale(${clamp(1 - d).toFixed(3)}) rotate(${(-50 * d).toFixed(1)}deg)`; check.style.transform = `scale(${Math.max(0, d).toFixed(3)}) rotate(${(40 * (1 - d)).toFixed(1)}deg)`;
    arrow.style.opacity = String(clamp(1 - d * 1.5)); check.style.opacity = String(clamp(d * 1.5));
  }
}
