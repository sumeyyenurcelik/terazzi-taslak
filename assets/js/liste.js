/* Ürün listeleri: arama, koleksiyon ve grup süzgeci, sıralama */
(() => {
  const { $, $$, fold } = window.TZ;
  const grid = $('#urunler');
  if (!grid) return;
  const cards = $$('li', grid), original = cards.slice();
  const query = $('#f-ara'), group = $('#f-grup'), series = $('#f-koleksiyon'), order = $('#f-sira'),
        count = $('#f-durum'), clear = $('#f-temizle'), none = $('#f-bos');
  const keys = new Map(cards.map(li => [li, fold(li.textContent)]));
  const apply = () => {
    const words = fold(query.value).split(/\s+/).filter(Boolean);
    let n = 0;
    cards.forEach(li => {
      const ok = words.every(w => keys.get(li).includes(w)) && (!group || !group.value || li.dataset.grup === group.value) && (!series || !series.value || li.dataset.koleksiyon === series.value);
      li.hidden = !ok; n += ok;
    });
    const sorted = !order.value ? original : original.slice().sort((a, b) => (order.value === 'az' ? 1 : -1) * a.dataset.ad.localeCompare(b.dataset.ad, 'tr', { numeric: true }));
    grid.append(...sorted);
    count.textContent = n + ' ürün';
    clear.hidden = !(query.value || (group && group.value) || (series && series.value) || order.value);
    none.hidden = n > 0;
  };
  [query, group, series, order].forEach(c => c && c.addEventListener(c === query ? 'input' : 'change', apply));
  $$('[data-reset]').forEach(b => b.addEventListener('click', () => { [query, group, series, order].forEach(c => c && (c.value = '')); apply(); query.focus(); }));
  apply();
})();
