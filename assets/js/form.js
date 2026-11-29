/* Teklif, bayilik ve iletişim formları.
   Taslakta sunucu yoktur: bilgiler sitede saklanmaz, ziyaretçinin göndereceği bir WhatsApp mesajı hazırlanır. */
(() => {
  const { $, $$ } = window.TZ;
  const form = $('form[data-whatsapp]');
  if (!form) return;
  const fields = () => $$('input, select, textarea', form).filter(f => !f.closest('fieldset:disabled'));
  const message = f => f.validity.valueMissing ? (f.type === 'checkbox' ? 'Devam etmek için onay kutusunu işaretleyin.' : 'Bu alanı doldurun.')
    : f.type === 'email' ? 'E-posta adresini ad@alanadi.com biçiminde yazın.' : 'Telefon numarasını en az 10 rakamla yazın.';
  const mark = f => {
    const box = f.closest('.filter, .full'); if (!box) return;
    let note = $('.field-error', box);
    if (f.validity.valid) { note?.remove(); f.removeAttribute('aria-invalid'); f.removeAttribute('aria-describedby'); return; }
    if (!note) { note = document.createElement('p'); note.className = 'field-error'; note.id = f.id + '-hata'; box.append(note); }
    note.textContent = message(f); f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', note.id);
  };
  form.addEventListener('input', ev => { if (ev.target.getAttribute('aria-invalid')) mark(ev.target); });

  /* satış sonrası destek alanları yalnızca gerektiğinde açılır */
  const topic = $('#konu', form), extra = $('#destek-alanlari', form);
  if (topic && extra) { const toggle = () => { extra.disabled = topic.value !== 'Satış sonrası destek'; }; topic.addEventListener('change', toggle); toggle(); }

  const params = new URLSearchParams(location.search);
  ['urun', 'adet'].forEach(key => {
    const target = $('[data-param="' + key + '"]', form), value = params.get(key);
    if (!target || !value) return;
    if (target.tagName === 'SELECT' && ![...target.options].some(o => o.value === value)) target.add(new Option(value, value));
    target.value = value;
  });

  form.addEventListener('submit', ev => {
    ev.preventDefault();
    fields().forEach(mark);
    const bad = fields().find(f => !f.validity.valid);
    const result = $('.form-result', form);
    if (bad) { result.textContent = 'İşaretli alanları düzeltin.'; bad.focus(); return; }
    const lines = [form.dataset.title];
    fields().forEach(f => { if (f.type !== 'checkbox' && f.value.trim()) lines.push(f.dataset.label + ': ' + f.value.trim()); });
    const url = form.dataset.whatsapp + '?text=' + encodeURIComponent(lines.join('\n'));
    const link = document.createElement('a'); link.href = url; link.target = '_blank'; link.rel = 'noopener'; link.textContent = 'WhatsApp’ta açın';
    result.replaceChildren('Mesajınız hazır. Göndermek için ', link, ' ve WhatsApp içinde gönder düğmesine basın. Bilgileriniz bu sitede saklanmaz.');
    window.open(url, '_blank', 'noopener');
  });
})();
