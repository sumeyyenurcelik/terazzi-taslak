/* Google Haritalar yalnızca ziyaretçi isterse yüklenir */
(() => {
  const { $$ } = window.TZ;
  $$('[data-embed]').forEach(button => button.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = button.dataset.embed; frame.title = button.dataset.title; frame.loading = 'lazy'; frame.referrerPolicy = 'no-referrer-when-downgrade';
    button.closest('.map-embed').replaceChildren(frame); frame.focus();
  }));
})();
