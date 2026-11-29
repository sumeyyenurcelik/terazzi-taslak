/* Önizleme: arama, WhatsApp, e-posta ve form gönderimi kapalıdır */
(() => {
  const note = document.querySelector('.taslak-not');
  let timer;
  const say = text => {
    (document.querySelector('dialog[open]') || document.body).append(note);
    note.textContent = text; note.hidden = false; clearTimeout(timer); timer = setTimeout(() => { note.hidden = true; }, 3500);
  };
  document.addEventListener('click', ev => {
    const a = ev.target.closest('a');
    if (!a || !/^(#taslak|tel:|mailto:|https:\/\/wa\.me)/.test(a.getAttribute('href') || '')) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); say('Taslakta arama, WhatsApp ve e-posta kapalıdır.');
  }, true);
  document.addEventListener('submit', ev => {
    if (!ev.target.matches('form[data-whatsapp], #bulten')) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); say('Bu bir tasarım taslağıdır. Form gönderilmez.');
  }, true);
})();
