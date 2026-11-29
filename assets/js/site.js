/* Tüm sayfalarda ortak davranışlar */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const base = root.dataset.base || '';
  const fold = s => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  root.classList.add('js');
  window.TZ = { $, $$, calm, fold, base };

  /* Açılır menüler: tıklama, üzerine gelme, Esc ile kapanma */
  const triggers = $$('.nav button[aria-controls]');
  const setOpen = (btn, open) => {
    btn.setAttribute('aria-expanded', open);
    document.getElementById(btn.getAttribute('aria-controls')).hidden = !open;
  };
  const closeAll = except => triggers.forEach(b => b !== except && setOpen(b, false));
  const canHover = matchMedia('(hover:hover)').matches;
  triggers.forEach(btn => {
    const li = btn.parentElement; let timer, openedByHover = 0;
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      if (open && Date.now() - openedByHover < 500) return;
      closeAll(btn); setOpen(btn, !open);
    });
    if (canHover) {
      li.addEventListener('mouseenter', () => { clearTimeout(timer); timer = setTimeout(() => { closeAll(btn); openedByHover = Date.now(); setOpen(btn, true); }, 120); });
      li.addEventListener('mouseleave', () => { clearTimeout(timer); timer = setTimeout(() => setOpen(btn, false), 220); });
    }
    li.addEventListener('focusout', ev => { if (!li.contains(ev.relatedTarget)) setOpen(btn, false); });
  });
  document.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape') return;
    const open = triggers.find(b => b.getAttribute('aria-expanded') === 'true');
    if (open) { setOpen(open, false); open.focus(); }
  });
  document.addEventListener('click', ev => { if (!ev.target.closest('.nav')) closeAll(); });

  /* Diyaloglar */
  $$('[data-open]').forEach(b => b.addEventListener('click', () => document.getElementById(b.dataset.open).showModal()));
  $$('dialog').forEach(d => d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('[data-close]')) d.close(); }));

  /* Arama: dizin assets/js/search-data.js dosyasından gelir */
  const input = $('#ara'), list = $('#ara-sonuc'), status = $('#ara-durum');
  const index = (window.TZ_ARAMA || []).map(([title, type, url]) => ({ title, type, url, key: fold(title + ' ' + type) }));
  const render = () => {
    const words = fold(input.value).split(/\s+/).filter(Boolean);
    const found = words.length ? index.filter(x => words.every(w => x.key.includes(w))) : index.filter(x => x.type === 'Kategori');
    list.replaceChildren(...found.slice(0, 40).map(x => {
      const li = document.createElement('li'), a = document.createElement('a'), name = document.createElement('span'), kind = document.createElement('small');
      a.href = base + x.url; name.textContent = x.title; kind.textContent = x.type; a.append(name, kind); li.append(a); return li;
    }));
    status.textContent = !found.length ? 'Sonuç bulunamadı. Daha kısa bir kelime deneyin.' : found.length > 40 ? found.length + ' sonuçtan ilk 40 tanesi gösteriliyor.' : '';
  };
  input.addEventListener('input', render);
  input.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.preventDefault(); $('#arama').close(); } });
  render();

  /* Yatay şeritler: ok, sürükleme, ilerleme çizgisi */
  $$('[data-rail]').forEach(box => {
    const rail = $('.rail', box), bar = $('.progress i', box), [prev, next] = $$('[data-dir]', box);
    const update = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      const size = max > 1 ? rail.clientWidth / rail.scrollWidth : 1;
      bar.style.width = size * 100 + '%';
      bar.style.left = max > 1 ? (rail.scrollLeft / max) * (1 - size) * 100 + '%' : '0';
      prev.disabled = rail.scrollLeft < 2; next.disabled = rail.scrollLeft > max - 2;
      rail.classList.toggle('grab', max > 1);
    };
    [prev, next].forEach(b => b.addEventListener('click', () => rail.scrollBy({ left: +b.dataset.dir * rail.clientWidth * .8, behavior: calm ? 'auto' : 'smooth' })));
    rail.addEventListener('scroll', update, { passive: true });
    new ResizeObserver(update).observe(rail);
    rail.addEventListener('rail:update', update);
    let start = null, from = 0, moved = false;
    rail.addEventListener('pointerdown', ev => { if (ev.pointerType === 'mouse' && ev.button === 0) { start = ev.clientX; from = rail.scrollLeft; moved = false; } });
    addEventListener('pointermove', ev => {
      if (start === null) return;
      if (Math.abs(ev.clientX - start) > 6) { moved = true; rail.classList.add('dragging'); }
      if (moved) rail.scrollLeft = from - (ev.clientX - start);
    });
    addEventListener('pointerup', () => { start = null; setTimeout(() => rail.classList.remove('dragging'), 0); });
    rail.addEventListener('click', ev => { if (moved) { ev.preventDefault(); moved = false; } }, true);
    rail.addEventListener('dragstart', ev => ev.preventDefault());
  });

  /* Ürün süzgeci */
  const rail = $('#urun-serit');
  $$('.chip').forEach(chip => chip.addEventListener('click', () => {
    $$('.chip').forEach(c => c.setAttribute('aria-pressed', c === chip));
    let n = 0;
    $$('.card', rail).forEach(card => { const ok = chip.dataset.filter === 'hepsi' || card.dataset.cat === chip.dataset.filter; card.hidden = !ok; n += ok; });
    rail.scrollLeft = 0; rail.dispatchEvent(new Event('rail:update'));
    $('#filtre-durum').textContent = n + ' ürün gösteriliyor';
  }));

  /* Materyal gezgini */
  const matLinks = $$('[data-mat]'), matImgs = $$('.mat-stage img');
  matLinks.forEach(link => ['mouseenter', 'focus'].forEach(type => link.addEventListener(type, () => {
    matLinks.forEach(l => l.classList.toggle('on', l === link));
    matImgs.forEach((im, i) => im.classList.toggle('on', i === +link.dataset.mat));
  })));

  /* Video yalnızca istenince yüklenir */
  $('.play')?.addEventListener('click', ev => {
    const v = document.createElement('video');
    v.src = ev.currentTarget.dataset.video; v.controls = true; v.autoplay = true; v.playsInline = true;
    $('#video').replaceChildren(v); v.focus();
  });

  /* Sertifika büyütme */
  $$('.cert').forEach(b => b.addEventListener('click', () => { $('#sertifika-img').src = b.dataset.full; $('#sertifika').showModal(); }));

  /* Görünür olunca: sayaçlar ve başlıklar */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target; io.unobserve(el);
      if (el.classList.contains('unveil')) return el.classList.add('in');
      if (calm) return;
      const end = +el.dataset.count, t0 = performance.now(), pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
      const tick = t => { const k = Math.min((t - t0) / 1600, 1); el.textContent = pre + Math.round(end * (1 - Math.pow(1 - k, 3))) + suf; if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), { rootMargin: '0px 0px -8% 0px' });
    /* kırpılmış başlık gözlemlenebilsin diye ebeveyni izlenir */
    const titles = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { $$('.unveil', e.target).forEach(h => h.classList.add('in')); titles.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.unveil').forEach(el => titles.observe(el.parentElement));
    $$('[data-count]').forEach(el => io.observe(el));
  } else $$('.unveil').forEach(el => el.classList.add('in'));

  /* Taslak: form gönderilmez, hiçbir veri toplanmaz */
  $('#bulten')?.addEventListener('submit', ev => {
    ev.preventDefault();
    $('#form-note').textContent = 'Bu bir tasarım taslağıdır, kayıt gönderilmedi.';
  });

  /* Çerez bildirimi: seçim yalnızca bu oturumda hatırlanır */
  const cookie = $('#cookie'), wa = $('.whatsapp');
  const showCookie = v => { cookie.hidden = !v; wa.hidden = v; };
  const seen = () => { try { return sessionStorage.getItem('tz-cerez'); } catch { return null; } };
  showCookie(!seen());
  $$('[data-cookie]').forEach(b => b.addEventListener('click', () => { showCookie(false); $('#cerez').close(); try { sessionStorage.setItem('tz-cerez', '1'); } catch {} }));

  /* Üst menü ve WhatsApp düğmesi (ana sayfada home.js yönetir) */
  if (!document.body.classList.contains('home')) {
    const header = $('.header'), floating = $('.whatsapp'), footer = $('.footer'), light = document.body.classList.contains('light-top');
    const paint = () => {
      header.classList.toggle('solid', light || scrollY > 40);
      floating.classList.toggle('away', scrollY < innerHeight * .5 || footer.getBoundingClientRect().top < innerHeight * .6);
    };
    addEventListener('scroll', paint, { passive: true }); addEventListener('resize', paint); paint();
  }
})();
