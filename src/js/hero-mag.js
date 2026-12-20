// Homepage hero: click the magazine, it zooms to fill the screen, then the real magazine opens.
(function () {
  var link = document.querySelector('.op-mag');
  if (!link) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  link.addEventListener('click', function (e) {
    if (reduce || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // new tab etc: normal link
    e.preventDefault();
    var img = link.querySelector('.op-mag__cover');
    var r = img.getBoundingClientRect();
    var veil = document.createElement('div'); veil.className = 'op-zoom-veil';
    var z = img.cloneNode(); z.className = 'op-zoom'; z.removeAttribute('fetchpriority');
    z.style.left = r.left + 'px'; z.style.top = r.top + 'px'; z.style.width = r.width + 'px'; z.style.height = r.height + 'px';
    document.body.appendChild(veil); document.body.appendChild(z);
    img.style.visibility = 'hidden';
    // fit the cover to the screen the way the magazine shows it (contain, centred)
    var vw = window.innerWidth, vh = window.innerHeight, ratio = r.width / r.height;
    var w = Math.min(vw * 0.92, vh * 0.86 * ratio), h = w / ratio;
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      veil.classList.add('is-on');
      z.style.left = (vw - w) / 2 + 'px'; z.style.top = (vh - h) / 2 + 'px'; z.style.width = w + 'px'; z.style.height = h + 'px';
    }); });
    setTimeout(function () { location.href = link.href; }, 800);
  });
  // coming back with the Back button: undo the zoom
  window.addEventListener('pageshow', function (ev) {
    if (!ev.persisted) return;
    document.querySelectorAll('.op-zoom, .op-zoom-veil').forEach(function (n) { n.remove(); });
    var img = link.querySelector('.op-mag__cover'); if (img) img.style.visibility = '';
  });
})();
