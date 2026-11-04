// Featured carousel on the home page. Each slide is a short animation driven by
// a clock: elements carry data-at (ms when they show), optional data-off (ms
// when they hide) and data-steps ("ms:value|ms:value") for values that change.
(function () {
  var reel = document.querySelector('.reel');
  if (!reel) return;

  var slides = Array.prototype.slice.call(reel.querySelectorAll('.slide'));
  var tabs = Array.prototype.slice.call(reel.querySelectorAll('.reel-tab'));
  var captions = Array.prototype.slice.call(reel.querySelectorAll('.reel-caption'));
  var stage = reel.querySelector('.reel-stage');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var current = 0, elapsed = 0, last = null;
  var hovering = false, visible = true;

  function parseSteps(el) {
    if (!el._steps) {
      el._steps = el.getAttribute('data-steps').split('|').map(function (s) {
        var p = s.split(':');
        return { at: +p[0], v: p[1] };
      });
    }
    return el._steps;
  }

  function render(slide, t) {
    slide.querySelectorAll('[data-at]').forEach(function (el) {
      var at = +el.getAttribute('data-at');
      var off = el.hasAttribute('data-off') ? +el.getAttribute('data-off') : Infinity;
      el.classList.toggle('on', t >= at && t < off);
    });
    slide.querySelectorAll('[data-steps]').forEach(function (el) {
      var val = null;
      parseSteps(el).forEach(function (s) { if (t >= s.at) val = s.v; });
      if (val === null) val = '0';
      if (el.getAttribute('data-prop') === 'width') el.style.width = val + '%';
      else el.textContent = val + (el.getAttribute('data-suffix') || '');
    });
  }

  function duration(i) { return +slides[i].getAttribute('data-duration') || 9000; }

  function show(i) {
    current = (i + slides.length) % slides.length;
    elapsed = 0;
    slides.forEach(function (s, k) {
      s.classList.toggle('active', k === current);
      s.setAttribute('aria-hidden', k === current ? 'false' : 'true');
    });
    captions.forEach(function (c, k) { c.hidden = k !== current; });
    tabs.forEach(function (t, k) {
      t.classList.toggle('active', k === current);
      t.setAttribute('aria-selected', k === current ? 'true' : 'false');
      t.style.setProperty('--p', k < current ? 1 : 0);
    });
    render(slides[current], reduced ? Infinity : 0);
    if (reduced) tabs[current].style.setProperty('--p', 1);
  }

  function tick(now) {
    if (last === null) last = now;
    var dt = now - last;
    last = now;
    if (!reduced && !hovering && visible && !document.hidden) {
      elapsed += dt;
      var d = duration(current);
      if (elapsed >= d) {
        show(current + 1);
      } else {
        render(slides[current], elapsed);
        tabs[current].style.setProperty('--p', elapsed / d);
      }
    }
    requestAnimationFrame(tick);
  }

  tabs.forEach(function (t, k) {
    t.addEventListener('click', function () { show(k); });
  });

  // pause while the pointer is on the animation, so it can be read
  stage.addEventListener('mouseenter', function () { hovering = true; reel.classList.add('paused'); });
  stage.addEventListener('mouseleave', function () { hovering = false; reel.classList.remove('paused'); });

  // clicking the animation opens that project
  stage.addEventListener('click', function (e) {
    if (e.target.closest('a')) return;
    var link = slides[current].getAttribute('data-href');
    if (!link) return;
    if (slides[current].hasAttribute('data-external')) window.open(link, '_blank', 'noopener');
    else window.location.href = link;
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
    }, { threshold: 0.25 }).observe(stage);
  }

  // ?reel=2,6000 renders slide 2 at 6 seconds and holds it (for checking layouts)
  var still = /[?&]reel=(\d),(\d+)/.exec(location.search);
  if (still) {
    reel.classList.add('still');
    show(+still[1] - 1);
    render(slides[current], +still[2]);
    return;
  }

  show(0);
  requestAnimationFrame(tick);
})();
