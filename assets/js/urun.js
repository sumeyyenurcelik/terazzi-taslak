/* Ürün sayfası: görsel galerisi, büyük görünüm, teklif bağlantısı, paylaşım */
(() => {
  const { $, $$ } = window.TZ;
  const shots = $$('#kucukler button').map(b => ({ src: b.dataset.src, alt: b.dataset.alt, button: b }));
  const main = $('#buyuk-gorsel'), viewer = $('#galeri'), viewerImg = $('#galeri-gorsel'), counters = $$('[data-sayac]');
  let current = 0;
  const show = i => {
    if (!shots.length) return;
    current = (i + shots.length) % shots.length;
    const s = shots[current];
    main.src = s.src; main.alt = s.alt;
    if (viewer.open) { viewerImg.src = s.src; viewerImg.alt = s.alt; }
    shots.forEach((x, k) => x.button.setAttribute('aria-current', k === current));
    counters.forEach(c => c.textContent = (current + 1) + ' / ' + shots.length);
  };
  shots.forEach((s, i) => s.button.addEventListener('click', () => show(i)));
  $$('[data-adim]').forEach(b => b.addEventListener('click', () => show(current + +b.dataset.adim)));
  $('#buyut')?.addEventListener('click', () => { viewer.showModal(); show(current); });
  viewer?.addEventListener('keydown', ev => { if (ev.key === 'ArrowRight') show(current + 1); if (ev.key === 'ArrowLeft') show(current - 1); });
  /* parmakla kaydırma */
  [$('.pd-main'), $('.viewer-body figure')].forEach(area => {
    if (!area) return;
    let x = null, swiped = false;
    area.addEventListener('touchstart', ev => { x = ev.touches[0].clientX; swiped = false; }, { passive: true });
    area.addEventListener('touchend', ev => { if (x === null) return; const d = ev.changedTouches[0].clientX - x; x = null; if (Math.abs(d) > 45) { swiped = true; show(current + (d < 0 ? 1 : -1)); } }, { passive: true });
    area.addEventListener('click', ev => { if (swiped) { ev.stopPropagation(); ev.preventDefault(); swiped = false; } }, true);
  });
  show(0);

  /* WhatsApp mesajı: adet ve ürün adı */
  const quantity = $('#adet'), send = $('#teklif-wa'), form = $('#teklif-formu');
  const update = () => {
    const q = quantity.value, name = send.dataset.urun;
    const text = (q ? q + ' adet ' : '') + name + ' ürünü için bilgi almak istiyorum.';
    send.href = send.dataset.wa + '?text=' + encodeURIComponent(text);
    form.href = form.dataset.href + '?urun=' + encodeURIComponent(name) + (q ? '&adet=' + encodeURIComponent(q) : '');
  };
  quantity.addEventListener('change', update); update();

  $('#paylas').addEventListener('click', async () => {
    const note = $('#paylas-not');
    const url = location.href;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: document.title, url }); } catch {} return; }
    try { await navigator.clipboard.writeText(url); note.textContent = 'Bağlantı kopyalandı.'; }
    catch { note.textContent = 'Bağlantı kopyalanamadı. Adres çubuğundan kopyalayabilirsiniz.'; }
  });
})();
