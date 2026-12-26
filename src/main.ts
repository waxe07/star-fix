/**
 * Telegram for iOS where "*word" really corrects a message. While it is typed, the word it is meant for lights up in the bubble. Sent, it goes there
 * and takes the place of the mistake instead of becoming one more message.
 */
import { CHAT, message, REPLY } from './chat';
import { H, W, type Feed } from './feed';
import { Fix } from './fix';
import { settled } from './glass';
import { ICONS } from './icons';
import { Input } from './input';
import { Keyboard, KEYS_TOP } from './keyboard';
import { match } from './match';
import { clamp, Tracker } from './motion';
import { backButton, chatScreen, el, title } from './screen';

if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) document.body.classList.add('apple');
const phone = document.getElementById('phone')!, bare = new URLSearchParams(location.search).has('bare');
const UP = 806 - (KEYS_TOP - 48);                  // pt: how far the keyboard pushes the input field

let clock = 0, off = false, feed: Feed, field: HTMLElement, input: Input, keys: Keyboard, fix: Fix, found = -1;
let plan: { at: number; run: () => void }[] = [];

async function start() {
  await document.fonts.ready;
  let root: HTMLElement;
  ({ feed, field, root } = chatScreen(phone));
  input = new Input(field);
  keys = new Keyboard(root!, type);
  title(phone); backButton(phone);
  el('island', phone); el('clock', phone, '11:59'); el('system', phone, ICONS.system);
  aimAt();
  listen(); fit(); wake();
  Object.assign(window, { __settled: settled, __match: match, __scene: { feed, input, keys, again, get fix() { return fix; }, get running() { return running; } }, __ready: true });
}
/** The last message of my own is the one to correct. */
function aimAt() { fix?.remove(); const own = feed.items.filter((it) => it.m.mine && it.text); fix = new Fix(phone, feed, own[own.length - 1]); }

function type(key: string) {
  if (key === 'enter') { send(); return; }
  input.type(key);
  if (!input.text) off = false;
  look();
}
/** Which word of the last message is meant now, if any. */
function look() {
  if (fix.busy) return;
  const m = off ? undefined : match(input.text, fix.texts, found);
  if (m && m.index !== found) navigator.vibrate?.(6);
  found = m?.index ?? -1;
  fix.aim(found); input.point(found >= 0);
}
function send() {
  const text = input.text.trim();
  if (!text) return;
  if (found >= 0) {
    const word = text.replace(/^\*\s*|\*$/g, '');
    const b = input.word();
    fix.apply(word, { ...b, y: b.y - UP * keys.open.value });
    navigator.vibrate?.(12);
    plan.push({ at: clock + 1.5, run: () => feed.append(message('Today', REPLY)) });
  } else {
    feed.append({ who: 'w', mine: true, time: '11:59', minute: 719, day: 'Today', text });
    plan = []; aimAt();
  }
  input.point(false); input.set(''); found = -1; off = false; keys.shift = true;
}
/** For the loop of the video: the same conversation once more, further down. */
function again() {
  const from = feed.scroll.value, last = feed.items[feed.items.length - 1];
  feed.veil = { from: feed.items.length, at: from };
  if (last.m.mine) feed.append(message('Today', REPLY)).born.set(1);
  for (const m of CHAT.messages) feed.append(m).born.set(1);
  feed.lift.set(0); feed.scroll.place(from);
  aimAt();
  wake();
}

function frame(dt: number) {
  clock += dt;
  for (const p of plan.filter((q) => q.at <= clock)) p.run();
  plan = plan.filter((q) => q.at > clock);
  keys.step(dt); input.step(dt); feed.step(dt); fix.step(dt);
  const up = UP * clamp(keys.open.value, 0, 1.1);
  feed.rise = up;
  field.style.transform = `translateY(${(-up).toFixed(2)}px)`;
  feed.draw(); keys.draw(); input.draw(); fix.draw();
}

// ---------- touch and a real keyboard ----------
type Grab = { kind: 'key' | 'send' | 'tap' | 'scroll' | 'idle'; key?: ReturnType<Keyboard['under']>; x: number; y: number; last: number; track: Tracker };
let grab: Grab | undefined;
const local = (e: PointerEvent): [number, number] => { const b = phone.getBoundingClientRect(), k = b.width / W; return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; };

function listen() {
  phone.addEventListener('pointerdown', (e) => {
    if (grab) return;
    const [x, y] = local(e), up = UP * keys.open.target;
    phone.setPointerCapture(e.pointerId);
    grab = { kind: 'idle', x, y, last: y, track: new Tracker() };
    const key = keys.under(x, y);
    if (key) { grab.kind = 'key'; grab.key = key; keys.press(key); } else if (input.hit(x, y + up)) { grab.kind = 'send'; input.press(true); } else if (y > 112) { grab.kind = 'tap'; if (y < 800 - up) { grab.track.reset(y, performance.now()); feed.scroll.grab(); } }
    wake();
  });
  phone.addEventListener('pointermove', (e) => {
    if (!grab) return;
    const [x, y] = local(e);
    grab.track.push(y, performance.now());
    if (grab.kind === 'tap' && Math.hypot(x - grab.x, y - grab.y) > 8) grab.kind = 'scroll';
    if (grab.kind === 'scroll') feed.scroll.drag(grab.last - y);
    grab.last = y;
    wake();
  });
  const finish = (e: PointerEvent) => {
    if (!grab) return;
    const g = grab, [x, y] = local(e);
    grab = undefined;
    if (g.kind === 'key') keys.release(g.key!);
    if (g.kind === 'send') { input.press(false); if (input.hit(x, y + UP * keys.open.target)) send(); }
    if (g.kind === 'tap' || g.kind === 'scroll') feed.scroll.release(g.kind === 'scroll' ? -g.track.velocity(performance.now()) : 0);
    if (g.kind === 'tap' && fix.hit(x, y)) { off = true; look(); }      // the lit word was not the one: the text goes out as an ordinary message
    else if (g.kind === 'tap') keys.open.to(y > 780 - UP * keys.open.target ? 1 : 0);
    wake();
  };
  phone.addEventListener('pointerup', finish);
  phone.addEventListener('pointercancel', finish);
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Backspace') type('del'); else if (e.key === 'Enter') type('enter'); else if (e.key.length === 1) { e.preventDefault(); type(e.key); } else return;
    wake();
  });
}

// ---------- the loop runs only while something moves ----------
let running = false, last = 0;
function wake() {
  if (running || !fix) return;
  running = true; last = 0;
  requestAnimationFrame(loop);
}
function loop(now: number) {
  frame(last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60);
  last = now;
  if (grab || plan.length || keys.open.target || !keys.resting || !input.resting || !feed.resting || !fix.resting) requestAnimationFrame(loop); else running = false;      // the cursor blinks while the keyboard is open
}

/** On a computer - a phone in a frame, on a phone - the whole screen. */
function fit() {
  const w = innerWidth, h = innerHeight, wide = !bare && w > 520, k = bare ? 1 : wide ? Math.min(1.15, (h - 60) / (H + 24)) : Math.min(w / W, h / H);
  document.body.classList.toggle('framed', wide);
  document.body.classList.toggle('film', bare);          // recording without a graphics card: the blur needs a page to the right of the screen
  phone.style.transform = k === 1 ? '' : `scale(${k})`;
  if (bare) phone.style.cssText = 'left:0;top:0;margin:0';
}
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('resize', () => { fit(); wake(); });
start();
