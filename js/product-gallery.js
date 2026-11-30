/* Product photos and explicitly published videos share the same gallery frame. */
(function (global) {
  'use strict';
  global.MJProductGallery = function (images, videos, name, english, mutedVideos, primaryVideo, videoFraming) {
    mutedVideos = mutedVideos || [];
    var main = document.getElementById('pdp-main-img');
    var wrap = main && main.parentElement;
    var thumbs = document.getElementById('pdp-thumbnails');
    if (!main || !wrap || !thumbs) return;
    var media = images.map(function (url) { return {url: url, video: false}; })
      .concat(videos.map(function (url) { return {url: url, video: true}; }));
    var primaryIndex = media.findIndex(function (item) { return item.video && item.url === primaryVideo; });
    if (primaryIndex > 0) media.unshift(media.splice(primaryIndex, 1)[0]);
    var player = document.createElement('video');
    player.id = 'pdp-main-video';
    if (images.length) player.poster = images[0];
    player.controls = false;
    player.playsInline = true;
    player.preload = 'metadata';
    player.hidden = true;
    player.className = 'mj-pdp-main-video';
    player.setAttribute('aria-label', name + ' — ' + (english ? 'Product video' : 'Video del producto'));
    if (videos.length) { wrap.appendChild(player); wrap.classList.add('mj-pdp-has-video'); }
    thumbs.replaceChildren();
    var disposeVideo = null;
    function select(item, button) {
      if (disposeVideo) { disposeVideo(); disposeVideo = null; }
      player.pause();
      main.hidden = item.video;
      main.style.display = item.video ? 'none' : '';
      player.hidden = !item.video;
      if (item.video) {
        if (player.getAttribute('src') !== item.url) { player.src = item.url; player.load(); }
        disposeVideo = global.MJCatalog.setupVideo(player, global.MJCatalog.videoFrame(videoFraming, item.url), english, mutedVideos.indexOf(item.url) === -1);
      }
      else { main.src = item.url; main.alt = name; }
      thumbs.querySelectorAll('button').forEach(function (thumb) {
        thumb.classList.toggle('active', thumb === button);
        thumb.setAttribute('aria-pressed', String(thumb === button));
      });
    }
    if (!images.length && videos.length) {
      var placeholder = wrap.querySelector('.mj-product-img-placeholder');
      if (placeholder) placeholder.remove();
      if (media.length <= 1) select(media[0], null);
    }
    if (media.length <= 1) return;
    media.forEach(function (item, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'mj-pdp-thumb' + (index === 0 ? ' active' : '');
      button.setAttribute('aria-pressed', String(index === 0));
      button.setAttribute('aria-label', (item.video ? (english ? 'View video ' : 'Ver video ') : (english ? 'View photo ' : 'Ver foto ')) + (index + 1));
      if (item.video) { button.textContent = 'Video'; button.classList.add('mj-pdp-video-thumb'); }
      else {
        var image = document.createElement('img'); image.src = item.url; image.alt = ''; image.loading = 'lazy'; button.appendChild(image);
      }
      button.addEventListener('click', function () { select(item, button); });
      thumbs.appendChild(button);
    });
    if (media[0] && media[0].video) select(media[0], thumbs.children[0] || null);
  };
})(window);
