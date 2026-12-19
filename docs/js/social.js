// Play each reel only while it is on screen (saves data on phones); respect reduced motion.
// Reels start muted (browsers block autoplay with sound); a button on each turns its sound on.
(function () {
  var vids = Array.prototype.slice.call(document.querySelectorAll('.so-phone video'));
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function label(btn, on) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.textContent = on ? '\uD83D\uDD0A Sound on' : '\uD83D\uDD07 Tap for sound';
  }
  vids.forEach(function (v) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'so-sound';
    btn.setAttribute('aria-label', 'Sound for ' + (v.getAttribute('aria-label') || 'this reel'));
    label(btn, false);
    btn.addEventListener('click', function () {
      var on = v.muted;
      vids.forEach(function (o) { if (o !== v) { o.muted = true; var b = o.parentNode.querySelector('.so-sound'); if (b) label(b, false); } });
      v.muted = !on;
      if (on) { v.currentTime = 0; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      label(btn, on);
    });
    v._soundBtn = btn;
    v.parentNode.appendChild(btn);
  });

  if (still || !('IntersectionObserver' in window)) {
    vids.forEach(function (v) { v.controls = true; });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting) { v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () { v.controls = true; }); }
      else { v.pause(); if (!v.muted) { v.muted = true; label(v._soundBtn, false); } }
    });
  }, { threshold: 0.35 });
  vids.forEach(function (v) { io.observe(v); });
})();
