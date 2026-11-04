// Featured carousel on the home page. Each slide is a short animation driven by
// a clock: elements carry data-at (ms when they show), optional data-off (ms
// when they hide) and data-steps ("ms:value|ms:value") for values that change.
// Under reduced motion it still plays; the CSS drops the movement and keeps
// only the content changes.
(function () {
  var reel = document.querySelector('.reel');
  if (!reel) return;

  var slides = Array.prototype.slice.call(reel.querySelectorAll('.slide'));
  var tabs = Array.prototype.slice.call(reel.querySelectorAll('.reel-tab'));
  var captions = Array.prototype.slice.call(reel.querySelectorAll('.reel-caption'));
  var stage = reel.querySelector('.reel-stage');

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

  // slides with data-timeline are driven by a GSAP timeline instead
  function build(slide) {
    var name = slide.getAttribute('data-timeline');
    var make = name && window.reelTimelines && window.reelTimelines[name];
    if (!make) return;
    if (slide._anim) slide._anim.tl.kill();
    slide._anim = make(slide);
  }
  slides.forEach(build);
  // rebuild once the web fonts are in, since positions depend on text width
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      slides.forEach(build);
      if (slides[current]._anim) render(slides[current], elapsed);
    });
  }
  window.addEventListener('resize', function () {
    if (slides[current]._anim) slides[current]._anim.apply();
  });

  function render(slide, t) {
    if (slide._anim) {
      slide._anim.tl.time(Math.min(t, duration(slides.indexOf(slide)) ) / 1000, false);
      slide._anim.apply();
      return;
    }
    slide.querySelectorAll('[data-at]').forEach(function (el) {
      var at = +el.getAttribute('data-at');
      var off = el.hasAttribute('data-off') ? +el.getAttribute('data-off') : Infinity;
      el.classList.toggle('on', t >= at && t < off);
    });
    slide.querySelectorAll('[data-steps]').forEach(function (el) {
      // find the current step and the one before it, then ease between them
      var steps = parseSteps(el), cur = null, prev = 0;
      steps.forEach(function (s) { if (t >= s.at) { prev = cur ? +cur.v : 0; cur = s; } });
      var val = 0;
      if (cur) {
        var k = Math.min(1, (t - cur.at) / 700);
        k = 1 - Math.pow(1 - k, 3);
        val = prev + (+cur.v - prev) * k;
      }
      if (el.getAttribute('data-prop') === 'width') el.style.width = val + '%';
      else el.textContent = Math.round(val) + (el.getAttribute('data-suffix') || '');
    });
  }

  function duration(i) { return +slides[i].getAttribute('data-duration') || 9000; }

  function show(i) {
    current = (i + slides.length) % slides.length;
    elapsed = 0;
    slides.forEach(function (s, k) {
      s.classList.remove('leaving');
      s.classList.toggle('active', k === current);
      s.setAttribute('aria-hidden', k === current ? 'false' : 'true');
    });
    captions.forEach(function (c, k) { c.hidden = k !== current; });
    tabs.forEach(function (t, k) {
      t.classList.toggle('active', k === current);
      t.setAttribute('aria-selected', k === current ? 'true' : 'false');
      t.style.setProperty('--p', k < current ? 1 : 0);
    });
    render(slides[current], 0);
  }

  function tick(now) {
    if (last === null) last = now;
    var dt = now - last;
    last = now;
    if (!hovering && visible && !document.hidden) {
      elapsed += dt;
      var d = duration(current);
      if (elapsed >= d) {
        show(current + 1);
      } else {
        render(slides[current], elapsed);
        // fade the content out just before the next slide comes in
        slides[current].classList.toggle('leaving', elapsed > d - 450);
        tabs[current].style.setProperty('--p', elapsed / d);
      }
    }
    requestAnimationFrame(tick);
  }

  tabs.forEach(function (t, k) {
    t.addEventListener('click', function () { show(k); });
    t.addEventListener('keydown', function (e) {
      var step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      show(current + step);
      tabs[current].focus();
    });
  });

  // swipe between slides on touch screens
  var x0 = null, swiped = false;
  stage.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; swiped = false; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 40) { swiped = true; show(current + (dx < 0 ? 1 : -1)); }
  });

  // pause while the pointer is on the animation, so it can be read
  stage.addEventListener('mouseenter', function () { hovering = true; reel.classList.add('paused'); });
  stage.addEventListener('mouseleave', function () { hovering = false; reel.classList.remove('paused'); });

  // clicking the animation opens that project
  stage.addEventListener('click', function (e) {
    if (swiped) { swiped = false; return; }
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
    elapsed = +still[2];
    render(slides[current], elapsed);
    return;
  }

  show(0);
  requestAnimationFrame(tick);
})();
