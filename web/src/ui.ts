// رندر RTL: منو، صفحهٔ بازی، انتخاب با کمان تایمر، کارت پایان.
import type { Beat, ChoiceView } from './story';
import type { ScenarioId } from './save';

export type ScenarioCard = {
  id: ScenarioId;
  title: string;
  role: string;
  playable: boolean;
  hasSave: boolean;
  clearedEndings: string[];
};

export type MenuHandlers = {
  onStart: (id: ScenarioId) => void;
  onRestart: (id: ScenarioId) => void;
};

const app = () => document.getElementById('app') as HTMLElement;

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

export function renderMenu(cards: ScenarioCard[], h: MenuHandlers): void {
  const grid = el(
    'section',
    { class: 'cards', 'aria-label': 'سناریوها' },
    cards.map((c) => {
      const status = c.clearedEndings.length
        ? el('p', { class: 'card-cleared' }, [`پایان دیده‌شده: ${c.clearedEndings.length}`])
        : el('p', { class: 'card-cleared muted' }, ['هنوز پایانی ندیده‌ای']);
      if (!c.playable) {
        return el('article', { class: 'card card-locked' }, [
          el('h2', {}, [c.title]),
          el('p', { class: 'card-role' }, [c.role]),
          el('p', { class: 'muted' }, ['به‌زودی']),
        ]);
      }
      const actions: Node[] = [
        el('button', { class: 'btn primary', type: 'button', 'data-start': c.id }, [
          c.hasSave ? 'ادامه' : 'شروع',
        ]),
      ];
      if (c.hasSave) {
        actions.push(
          el('button', { class: 'btn ghost', type: 'button', 'data-restart': c.id }, [
            'شروع دوباره (ذخیرهٔ فعلی سوخته می‌شود)',
          ]),
        );
      }
      return el('article', { class: 'card' }, [
        el('h2', {}, [c.title]),
        el('p', { class: 'card-role' }, [c.role]),
        status,
        el('div', { class: 'card-actions' }, actions),
      ]);
    }),
  );

  app().replaceChildren(
    el('header', { class: 'top' }, [el('h1', { class: 'brand' }, ['چهارراه'])]),
    el('p', { class: 'lede' }, [
      'یک زندگی را برمی‌داری و تا تهش می‌بری. انتخاب‌ها برگشت‌ناپذیرند.',
    ]),
    grid,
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
};

export function renderPlay(view: PlayView): PlayRefs {
  const log = el('div', { class: 'log' });
  const choices = el('nav', { class: 'choices', 'aria-label': 'انتخاب‌ها' });
  const art = el('div', { class: 'art' });
  if (view.art) art.style.backgroundImage = `url("${artUrl(view.art)}")`;
  const scene = el('section', { class: 'scene' }, [art]);
  const exit = el('button', { class: 'btn ghost small', type: 'button' }, ['خروج به چهارراه']);
  exit.addEventListener('click', view.onExit);

  app().replaceChildren(
    el('header', { class: 'bar' }, [el('span', { class: 'bar-title' }, [view.title]), exit]),
    scene,
    el('div', { class: 'text-wrap' }, [log]),
    choices,
  );
  return { scene: art, log, choices };
}

function artUrl(name: string): string {
  return `${import.meta.env.BASE_URL}art/${name}`;
}

export function setArt(refs: PlayRefs, name: string | undefined): void {
  if (name) refs.scene.style.backgroundImage = `url("${artUrl(name)}")`;
}

export function appendBeats(refs: PlayRefs, beats: Beat[]): void {
  for (const b of beats) {
    const line = el('p', { class: b.speaker ? 'line speaker' : 'line' });
    if (b.speaker) line.append(el('span', { class: 'who' }, [b.speaker]));
    line.append(b.text);
    refs.log.append(line);
  }
  refs.log.scrollTop = refs.log.scrollHeight;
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

  for (const c of choices) {
    const btn = el('button', { class: 'choice', type: 'button' }, [c.text]);
    if (c.silence) btn.dataset.silence = '1';
    btn.addEventListener('click', () => {
      stopped = true;
      cancelAnimationFrame(raf);
      onPick(c.index);
    });
    refs.choices.append(btn);
  }

  if (timed) {
    const r = 15;
    const len = 2 * Math.PI * r;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 40 40');
    svg.setAttribute('class', 'arc');
    svg.setAttribute('aria-hidden', 'true');
    const track = document.createElementNS(svg.namespaceURI, 'circle');
    track.setAttribute('cx', '20');
    track.setAttribute('cy', '20');
    track.setAttribute('r', String(r));
    track.setAttribute('class', 'arc-track');
    const bar = document.createElementNS(svg.namespaceURI, 'circle');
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
        stopped = true;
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

export function renderEnding(title: string, endingId: string, onBack: () => void): void {
  app().replaceChildren(
    el('section', { class: 'ending' }, [
      el('p', { class: 'muted' }, ['پایان']),
      el('h2', {}, [title]),
      el('p', { class: 'ending-id muted' }, [endingId]),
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
