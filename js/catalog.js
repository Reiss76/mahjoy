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
  function cardMedia(product, image) {
    // Some catalog responses retain the explicit publication list. Never fall back
    // to private originals when that list is present, even when it is empty.
    const published = Array.isArray(product.published_image_urls) ? product.published_image_urls : (product.images || []);
    const photoUrl = value => {
      const url = mediaUrl(value);
      return url && !/^(https?:|\/)/.test(url) ? 'https://proax.app/api/public/media?key=' + encodeURIComponent(url) : url;
    };
    const photos = [...new Set([image, ...published].map(photoUrl).filter(Boolean))];
    const clips = [...new Set((product.videos || []).map(mediaUrl).filter(Boolean))];
    const primary = mediaUrl(product.primaryVideo);
    const items = photos.map(url => ({url, video:false})).concat(clips.map(url => ({url, video:true})));
    const first = items.findIndex(item => item.video && item.url === primary);
    if (first > 0) items.unshift(items.splice(first, 1)[0]);
    return items;
  }
  function setupCardGallery(element, product, english) {
    const rail = element.querySelector('.mj-card-gallery');
    const slides = Array.from(rail.children);
    const counter = element.querySelector('.mj-card-gallery-count');
    const settings = Object.fromEntries(Object.entries(product.videoFraming || {}).map(([url, frame]) => [mediaUrl(url), frame]));
    let active = -1;
    let stopVideo = null;
    function select(index) {
      if (index === active) return;
      if (stopVideo) { stopVideo(); stopVideo = null; }
      active = index;
      slides.forEach((slide, i) => { slide.inert = i !== active; slide.setAttribute('aria-hidden', String(i !== active)); });
      counter.textContent = (active + 1) + ' / ' + slides.length;
      const player = slides[active].querySelector('video');
      if (player) {
        if (!player.getAttribute('src')) player.src = player.dataset.src;
        stopVideo = setupVideo(player, videoFrame(settings, player.dataset.src), english, !(product.mutedVideos || []).map(mediaUrl).includes(player.dataset.src));
      }
    }
    function move(index) {
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      rail.scrollTo({left:Math.max(0, Math.min(slides.length - 1, index)) * rail.clientWidth, behavior:reduced ? 'auto' : 'smooth'});
    }
    rail.addEventListener('scroll', function () {
      if (rail.clientWidth) select(Math.max(0, Math.min(slides.length - 1, Math.round(rail.scrollLeft / rail.clientWidth))));
    }, {passive:true});
    rail.addEventListener('keydown', function (event) {
      if (event.target !== rail) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); move(active + (event.key === 'ArrowRight' ? 1 : -1)); }
    });
    element.querySelectorAll('[data-gallery-step]').forEach(button => button.addEventListener('click', () => move(active + Number(button.dataset.galleryStep))));
    if (window.ResizeObserver) new window.ResizeObserver(function () { rail.scrollTo({left:active * rail.clientWidth,behavior:'auto'}); }).observe(rail);
    select(0);
  }
  function promotion(product, english) {
    const rate = Number(product.promotion?.discountPct) || 0;
    if (!Number.isFinite(rate) || rate <= 0 || rate >= 100) return null;
    const raw = Number(english ? (product.priceUsd ?? product.price_usd) : product.price);
    if (!Number.isFinite(raw) || raw <= 0) return null;
    return {rate, original: raw, price: Math.round(raw * (1 - rate / 100) * 100) / 100,
      label: english ? product.promotion.labelEn : product.promotion.labelEs};
  }
  function promotionMarkup(product, english) {
    const offer = promotion(product, english);
    if (!offer) return '';
    return '<div class="mj-product-offer"><span class="mj-product-offer-rate">−' + offer.rate + '%</span> '
      + '<span>' + escape(offer.label) + '</span></div>';
  }
  function originalPriceMarkup(product, english) {
    const offer = promotion(product, english);
    return offer ? '<del class="mj-original-price">$' + offer.original.toFixed(2) + ' ' + (english ? 'USD' : 'MXN') + '</del> ' : '';
  }
  function card(product, image, price, english) {
    const state = status(product, english);
    const candidate = mediaUrl(product.primaryVideo);
    const primaryVideo = candidate && (product.videos || []).map(mediaUrl).includes(candidate) ? candidate : null;
    const items = cardMedia(product, image);
    const gallery = items.length > 1;
    const separateLink = primaryVideo || gallery;
    const element = document.createElement(separateLink ? 'div' : 'a');
    element.href = state.soldOut ? '#' : 'product.html#' + product.id;
    element.className = 'mj-prod-card' + (state.soldOut ? ' mj-sold-out' : '') + (state.presale ? ' mj-presale' : '');
    // Campaign applies only to the Golden Brown rack, in both storefronts.
    const newProduct = String(product.sku || '').trim().toLowerCase() === 'rack-brown';
    const newBadge = newProduct ? '<span class="mj-new-product-badge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 0 2.5 7.2 6-3.7-3.7 6L24 12l-7.2 2.5 3.7 6-6-3.7L12 24l-2.5-7.2-6 3.7 3.7-6L0 12l7.2-2.5-3.7-6 6 3.7Z"/></svg>New Product!</span>' : '';
    const badge = state.label ? '<span class="mj-coming-soon-badge" style="background:var(--orchid);">' + escape(state.label) + '</span>' : '';
    let media = primaryVideo ? '<video src="' + escape(primaryVideo) + '"' + (image ? ' poster="' + escape(image) + '"' : '') + ' autoplay loop muted playsinline preload="metadata"' + ' class="mj-prod-card-img" style="object-fit:cover" aria-label="' + (english ? 'Product video' : 'Video del producto') + '"></video>' : null;
    if (gallery) {
      media = '<div class="mj-card-gallery" tabindex="0" role="region" aria-roledescription="carousel" aria-label="' + escape((english ? 'Photos and videos of ' : 'Fotos y videos de ') + product.name) + '">' + items.map((item, index) =>
        '<div class="mj-card-slide">' + (item.video
          ? '<video data-src="' + escape(item.url) + '"' + (image ? ' poster="' + escape(image) + '"' : '') + ' muted playsinline preload="none" class="mj-prod-card-img" aria-label="' + escape(product.name) + ' — Video' + '"></video>'
          : '<img src="' + escape(item.url) + '" alt="' + escape(product.name) + ' — ' + (index + 1) + '" loading="lazy" draggable="false" class="mj-prod-card-img">') + '</div>'
      ).join('') + '</div><div class="mj-card-gallery-nav"><button type="button" data-gallery-step="-1" aria-label="' + (english ? 'Previous photo' : 'Foto anterior') + '"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button><span class="mj-card-gallery-count" aria-live="polite">1 / ' + items.length + '</span><button type="button" data-gallery-step="1" aria-label="' + (english ? 'Next photo' : 'Siguiente foto') + '"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg></button></div><span class="mj-card-swipe-hint">' + (english ? 'Swipe to explore' : 'Desliza para ver más') + '</span>';
    }
    element.innerHTML = badge + newBadge + (media ? '<div class="mj-card-video-wrap">' + media + '</div>' : (image ? '<img src="' + escape(image) + '" alt="' + escape(product.name) + '" class="mj-prod-card-img" style="' + (state.soldOut ? 'opacity:0.7;' : '') + '" onerror="this.style.display=\'none\'">' : '<div class="mj-prod-card-img" style="height:200px;"></div>'))
      + (separateLink ? '<a href="' + element.href + '" style="display:block;color:inherit;text-decoration:none;">' : '')
      + '<div class="mj-prod-card-body"><div class="mj-prod-card-name" title="' + escape(product.name) + '">' + escape(product.name) + '</div><div class="mj-prod-card-price">' + originalPriceMarkup(product, english) + escape(price) + '</div>' + promotionMarkup(product, english)
      + (state.soldOut ? '' : '<span style="display:inline-block;margin-top:10px;background:var(--burgundy);color:#fff;font-family:Plus Jakarta Sans,sans-serif;font-size:.7rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;padding:8px 18px;border-radius:999px;">' + (english ? 'View Product' : 'Ver producto') + '</span>') + '</div>' + (separateLink ? '</a>' : '');
    if (gallery && element.querySelector) setupCardGallery(element, product, english);
    else if (primaryVideo && element.querySelector) {
      const player = element.querySelector('video');
      const settings = Object.fromEntries(Object.entries(product.videoFraming || {}).map(([url, frame]) => [mediaUrl(url), frame]));
      setupVideo(player, videoFrame(settings, primaryVideo), english, !(product.mutedVideos || []).map(mediaUrl).includes(primaryVideo));
    }
    return element;
  }
  function price(product, english) {
    const usd = product.priceUsd ?? product.price_usd;
    const currency = english ? 'USD' : 'MXN';
    const raw = promotion(product, english)?.price ?? Number(currency === 'USD' ? usd : product.price);
    return Number.isFinite(raw) && raw > 0 ? '$' + raw.toFixed(2) + ' ' + currency : '';
  }
  window.MJCatalog = {dateLabel, status, prioritize, card, price, videoFrame, setupVideo, cardMedia, promotion, promotionMarkup, originalPriceMarkup};
})();
