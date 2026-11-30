/** Shared Proax catalog status and calendar dates for both storefronts. */
(function () {
  function dateLabel(raw, english) {
    const match = typeof raw === 'string' && raw.match(/^\d{4}-\d{2}-\d{2}/);
    if (!match) return '';
    const date = new Date(match[0] + 'T12:00:00Z');
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(english ? 'en-US' : 'es-MX', {day: 'numeric', month: 'short', timeZone: 'UTC'});
  }
  function status(product, english) {
    const regionalSoldOut = english ? product.soldOutEn : product.soldOutEs;
    const soldOut = typeof regionalSoldOut === 'boolean' ? regionalSoldOut : product.soldOut === true || product.stock === 0;
    const comingSoon = (english ? product.comingSoonEn : product.comingSoonEs) === true;
    const presale = product.presale === true;
    let label = '';
    if (soldOut) label = english ? 'Sold Out' : 'Agotado';
    else if (presale) {
      const date = dateLabel(product.presaleDate || product.comingSoonDate, english);
      label = (english ? 'Pre-order' : 'Pre venta') + (date ? ' · ' + (english ? 'Ships ' : 'Envío ') + date : '');
    } else if (comingSoon) {
      const date = dateLabel(product.comingSoonDate, english);
      label = 'Coming Soon' + (date ? ' · ' + date : '');
    }
    return {soldOut, comingSoon, presale, label};
  }
  function prioritize(products, english) {
    function rank(product) {
      const state = status(product, english);
      if (state.soldOut) return 2;
      return state.presale || state.comingSoon ? 1 : 0;
    }
    // Stable sorting preserves the existing order within each availability group.
    return [...products].sort((a, b) => rank(a) - rank(b));
  }
  function escape(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }
  function mediaUrl(value) {
    if (typeof value !== 'string') return null;
    if (value.startsWith('/api/public/media')) return 'https://proax.app' + value;
    if (value.startsWith('/public/media')) return 'https://proax.app/api' + value;
    return value;
  }
  function videoFrame(settings, url) {
    const frame = (settings || {})[url] || {};
    const coordinate = value => typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 50;
    return {fit: frame.fit === 'contain' ? 'contain' : 'cover', x: coordinate(frame.x), y: coordinate(frame.y)};
  }
  // Inline autoplay must start muted on Safari. Audio is enabled only by a visitor gesture.
  function setupVideo(player, frame, english, allowSound) {
    player.controls = false;
    const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    player.autoplay = !reducedMotion;
    player.loop = true;
    player.playsInline = true;
    player.defaultMuted = true;
    player.muted = true;
    player.setAttribute('muted', '');
    player.setAttribute('playsinline', '');
    player.setAttribute('webkit-playsinline', '');
    if (!reducedMotion) player.setAttribute('autoplay', ''); else player.removeAttribute('autoplay');
    player.setAttribute('loop', '');
    player.removeAttribute('controls');
    player.style.objectFit = frame.fit;
    player.style.objectPosition = frame.x + '% ' + frame.y + '%';
    const controls = document.createElement('div');
    controls.className = 'mj-video-actions';
    let visible = false;
    let disposed = false;
    function start() {
      if (reducedMotion || disposed || !visible || player.hidden || document.hidden || !player.paused) return;
      const attempt = player.play();
      // Safari can reject autoplay at OS level. Keep the first frame, never add a play overlay.
      if (attempt && attempt.catch) attempt.catch(function () {});
    }
    if (allowSound) {
      const sound = document.createElement('button');
      sound.type = 'button';
      function soundLabel() {
        sound.textContent = player.muted ? '♪ ×' : '♪';
        sound.setAttribute('aria-label', player.muted ? (english ? 'Enable sound' : 'Activar sonido') : (english ? 'Mute video' : 'Silenciar video'));
        sound.setAttribute('aria-pressed', String(!player.muted));
      }
      sound.addEventListener('click', function () { player.muted = !player.muted; soundLabel(); });
      soundLabel(); controls.appendChild(sound);
    }
    player.parentElement.appendChild(controls);
    const observer = window.IntersectionObserver ? new window.IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) start(); else player.pause();
    }, {threshold: 0.1}) : null;
    if (observer) observer.observe(player); else { visible = true; start(); }
    function visibility() { if (document.hidden) player.pause(); else start(); }
    document.addEventListener('visibilitychange', visibility);
    player.addEventListener('loadeddata', start);
    player.addEventListener('canplay', start);
    window.addEventListener('pageshow', start);
    document.addEventListener('touchend', start, {passive:true});
    return function () {
      disposed = true; player.pause(); if (observer) observer.disconnect(); controls.remove();
      player.removeEventListener('loadeddata', start); player.removeEventListener('canplay', start);
      window.removeEventListener('pageshow', start);
      document.removeEventListener('touchend', start);
      document.removeEventListener('visibilitychange', visibility);
    };
  }
  function card(product, image, price, english) {
    const state = status(product, english);
    const candidate = mediaUrl(product.primaryVideo);
    const primaryVideo = candidate && (product.videos || []).map(mediaUrl).includes(candidate) ? candidate : null;
    const element = document.createElement(primaryVideo ? 'div' : 'a');
    element.href = state.soldOut ? '#' : 'product.html#' + product.id;
    element.className = 'mj-prod-card' + (state.soldOut ? ' mj-sold-out' : '') + (state.presale ? ' mj-presale' : '');
    const badge = state.label ? '<span class="mj-coming-soon-badge" style="background:var(--orchid);">' + escape(state.label) + '</span>' : '';
    const media = primaryVideo ? '<video src="' + escape(primaryVideo) + '"' + (image ? ' poster="' + escape(image) + '"' : '') + ' autoplay loop muted playsinline preload="metadata"' + ' class="mj-prod-card-img" style="object-fit:cover" aria-label="' + (english ? 'Product video' : 'Video del producto') + '"></video>' : null;
    element.innerHTML = badge + (media ? '<div class="mj-card-video-wrap">' + media + '</div>' : (image ? '<img src="' + escape(image) + '" alt="' + escape(product.name) + '" class="mj-prod-card-img" style="' + (state.soldOut ? 'opacity:0.7;' : '') + '" onerror="this.style.display=\'none\'">' : '<div class="mj-prod-card-img" style="height:200px;"></div>'))
      + (primaryVideo ? '<a href="' + element.href + '" style="display:block;color:inherit;text-decoration:none;">' : '')
      + '<div class="mj-prod-card-body"><div class="mj-prod-card-name" title="' + escape(product.name) + '">' + escape(product.name) + '</div><div class="mj-prod-card-price">' + escape(price) + '</div>'
      + (state.soldOut ? '' : '<span style="display:inline-block;margin-top:10px;background:var(--burgundy);color:#fff;font-family:Plus Jakarta Sans,sans-serif;font-size:.7rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;padding:8px 18px;border-radius:999px;">' + (english ? 'View Product' : 'Ver producto') + '</span>') + '</div>' + (primaryVideo ? '</a>' : '');
    if (primaryVideo && element.querySelector) {
      const player = element.querySelector('video');
      const settings = Object.fromEntries(Object.entries(product.videoFraming || {}).map(([url, frame]) => [mediaUrl(url), frame]));
      setupVideo(player, videoFrame(settings, primaryVideo), english, !(product.mutedVideos || []).map(mediaUrl).includes(primaryVideo));
    }
    return element;
  }
  function price(product, english) {
    const usd = product.priceUsd ?? product.price_usd;
    const currency = english ? 'USD' : 'MXN';
    const raw = Number(currency === 'USD' ? usd : product.price);
    return Number.isFinite(raw) && raw > 0 ? '$' + raw.toFixed(2) + ' ' + currency : '';
  }
  window.MJCatalog = {dateLabel, status, prioritize, card, price, videoFrame, setupVideo};
})();
