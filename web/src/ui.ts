// رندر RTL: منو، صفحهٔ بازی، انتخاب با کمان تایمر، کارت پایان.
import type { Beat, ChoiceView } from './story';
import type { ScenarioId } from './save';

export type EndingInfo = { id: string; name: string };

export type ScenarioCard = {
  id: ScenarioId;
  title: string;
  role: string;
  playable: boolean;
  cover?: string;
  hasSave: boolean;
  endings: EndingInfo[];
  clearedEndings: string[];
};

export type MenuHandlers = {
  onStart: (id: ScenarioId) => void;
  onRestart: (id: ScenarioId) => void;
};

const app = () => document.getElementById('app') as HTMLElement;
const SVG_NS = 'http://www.w3.org/2000/svg';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else node.setAttribute(k, v);
  }
  for (const c of children) node.append(c);
  return node;
}

function artUrl(name: string): string {
  return `${import.meta.env.BASE_URL}art/${name}`;
}

function toFa(n: number): string {
  return String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

// نشان چهارراه: دو خط و چهار نقطهٔ نور.
function crossroadMark(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('class', 'mark');
  svg.setAttribute('aria-hidden', 'true');
  const add = (tag: string, attrs: Record<string, string>) => {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    svg.append(n);
  };
  add('circle', { cx: '32', cy: '32', r: '27', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', opacity: '0.45' });
  add('line', { x1: '32', y1: '5', x2: '32', y2: '59', stroke: 'currentColor', 'stroke-width': '2.4', 'stroke-linecap': 'round', opacity: '0.8' });
  add('line', { x1: '5', y1: '32', x2: '59', y2: '32', stroke: 'currentColor', 'stroke-width': '2.4', 'stroke-linecap': 'round', opacity: '0.8' });
  add('circle', { cx: '32', cy: '32', r: '5.5', fill: '#f2a65a' });
  add('circle', { cx: '32', cy: '12', r: '2.8', fill: '#f2a65a', opacity: '0.75' });
  add('circle', { cx: '52', cy: '32', r: '2.8', fill: '#f2a65a', opacity: '0.55' });
  add('circle', { cx: '12', cy: '32', r: '2.8', fill: '#f2a65a', opacity: '0.55' });
  return svg;
}

export function renderMenu(cards: ScenarioCard[], h: MenuHandlers): void {
  const grid = el(
    'section',
    { class: 'cards', 'aria-label': 'سناریوها' },
    cards.map((c) => {
      const cleared = new Set(c.clearedEndings);
      const seen = c.endings.filter((e) => cleared.has(e.id)).length;
      const total = c.endings.length;
      const dots = el(
        'div',
        { class: 'dots', 'aria-hidden': 'true' },
        c.endings.map((e) => el('span', { class: cleared.has(e.id) ? 'dot on' : 'dot' })),
      );
      const status = el('p', { class: 'card-progress' }, [
        dots,
        el('span', { class: seen ? '' : 'muted' }, [
          seen ? `${toFa(seen)} از ${toFa(total)} پایان` : 'هنوز پایانی ندیده‌ای',
        ]),
      ]);
      const cover = el('div', { class: 'card-cover' });
      if (c.cover) cover.style.backgroundImage = `url("${artUrl(c.cover)}")`;

      if (!c.playable) {
        return el('article', { class: 'card card-locked' }, [
          cover,
          el('div', { class: 'card-body' }, [
            el('h2', {}, [c.title]),
            el('p', { class: 'card-role' }, [c.role]),
            el('p', { class: 'card-soon' }, ['به‌زودی']),
          ]),
        ]);
      }
      const actions: Node[] = [
        el('button', { class: 'btn primary', type: 'button', 'data-start': c.id }, [
          c.hasSave ? 'ادامه' : 'شروع',
        ]),
      ];
      if (c.hasSave) {
        actions.push(
          el('button', { class: 'btn ghost small', type: 'button', 'data-restart': c.id }, [
            'شروع دوباره',
          ]),
        );
      }
      return el('article', { class: 'card' }, [
        cover,
        el('div', { class: 'card-body' }, [
          el('h2', {}, [c.title]),
          el('p', { class: 'card-role' }, [c.role]),
          status,
          el('div', { class: 'card-actions' }, actions),
        ]),
      ]);
    }),
  );

  const hero = el('header', { class: 'menu-hero' }, [
    el('div', { class: 'brand-row' }, [crossroadMark(), el('h1', { class: 'brand' }, ['چهارراه'])]),
    el('p', { class: 'lede' }, [
      'یک زندگی را برمی‌داری و تا تهش می‌بری. انتخاب‌ها برگشت‌ناپذیرند.',
    ]),
  ]);

  app().replaceChildren(
    hero,
    grid,
    el('footer', { class: 'foot' }, ['چهار سناریو · شانزده پایان · یک چهارراه']),
  );

  app().querySelectorAll<HTMLButtonElement>('[data-start]').forEach((b) =>
    b.addEventListener('click', () => h.onStart(b.dataset.start as ScenarioId)),
  );
  app().querySelectorAll<HTMLButtonElement>('[data-restart]').forEach((b) =>
    b.addEventListener('click', () => h.onRestart(b.dataset.restart as ScenarioId)),
  );
}

export type PlayView = {
  title: string;
  art?: string;
  onExit: () => void;
};

export type PlayRefs = {
  scene: HTMLElement;
  log: HTMLElement;
  choices: HTMLElement;
  layers: HTMLElement[];
  front: number;
  current?: string;
};

export function renderPlay(view: PlayView): PlayRefs {
  const log = el('div', { class: 'log' });
  const choices = el('nav', { class: 'choices', 'aria-label': 'انتخاب‌ها' });
  const layerA = el('div', { class: 'art-layer' });
  const layerB = el('div', { class: 'art-layer' });
  const scene = el('section', { class: 'scene', 'aria-label': 'صحنه' }, [layerA, layerB]);
  const exit = el('button', { class: 'btn ghost small', type: 'button' }, ['خروج به چهارراه']);
  exit.addEventListener('click', view.onExit);

  app().replaceChildren(
    el('header', { class: 'bar' }, [el('span', { class: 'bar-title' }, [view.title]), exit]),
    scene,
    el('div', { class: 'text-wrap' }, [log]),
    choices,
  );
  const refs: PlayRefs = { scene, log, choices, layers: [layerA, layerB], front: 0 };
  setArt(refs, view.art);
  return refs;
}

// تصویر صحنه با محو نرم عوض می‌شود (دو لایهٔ روی‌هم).
export function setArt(refs: PlayRefs, name: string | undefined): void {
  if (!name || name === refs.current) return;
  refs.current = name;
  const next = refs.layers[refs.front];
  const prev = refs.layers[1 - refs.front];
  next.style.backgroundImage = `url("${artUrl(name)}")`;
  next.classList.add('show');
  prev.classList.remove('show');
  refs.front = 1 - refs.front;
}

export function appendBeats(refs: PlayRefs, beats: Beat[]): void {
  for (const b of beats) {
    const line = el('p', { class: b.speaker ? 'line speaker enter' : 'line enter' });
    if (b.speaker) line.append(el('span', { class: 'who' }, [b.speaker]));
    line.append(b.text);
    refs.log.append(line);
  }
  refs.log.scrollTop = refs.log.scrollHeight;
  refs.log.parentElement?.scrollTo({ top: refs.log.parentElement.scrollHeight });
}

/**
 * انتخاب‌ها. تایمر یک کمان نازک است، نه عدد.
 * اگر تایمر تمام شود، onTimeout صدا زده می‌شود (گزینهٔ سکوت، یا آخرین گزینه).
 */
export function renderChoices(
  refs: PlayRefs,
  choices: ChoiceView[],
  onPick: (index: number) => void,
  onTimeout: () => void,
): () => void {
  refs.choices.replaceChildren();
  const timed = choices.find((c) => c.timed)?.timed;
  let raf = 0;
  let stopped = false;

  const lock = () => {
    stopped = true;
    cancelAnimationFrame(raf);
    refs.choices.querySelectorAll('button').forEach((b) => {
      b.disabled = true;
    });
  };

  choices.forEach((c, i) => {
    const btn = el('button', { class: 'choice', type: 'button' }, [c.text]);
    btn.style.animationDelay = `${i * 55}ms`;
    if (c.silence) btn.dataset.silence = '1';
    btn.addEventListener('click', () => {
      if (stopped) return;
      lock();
      onPick(c.index);
    });
    refs.choices.append(btn);
  });

  if (timed) {
    const r = 15;
    const len = 2 * Math.PI * r;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 40 40');
    svg.setAttribute('class', 'arc');
    svg.setAttribute('aria-hidden', 'true');
    const track = document.createElementNS(SVG_NS, 'circle');
    track.setAttribute('cx', '20');
    track.setAttribute('cy', '20');
    track.setAttribute('r', String(r));
    track.setAttribute('class', 'arc-track');
    const bar = document.createElementNS(SVG_NS, 'circle');
    bar.setAttribute('cx', '20');
    bar.setAttribute('cy', '20');
    bar.setAttribute('r', String(r));
    bar.setAttribute('class', 'arc-bar');
    bar.setAttribute('stroke-dasharray', String(len));
    svg.append(track, bar);
    refs.choices.prepend(svg);

    const start = performance.now();
    const total = timed * 1000;
    const tick = (now: number) => {
      if (stopped) return;
      const p = Math.min(1, (now - start) / total);
      bar.setAttribute('stroke-dashoffset', String(len * p));
      if (p >= 1) {
        lock();
        onTimeout();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
  };
}

export function renderEnding(
  scenarioTitle: string,
  endingId: string,
  endingName: string,
  position: string,
  onBack: () => void,
): void {
  app().replaceChildren(
    el('section', { class: 'ending' }, [
      el('p', { class: 'ending-eyebrow' }, ['پایان']),
      el('h2', { class: 'ending-name' }, [endingName]),
      el('p', { class: 'ending-scenario' }, [scenarioTitle]),
      el('p', { class: 'ending-meta' }, [position ? `${position} · ${endingId}` : endingId]),
      el('button', { class: 'btn primary', type: 'button' }, ['بازگشت به چهارراه']),
    ]),
  );
  app().querySelector('.ending button')?.addEventListener('click', onBack);
}

export function renderError(message: string, onBack: () => void): void {
  app().replaceChildren(
    el('section', { class: 'error' }, [
      el('p', {}, [message]),
      el('button', { class: 'btn primary', type: 'button' }, ['بازگشت']),
    ]),
  );
  app().querySelector('.error button')?.addEventListener('click', onBack);
}
