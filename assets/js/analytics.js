// Visitor counts through GoatCounter (https://www.goatcounter.com): page views, referrers, country,
// browser and screen size, with no cookies and no personal data, so no consent banner is needed.
// GOATCOUNTER_CODE is the site code (daanishqureshi.goatcounter.com). Set it to an empty string to turn counting off.
// Counts only on the live domain, so local previews never add views.
(function () {
  var GOATCOUNTER_CODE = 'daanishqureshi';
  if (!GOATCOUNTER_CODE || location.hostname !== 'daanishqureshi.com') return;
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.setAttribute('data-goatcounter', 'https://' + GOATCOUNTER_CODE + '.goatcounter.com/count');
  document.head.appendChild(s);
})();
