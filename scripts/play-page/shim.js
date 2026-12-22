// Runs before the app inside the play page. It lets the app live in a folder, starts it on the
// chosen level with a throw-away list, and tells the page around it what happened.
{
  const tell = (what, more) => parent.postMessage({ donnut: what, ...more }, '*');
  window.__B = new URL('.', location.href).href;
  let play = null;
  try { play = JSON.parse(window.name || 'null'); } catch {}
  addEventListener('error', (e) => tell('error', { text: String(e.message).slice(0, 200) }));

  // the drawing engine was already fetched by the page around us
  const real = window.fetch.bind(window);
  window.fetch = (url, ...rest) => {
    try {
      const engine = parent.engine;
      if (engine && String(url.url || url).endsWith('canvaskit.wasm')) return engine.then((b) => new Response(b.slice(0), { headers: { 'Content-Type': 'application/wasm' } }), () => real(url, ...rest));
    } catch {}
    return real(url, ...rest);
  };

  if (play) {
    // level test: nothing here is saved, and your own lists are never touched
    const now = Date.now();
    const words = ['Milk', 'Bread', 'Eggs', 'Donuts', 'Coffee', 'Butter', 'Apples'];
    const colors = ['#FCF5A5', '#FFD8E6', '#D6EDF7', '#DFF3D6', '#FFE2C4'];
    const list = {
      id: 'level' + play.style + play.level, name: 'Groceries', color: colors[play.level % 5], isGrocery: true, version: 1, createdAt: now, updatedAt: now,
      members: [{ id: 'me', name: 'Me', role: 'owner' }],
      items: words.map((text, i) => ({ id: 'i' + play.level + i, text, done: true, createdAt: now, updatedAt: now, updatedBy: 'me' })),
    };
    const seen = play.level > 1;
    const data = new Map([['donnut:state:v1', JSON.stringify({
      profile: { id: 'me', name: 'Me' }, lists: [list], trash: [],
      game: { streak: play.level - 1, best: play.level - 1, throws: 0, hits: 0, swishes: 0, rounds: 0 },
      tips: { menu: true, room: seen, sling: seen },
      settings: { sound: true, storeReminders: false, autoStores: false, pinnedStores: [], autoStoresCache: [], throwStyle: play.style },
    })]]);
    let over = false;
    const memory = {
      getItem: (k) => (data.has(k) ? data.get(k) : null),
      setItem: (k, v) => {
        data.set(k, String(v));
        if (over || !k.endsWith('state:v1')) return;
        try {
          const s = JSON.parse(v);
          if (s.trash.length) { over = true; tell('result', { hit: !!s.trash[0].hit, swish: !!s.trash[0].swish }); }
        } catch {}
      },
      removeItem: (k) => data.delete(k), clear: () => data.clear(), key: (i) => [...data.keys()][i] ?? null, get length() { return data.size; },
    };
    Object.defineProperty(window, 'localStorage', { configurable: true, value: memory });
    window.__go = () => history.replaceState(null, '', '/toss/' + list.id);
    let left = false;
    setInterval(() => {
      if (!window.__went || left || location.pathname.startsWith('/toss')) return;
      left = true;
      tell('left');
    }, 120);
  } else {
    window.__go = () => history.replaceState(null, '', '/');
  }
  const look = setInterval(() => {
    const root = document.getElementById('root');
    if (root && root.textContent.trim()) { clearInterval(look); tell('ready'); }
  }, 80);
}
