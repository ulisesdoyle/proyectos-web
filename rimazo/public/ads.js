/* Rimazo — anuncios de Google AdSense.
 *
 * Mientras `client` esté vacío no se carga nada de Google y los huecos de anuncio no se ven.
 *  1. Cuando AdSense te dé tu código de editor, ponlo en `client` (ca-pub-XXXXXXXXXXXXXXXX).
 *  2. Cuando AdSense apruebe la web, crea dos bloques de anuncios "display" y pon sus
 *     números en `slots` (home = portada, guia = página «Cómo jugar»).
 * Los anuncios solo van en esos dos sitios: nunca durante la partida ni en ventanas emergentes.
 */
(function () {
  const ADS = {
    client: 'ca-pub-5497502361624769',
    slots: { home: '', guia: '' },
  };

  // Enlace «Cookies» del pie: reabre el aviso de consentimiento de Google
  function wireCookieLinks() {
    document.querySelectorAll('.cookie-link').forEach((el) => { el.hidden = false; });
    document.querySelectorAll('[data-cookies]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        window.googlefc = window.googlefc || {};
        window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
        window.googlefc.callbackQueue.push(() => window.googlefc.showRevocationMessage());
      });
    });
  }

  function fillSlots() {
    document.querySelectorAll('.ad-slot[data-slot]').forEach((box) => {
      const slot = ADS.slots[box.dataset.slot];
      if (!slot || box.dataset.done) return;
      box.dataset.done = '1';
      box.innerHTML = `<span class="ad-label">Publicidad</span><ins class="adsbygoogle" style="display:block"
        data-ad-client="${ADS.client}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
      box.classList.add('on');
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { /* bloqueador de anuncios */ }
    });
  }

  if (!ADS.client) return;
  // Las páginas ya llevan la etiqueta de AdSense en el <head> (la que pide Google para verificar la web);
  // si alguna no la tiene, se añade aquí.
  if (!document.querySelector('script[src*="pagead2.googlesyndication.com"]')) {
    const s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADS.client}`;
    document.head.append(s);
  }
  wireCookieLinks();
  fillSlots();
})();
