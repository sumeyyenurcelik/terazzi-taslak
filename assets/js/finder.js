/* Satış noktası bulucu: il haritası, süzme, en yakın nokta */
(() => {
  const { $, $$, calm, fold } = window.TZ;
  const NS = 'http://www.w3.org/2000/svg';
  const list = $('#liste'), cards = $$('.dealer-card', list), citySel = $('#il'), distSel = $('#ilce'), query = $('#q'),
        nearBtn = $('#yakin'), clearBtn = $('#temizle'), moreBtn = $('#daha'), empty = $('#bos'), status = $('#durum'),
        nearNote = $('#yakin-not'), place = $('#konum-durum'),
        box = $('.map-box'), svg = $('#harita'), bubbleLayer = $('#sayilar'), pinLayer = $('#igneler'),
        title = $('#harita-baslik'), tip = $('#harita-ipucu'), zoomIn = $('#yakinlas'), zoomOut = $('#uzaklas'), whole = $('#tum-harita');
  const geo = JSON.parse(svg.dataset.geo);
  const PAGE = 12;
  const el = (name, attrs) => { const n = document.createElementNS(NS, name); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  const project = (lat, lng) => ({ x: geo.pad + (lng - geo.lon0) * geo.k * geo.s, y: geo.pad + (geo.lat1 - lat) * geo.s });
  const km = (a, b) => {
    const r = x => x * Math.PI / 180, dy = r(b.lat - a.lat), dx = r(b.lng - a.lng);
    const h = Math.sin(dy / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dx / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };
  const distanceText = v => 'Yaklaşık ' + (v < 10 ? v.toFixed(1).replace('.', ',') : Math.round(v)) + ' km';

  const items = cards.map((node, i) => {
    const lat = node.dataset.lat ? +node.dataset.lat : null, lng = node.dataset.lng ? +node.dataset.lng : null;
    return { el: node, i, city: node.dataset.cid, district: node.dataset.district, text: fold(node.dataset.search),
      point: lat === null ? null : { lat, lng, ...project(lat, lng) } };
  });

  const provinces = new Map($$('.il', svg).map(path => {
    const id = path.dataset.il, [x, y] = path.dataset.c.split(',').map(Number), [lat, lng] = path.dataset.ll.split(',').map(Number);
    return [id, { id, path, name: path.dataset.name, x, y, lat, lng, box: path.dataset.box.split(',').map(Number), count: items.filter(d => d.city === id).length }];
  }));

  let limit = PAGE, near = null, active = null, chosen = false;

  /* ---------- harita katmanları ---------- */
  provinces.forEach(p => {
    if (!p.count) return;
    const g = el('g', { class: 'bubble', transform: `translate(${p.x} ${p.y})` }), c = el('circle', { r: 10 }), t = el('text', {});
    t.textContent = p.count; g.append(c, t); bubbleLayer.append(g); p.bubble = g;
  });
  items.filter(d => d.point).forEach(d => {
    const c = el('circle', { class: 'pin', cx: d.point.x.toFixed(1), cy: d.point.y.toFixed(1) });
    const t = el('title', {}); t.textContent = d.el.dataset.title; c.append(t);
    c.addEventListener('click', ev => { ev.stopPropagation(); if (!dragged) pick(d, true); });
    d.pin = c;
  });

  /* ---------- görünüm: yaklaşma, uzaklaşma, sürükleme ---------- */
  const FULL = [0, 0, geo.W, geo.H];
  let view = FULL.slice(), frame = 0, dragged = false;
  /* bir ekran pikselinin harita birimi karşılığı */
  const unit = () => Math.max(view[2] / (svg.clientWidth || 1), view[3] / (svg.clientHeight || 1));
  const zoomed = () => view[2] < FULL[2] * .97;
  const scaleMarks = () => {
    const u = unit(), narrow = svg.clientWidth < 600;
    box.classList.toggle('compact', narrow);
    provinces.forEach(p => {
      if (!p.bubble) return;
      $('circle', p.bubble).setAttribute('r', (11 * u).toFixed(2));
      $('text', p.bubble).style.fontSize = (11.5 * u).toFixed(2) + 'px';
    });
    items.forEach(d => d.pin && d.pin.setAttribute('r', ((d === active ? 10 : narrow ? 5.5 : 7) * u).toFixed(2)));
  };
  const apply = v => {
    view = v; svg.setAttribute('viewBox', v.map(n => n.toFixed(2)).join(' '));
    svg.classList.toggle('zoomed', zoomed()); zoomOut.disabled = whole.disabled = !zoomed(); zoomIn.disabled = view[2] <= FULL[2] / 14;
    scaleMarks();
  };
  const moveTo = target => {
    cancelAnimationFrame(frame);
    if (calm) return apply(target);
    const from = view.slice(), t0 = performance.now();
    const step = t => { const k = Math.min(Math.max((t - t0) / 650, 0), 1), e = 1 - Math.pow(1 - k, 3); apply(from.map((n, i) => n + (target[i] - n) * e)); if (k < 1) frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
  };
  /* verilen alanı, kutunun en-boy oranını koruyarak ortalar */
  const frameArea = (x0, y0, x1, y1) => {
    const ratio = (svg.clientWidth || 16) / (svg.clientHeight || 10);
    let w = Math.max(x1 - x0, 60) * 1.35, h = Math.max(y1 - y0, 40) * 1.35;
    if (w / h < ratio) w = h * ratio; else h = w / ratio;
    if (w >= FULL[2]) return FULL.slice();
    return [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h];
  };
  const zoomBy = factor => {
    const w = Math.min(Math.max(view[2] * factor, FULL[2] / 14), FULL[2]);
    if (w >= FULL[2]) return moveTo(FULL.slice());
    const h = view[3] * w / view[2];
    moveTo([view[0] + (view[2] - w) / 2, view[1] + (view[3] - h) / 2, w, h]);
  };
  zoomIn.addEventListener('click', () => zoomBy(.65));
  zoomOut.addEventListener('click', () => zoomBy(1 / .65));
  let drag = null;
  svg.addEventListener('pointerdown', ev => { dragged = false; if (zoomed() && ev.button === 0) drag = { x: ev.clientX, y: ev.clientY, view: view.slice() }; });
  addEventListener('pointermove', ev => {
    if (!drag) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!dragged && Math.hypot(dx, dy) < 6) return;
    dragged = true; svg.classList.add('dragging'); tip.hidden = true; cancelAnimationFrame(frame);
    const u = unit(), [x, y, w, h] = drag.view;
    apply([Math.min(Math.max(x - dx * u, -w / 2), FULL[2] - w / 2), Math.min(Math.max(y - dy * u, -h / 2), FULL[3] - h / 2), w, h]);
  });
  const endDrag = () => { drag = null; svg.classList.remove('dragging'); };
  addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);

  svg.addEventListener('pointermove', ev => {
    const p = ev.pointerType === 'mouse' && !drag && ev.target.classList.contains('il') && provinces.get(ev.target.dataset.il);
    tip.hidden = !p; if (!p) return;
    const r = box.getBoundingClientRect();
    tip.textContent = p.name + ': ' + (p.count ? p.count + ' satış noktası' : 'satış noktası yok');
    const half = tip.offsetWidth / 2 + 8;
    tip.style.left = Math.min(Math.max(ev.clientX - r.left, half), r.width - half) + 'px';
    tip.style.top = Math.max(ev.clientY - r.top, 48) + 'px';
  });
  svg.addEventListener('pointerleave', () => { tip.hidden = true; });
  provinces.forEach(p => p.path.addEventListener('click', () => { if (!dragged) chooseCity(p.id, true); }));

  /* ---------- liste ---------- */
  const nearest = (from, n) => items.filter(d => d.point).map(d => ({ d, km: km(from, d.point) })).sort((a, b) => a.km - b.km).slice(0, n);
  const words = () => fold(query.value).split(/\s+/).filter(Boolean);
  const state = () => {
    if (near) return { found: near.map(n => n.d), distances: near, mode: 'near' };
    const w = words(), p = provinces.get(citySel.value);
    if (p && !p.count && !w.length) { const d = nearest(p, 3); return { found: d.map(n => n.d), distances: d, mode: 'none', province: p }; }
    return { found: items.filter(d => (!citySel.value || d.city === citySel.value) && (!distSel.value || d.district === distSel.value) && w.every(x => d.text.includes(x))), mode: 'filter', province: p };
  };

  const render = (move = true) => {
    const { found, distances, mode, province } = state();
    const shown = distances ? found : found.slice(0, limit);
    (distances ? [...found, ...items.filter(d => !found.includes(d))] : items).forEach(d => list.insertBefore(d.el, empty));
    items.forEach(d => {
      d.el.hidden = !shown.includes(d);
      d.el.classList.toggle('on', d === active);
      const badge = $('.distance', d.el), n = distances && distances.find(x => x.d === d);
      badge.hidden = !n; if (n) badge.textContent = distanceText(n.km);
    });
    empty.hidden = found.length > 0;
    moreBtn.hidden = Boolean(distances) || found.length <= shown.length;
    moreBtn.textContent = 'Daha fazla göster (' + (found.length - shown.length) + ')';
    const filtered = Boolean(near || citySel.value || query.value.trim());
    clearBtn.hidden = !filtered;
    nearNote.hidden = mode !== 'none';
    if (mode === 'none') nearNote.textContent = province.name + ' ilinde kayıtlı satış noktası yok. İl merkez alanına en yakın 3 satış noktasını gösteriyoruz. Mesafeler kuş uçuşudur.';
    status.textContent = mode === 'near' ? 'Size en yakın ' + found.length + ' satış noktası'
      : mode === 'none' ? province.name + ' yakınında ' + found.length + ' satış noktası'
      : (province ? province.name + ': ' : '') + found.length + ' satış noktası';

    /* harita */
    provinces.forEach(p => {
      p.path.classList.toggle('on', p === province);
      if (p.bubble) p.bubble.style.display = filtered && found.some(d => d.city === p.id && d.point) ? 'none' : '';
    });
    const pins = filtered ? found.filter(d => d.point) : [];
    pinLayer.replaceChildren(...pins.filter(d => d !== active).map(d => d.pin), ...(active && active.point ? [active.pin] : []));
    items.forEach(d => d.pin && d.pin.classList.toggle('on', d === active));
    title.textContent = status.textContent === '' ? 'Türkiye' : filtered ? status.textContent : 'Türkiye: ' + items.length + ' satış noktası';
    if (!move) return scaleMarks();
    if (!filtered) return moveTo(FULL.slice());
    const xs = pins.map(d => d.point.x), ys = pins.map(d => d.point.y);
    if (province) { const [x, y, w, h] = province.box; xs.push(x, x + w); ys.push(y, y + h); }
    moveTo(xs.length ? frameArea(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)) : FULL.slice());
    scaleMarks();
  };

  const fillDistricts = () => {
    const names = [...new Set(items.filter(d => d.city === citySel.value && d.district).map(d => d.district))].sort((a, b) => a.localeCompare(b, 'tr'));
    distSel.replaceChildren(new Option('Tüm ilçeler', ''), ...names.map(n => new Option(n, n)));
    distSel.disabled = !citySel.value || !names.length;
  };
  const reset = () => { near = null; limit = PAGE; active = null; place.textContent = ''; };
  const setHash = () => history.replaceState(null, '', citySel.value ? '#il=' + citySel.value : location.pathname + location.search);
  const chooseCity = (id, fromMap) => {
    reset(); query.value = ''; citySel.value = id; fillDistricts(); render(); setHash();
    if (fromMap && matchMedia('(max-width: 1099px)').matches) status.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  };
  const clearAll = () => { reset(); citySel.value = ''; query.value = ''; fillDistricts(); render(); setHash(); };

  /* haritadan ya da karttan bir mağaza seçmek */
  const pick = (d, fromMap) => {
    active = d;
    if (fromMap) {
      if (!near && !state().found.includes(d)) { query.value = ''; citySel.value = d.city; fillDistricts(); }
      limit = items.length; render(false);
      d.el.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
    } else {
      render(false);
      moveTo(frameArea(d.point.x - 30, d.point.y - 20, d.point.x + 30, d.point.y + 20));
      box.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
    }
  };

  citySel.addEventListener('change', () => chooseCity(citySel.value));
  distSel.addEventListener('change', () => { reset(); render(); });
  query.addEventListener('input', () => { reset(); render(); });
  moreBtn.addEventListener('click', () => { const first = state().found[limit]; limit += PAGE; render(false); if (first) $('a', first.el).focus({ preventScroll: true }); });
  $$('[data-clear]').forEach(b => b.addEventListener('click', () => { clearAll(); citySel.focus(); }));
  whole.addEventListener('click', clearAll);
  $$('[data-show]').forEach(b => b.addEventListener('click', () => pick(items[+b.dataset.show], false)));

  nearBtn.addEventListener('click', () => {
    const fail = text => { place.textContent = text; nearBtn.disabled = false; };
    if (!navigator.geolocation) return fail('Tarayıcınız konum paylaşımını desteklemiyor. Şehrinizi seçerek arayabilirsiniz.');
    nearBtn.disabled = true; place.textContent = 'Konumunuz alınıyor…';
    navigator.geolocation.getCurrentPosition(pos => {
      citySel.value = ''; query.value = ''; fillDistricts(); active = null;
      near = nearest({ lat: pos.coords.latitude, lng: pos.coords.longitude }, 3);
      nearBtn.disabled = false; place.textContent = 'Konumunuz yalnızca tarayıcınızda hesaplandı. Mesafeler kuş uçuşudur.'; render();
    }, err => fail(err.code === 1 ? 'Konum izni verilmedi. Tarayıcı ayarlarından izin verin ya da şehrinizi seçin.' : 'Konumunuz alınamadı. Şehrinizi seçerek arayabilirsiniz.'), { timeout: 10000 });
  });

  const fromHash = () => {
    const m = location.hash.match(/^#il=(\d+)$/);
    if (m && provinces.has(m[1])) { reset(); query.value = ''; citySel.value = m[1]; fillDistricts(); render(); }
  };
  addEventListener('hashchange', fromHash);
  let width = 0;
  new ResizeObserver(() => { if (svg.clientWidth !== width) { width = svg.clientWidth; render(); } }).observe(box);
  fillDistricts(); render(); fromHash();
})();
