// Homepage hero: click the magazine and its cover glides to the spot where the
// magazine shows it; the magazine page then picks up the same image and hands over.
(function () {
  var link = document.querySelector('.op-mag');
  if (!link) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  link.addEventListener('click', function (e) {
    if (reduce || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    var img = link.querySelector('.op-mag__cover');
    var r = img.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight, ratio = r.width / r.height;
    // where the cover lands: centred, the size the magazine opens at
    var w = Math.min(vw * 0.6, vh * 0.5 * ratio), h = w / ratio;
    var tx = (vw - w) / 2, ty = (vh - h) / 2;
    var veil = document.createElement('div'); veil.className = 'op-zoom-veil';
    var z = document.createElement('img'); z.className = 'op-zoom'; z.src = img.currentSrc || img.src; z.alt = '';
    z.style.width = w + 'px'; z.style.height = h + 'px';
    var s0 = r.width / w;
    z.style.transform = 'translate(' + r.left + 'px,' + r.top + 'px) scale(' + s0 + ')';
    document.body.appendChild(veil); document.body.appendChild(z);
    img.style.visibility = 'hidden';
    try { sessionStorage.setItem('bk-zoom', JSON.stringify({ x: tx, y: ty, w: w, h: h, t: Date.now() })); } catch (err) { /* private mode: just no hand-over */ }
    z.getBoundingClientRect(); // commit the start position before animating
    veil.classList.add('is-on');
    z.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(1)';
    var go = function () { location.href = link.href; };
    z.addEventListener('transitionend', go, { once: true });
    setTimeout(go, 900); // fallback
  });
  window.addEventListener('pageshow', function (ev) {
    if (!ev.persisted) return;
    document.querySelectorAll('.op-zoom, .op-zoom-veil').forEach(function (n) { n.remove(); });
    var img = link.querySelector('.op-mag__cover'); if (img) img.style.visibility = '';
  });
})();
