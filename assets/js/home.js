/* Yalnızca ana sayfa */
(() => {
  const { $, $$, calm } = window.TZ;
  const root = document.documentElement;
  const clamp = v => Math.min(Math.max(v, 0), 1);

  $('#sehir-sec').addEventListener('submit', ev => { ev.preventDefault(); const v = $('#ana-il').value; location.href = 'satis-noktalari.html' + (v ? '#il=' + v : ''); });

  /* Açılış görselleri */
  const slides = $$('.hero-slide'), dots = $$('[data-slide]'), dotBox = $('.dots'), pause = $('#pause');
  let current = 0;
  const show = i => {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, k) => { s.classList.toggle('on', k === current); s.setAttribute('aria-hidden', k !== current); });
    dots.forEach((d, k) => d.setAttribute('aria-current', k === current));
  };
  dots.forEach((d, k) => { d.addEventListener('click', () => show(k)); d.addEventListener('animationend', () => show(k + 1)); });
  pause.addEventListener('click', () => {
    const on = dotBox.classList.toggle('paused'); pause.setAttribute('aria-pressed', on);
    pause.setAttribute('aria-label', on ? 'Görsel geçişini başlat' : 'Görsel geçişini durdur');
    $('path', pause).setAttribute('d', on ? 'M8 5l11 7-11 7Z' : 'M9 6v12M15 6v12');
  });
  if (calm) pause.hidden = true;
  $('#mq').addEventListener('click', ev => {
    const on = $('.marquee').classList.toggle('stop');
    ev.currentTarget.setAttribute('aria-pressed', on); ev.currentTarget.textContent = on ? 'Akışı başlat' : 'Akışı durdur';
  });
  if (calm) $('#mq').hidden = true;

  /* Manifesto kelimeleri */
  const para = $('[data-words]');
  if (!calm) [...para.childNodes].forEach(node => {
    if (node.nodeType !== 3) { node.classList.add('w'); return; }
    const frag = document.createDocumentFragment();
    node.textContent.split(/(\s+)/).forEach(part => {
      if (!part.trim()) return frag.append(part);
      const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.append(s);
    });
    node.replaceWith(frag);
  });
  const words = $$('.w', para);

  /* Kaydırmaya bağlı hareketler (tek döngü) */
  const header = $('.header'), hero = $('.hero'), frame = $('.frame'), gallery = $('.gallery'), track = $('.track'),
        galBar = $('.gallery-bar i'), grow = $('[data-grow]'), layers = $$('[data-parallax]'), wa = $('.whatsapp'), footer = $('.footer');
  const wide = matchMedia('(min-width: 961px) and (min-height: 660px)');
  let distance = 0;
  const measure = () => {
    const pin = wide.matches && !calm;
    gallery.classList.toggle('pinned', pin);
    track.style.transform = ''; gallery.style.height = '';
    if (pin) { track.scrollLeft = 0; distance = Math.max(track.scrollWidth - root.clientWidth, 0); gallery.style.height = innerHeight + distance + 'px'; }
    paint();
  };
  const paint = () => {
    const vh = innerHeight;
    header.classList.toggle('solid', scrollY > 40);
    wa.classList.toggle('away', scrollY < vh * .6 || footer.getBoundingClientRect().top < vh * .4);
    if (!calm) {
      frame.style.setProperty('--p', clamp(scrollY / (hero.offsetHeight * .6)));
      const pr = para.getBoundingClientRect();
      const k = clamp((vh * .88 - pr.top) / (pr.height + vh * .36)) * words.length;
      words.forEach((w, i) => w.style.opacity = .16 + .84 * clamp(k - i));
      grow.style.setProperty('--p', clamp((vh - grow.getBoundingClientRect().top) / (vh * .85)));
      layers.forEach(l => { const r = l.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < vh) l.style.setProperty('--y', ((r.top + r.height / 2 - vh / 2) * -.06).toFixed(1) + 'px'); });
    }
    if (gallery.classList.contains('pinned')) {
      const p = clamp(-gallery.getBoundingClientRect().top / (distance || 1));
      track.style.transform = `translate3d(${-p * distance}px,0,0)`; galBar.style.transform = `scaleX(${p})`;
    }
  };
  let queued = false;
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(); }); } }, { passive: true });
  addEventListener('resize', measure);
  track.addEventListener('scroll', () => { if (!gallery.classList.contains('pinned')) galBar.style.transform = `scaleX(${clamp(track.scrollLeft / (track.scrollWidth - track.clientWidth || 1))})`; }, { passive: true });
  /* Klavyeyle gezinirken sabitlenen şeritte odaklanan kart görünür olsun */
  $$('.slide').forEach(s => s.addEventListener('focus', () => {
    if (!gallery.classList.contains('pinned') || !s.matches(':focus-visible')) return;
    $('.gallery-pin').scrollLeft = 0;
    const x = Math.min(Math.max(s.offsetLeft - track.offsetLeft - (root.clientWidth - s.offsetWidth) / 2, 0), distance);
    scrollTo({ top: gallery.offsetTop + x, behavior: 'auto' });
  }));
  measure();
  document.fonts && document.fonts.ready.then(measure);

  /* Koleksiyon dizini: imleci izleyen görsel */
  const float = $('.col-float'), floatImgs = $$('img', float), index = $('.col-index');
  if (matchMedia('(hover:hover) and (min-width: 961px)').matches) {
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const step = () => {
      x += (tx - x) * (calm ? 1 : .14); y += (ty - y) * (calm ? 1 : .14);
      float.style.transform = `translate3d(${x}px,${y}px,0)`;
      raf = float.classList.contains('show') ? requestAnimationFrame(step) : 0;
    };
    index.addEventListener('mousemove', ev => {
      const w = float.offsetWidth, h = float.offsetHeight;
      tx = ev.clientX + 40 + w > root.clientWidth ? ev.clientX - w - 40 : ev.clientX + 40;
      ty = Math.min(Math.max(ev.clientY - h / 2, 96), innerHeight - h - 16);
      if (!raf) { x = tx; y = ty; float.classList.add('show'); raf = requestAnimationFrame(step); }
    });
    index.addEventListener('mouseleave', () => float.classList.remove('show'));
    addEventListener('scroll', () => float.classList.remove('show'), { passive: true });
    $$('[data-col]').forEach(a => a.addEventListener('mouseenter', () => floatImgs.forEach((im, i) => im.classList.toggle('on', i === +a.dataset.col))));
  }
})();
