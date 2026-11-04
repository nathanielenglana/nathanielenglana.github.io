// Sentiment slide, built as one GSAP timeline. The carousel clock in reel.js
// sets the timeline's time every frame, so pause, tabs and looping all work.
// The scene is laid out on a fixed 1040 × 460 "world"; a camera box (in world
// coordinates) is tweened and turned into a transform that fits the stage.
window.reelTimelines = window.reelTimelines || {};
window.reelTimelines.sentiment = function (slide) {
  if (!window.gsap) return null;
  var g = window.gsap;
  var world = slide.querySelector('.world');
  var stage = slide.parentNode;
  // ?motion=full shows the full version even when the system asks for less motion
  var reduced = !/[?&]motion=full/.test(location.search) &&
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s) { return world.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(world.querySelectorAll(s)); };

  // position of an element inside the world, ignoring the camera transform
  function pos(el) {
    var x = 0, y = 0;
    while (el && el !== world) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x: x, y: y };
  }

  // camera shots: desktop frames two columns at a time, phones one column
  var shot = {
    all:     { x: -24, y: -16, w: 1088, h: 492 },
    left:    { x: -10, y: 4, w: 690, h: 330 },
    right:   { x: 390, y: 4, w: 660, h: 330 },
    report:  { x: 600, y: 4, w: 520, h: 300 },
    mLeft:   { x: -12, y: 0, w: 404, h: 330 },
    mMid:    { x: 390, y: 0, w: 280, h: 330 },
    mRight:  { x: 668, y: 0, w: 384, h: 330 }
  };
  var camD = Object.assign({}, shot.all);
  var camM = Object.assign({}, shot.mLeft);

  function apply() {
    var W = stage.clientWidth, H = stage.clientHeight;
    var c = W <= 700 ? camM : camD;
    var s = Math.min(W / c.w, H / c.h);
    var tx = (W - c.w * s) / 2 - c.x * s;
    var ty = (H - c.h * s) / 2 - c.y * s;
    world.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')';
  }

  var tl = g.timeline({ paused: true });
  var camEase = reduced ? 'steps(1)' : 'power3.inOut';
  function cam(proxy, to, at, dur) { tl.to(proxy, Object.assign({ duration: dur, ease: camEase }, to), at); }

  var comments = $$('.s-comment');
  var rows = $$('.s-row');
  var chips = $$('.s-chip');
  var bars = { pos: $('.s-bar.pos'), neu: $('.s-bar.neu'), neg: $('.s-bar.neg') };
  var nums = { pos: $('.s-num[data-k=pos]'), neu: $('.s-num[data-k=neu]'), neg: $('.s-num[data-k=neg]') };
  var counts = { pos: 0, neu: 0, neg: 0 };

  // starting state
  g.set(comments, { autoAlpha: 0, y: reduced ? 0 : 14 });
  g.set($$('.s-comment .tag'), { autoAlpha: 0, scale: reduced ? 1 : .4 });
  g.set($$('.s-scan'), { xPercent: -100, autoAlpha: 0 });
  g.set($$('.s-strike'), { scaleX: 0 });
  g.set(rows, { autoAlpha: 0, backgroundColor: 'rgba(185,200,255,0)' });
  g.set($$('.legend > div'), { backgroundColor: 'rgba(54,82,227,0)' });
  g.set(chips, { autoAlpha: 0 });
  g.set([bars.pos, bars.neu, bars.neg], { width: '0%' });
  g.set($('.s-sel'), { x: 0 });
  $$('.s-val').forEach(function (v) { v.textContent = ''; });
  ['pos', 'neu', 'neg'].forEach(function (k) { nums[k].textContent = '0%'; });

  // set the split to new values: bars grow and the numbers count, with a flash
  function split(at, p, n, ng, flash) {
    var target = { pos: p, neu: n, neg: ng };
    ['pos', 'neu', 'neg'].forEach(function (k) {
      tl.to(bars[k], { width: target[k] + '%', duration: reduced ? 0 : .7, ease: 'power3.out' }, at);
      var from = { v: counts[k] };
      var el = nums[k];
      tl.to(from, {
        v: target[k], duration: reduced ? 0 : .7, ease: 'power2.out',
        onUpdate: function () { el.textContent = Math.round(from.v) + '%'; }
      }, at);
      if (flash !== false && target[k] !== counts[k]) {
        tl.to(el.parentNode, { keyframes: [{ backgroundColor: 'rgba(54,82,227,.18)', duration: .05 }, { backgroundColor: 'rgba(54,82,227,0)', duration: .9, ease: 'power1.out' }] }, at);
      }
      counts[k] = target[k];
    });
  }

  // one comment: arrives, gets scanned, gets a tag, and (unless spam) flies to a row
  function comment(i, at, rowIndex) {
    var c = comments[i];
    var tag = c.querySelector('.tag');
    var scan = c.querySelector('.s-scan');
    tl.to(c, { autoAlpha: 1, y: 0, duration: .5, ease: 'power3.out' }, at);
    tl.fromTo(scan, { xPercent: -100, autoAlpha: 1, immediateRender: false }, { xPercent: 100, duration: reduced ? 0 : .55, ease: 'power1.inOut' }, at + .35);
    tl.set(scan, { autoAlpha: 0 }, at + .9);
    tl.to(tag, { autoAlpha: 1, scale: 1, duration: .45, ease: reduced ? 'none' : 'back.out(2.2)' }, at + .8);
    if (rowIndex == null) {
      tl.to(c.querySelector('.s-strike'), { scaleX: 1, duration: .35, ease: 'power2.out' }, at + 1.1);
      tl.to(c, { opacity: .55, duration: .3 }, at + 1.3);
      return;
    }
    var chip = chips[rowIndex];
    var row = rows[rowIndex];
    var val = row.querySelector('.s-val');
    var from = pos(tag);
    var to = pos(val);
    var flyAt = at + 1.2;
    if (!reduced) {
      tl.set(chip, { x: from.x, y: from.y, autoAlpha: 1, scale: 1 }, flyAt);
      tl.to(chip, { x: to.x, duration: .75, ease: 'power2.inOut' }, flyAt);
      tl.to(chip, { keyframes: [{ y: Math.min(from.y, to.y) - 40, duration: .35, ease: 'power2.out' }, { y: to.y, duration: .4, ease: 'power2.in' }] }, flyAt);
      tl.to(chip, { scale: .9, autoAlpha: 0, duration: .15 }, flyAt + .72);
    }
    tl.to(row, { autoAlpha: 1, duration: .2 }, flyAt + .7);
    tl.to(row, { keyframes: [{ backgroundColor: 'rgba(185,200,255,1)', duration: .05 }, { backgroundColor: 'rgba(185,200,255,0)', duration: .9 }] }, flyAt + .7);
    var word = val.getAttribute('data-text');
    var typed = { n: 0 };
    tl.to(typed, {
      n: word.length, duration: reduced ? 0 : .35, ease: 'none',
      onUpdate: function () { val.textContent = word.slice(0, Math.round(typed.n)); }
    }, flyAt + .75);
    return flyAt + 1.0; // when the row is filled
  }

  // ---- the sequence ----
  cam(camD, shot.left, .3, 1.1);
  var r = comment(0, .8, 0);                 // Positive
  cam(camD, shot.right, 2.0, .9);
  cam(camM, shot.mMid, 1.9, .7);
  cam(camM, shot.mRight, 2.8, .6);
  split(r + .1, 100, 0, 0);
  cam(camD, shot.all, 3.6, 1.0);
  cam(camM, shot.mLeft, 3.9, .7);

  r = comment(1, 4.2, 1);                    // Neutral
  split(r + .1, 50, 50, 0);
  r = comment(2, 5.4, 2);                    // Negative
  split(r + .1, 33, 33, 34);
  comment(3, 6.6, null);                     // Spam, left out
  r = comment(4, 7.8, 3);                    // Positive
  split(r + .1, 50, 25, 25);

  // finale: zoom into the report and switch week, month, year
  cam(camD, shot.report, 9.6, 1.0);
  cam(camM, shot.mRight, 9.6, .8);
  var sel = $('.s-sel');
  var opts = $$('.s-opt');
  function pick(i, at) {
    tl.to(sel, { x: opts[i].offsetLeft - opts[0].offsetLeft, width: opts[i].offsetWidth, duration: reduced ? 0 : .4, ease: 'power3.inOut' }, at);
    opts.forEach(function (o, k) { tl.to(o, { color: k === i ? '#0A0F2C' : 'rgba(10,15,44,.55)', duration: .2 }, at); });
  }
  g.set(sel, { width: opts[0].offsetWidth });
  pick(1, 11.3); split(11.4, 46, 31, 23);
  pick(2, 12.5); split(12.6, 52, 29, 19);
  cam(camD, shot.all, 13.6, .8);

  tl.time(0, false);
  apply();
  return { tl: tl, apply: apply };
};
