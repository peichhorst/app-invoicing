/* ClientWave scheduling embed. No customer information is exchanged with the parent page. */
(function () {
  var script = document.currentScript;
  if (!script) return;
  var slug = script.getAttribute('data-booking-page');
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return;
  var origin = new URL(script.src).origin;
  var frame = document.createElement('iframe');
  frame.src = origin + '/schedule/' + encodeURIComponent(slug) + '?embed=1';
  frame.title = 'Book an appointment';
  frame.style.cssText = 'width:100%;height:800px;border:0;display:block;';
  frame.loading = 'lazy';
  frame.referrerPolicy = 'no-referrer';
  script.parentNode.insertBefore(frame, script.nextSibling);
  window.addEventListener('message', function (event) {
    if (event.origin !== origin || event.source !== frame.contentWindow) return;
    if (!event.data || event.data.type !== 'clientwave:scheduling:resize') return;
    var height = Number(event.data.height);
    if (Number.isFinite(height)) frame.style.height = Math.min(5000, Math.max(400, height)) + 'px';
  });
})();
