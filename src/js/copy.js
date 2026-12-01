// "Copy" button next to the email address on the home page.
(function () {
  'use strict';
  var btns = document.querySelectorAll('.op-copy');
  Array.prototype.forEach.call(btns, function (b) {
    b.addEventListener('click', function () {
      var text = b.getAttribute('data-copy');
      var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () {});
    });
  });
})();
