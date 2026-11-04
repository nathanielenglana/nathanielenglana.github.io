// Shared helper plus the agent, research and content slides. Each slide is a
// fixed 1040 × 460 "world" filmed by a camera box; reel.js sets the timeline's
// time every frame. ?motion=full previews full motion when the system asks
// for less.
window.reelTimelines = window.reelTimelines || {};

window.reelScene = function (slide, shots, startD, startM) {
  var g = window.gsap;
  var world = slide.querySelector('.world');
  var stage = slide.parentNode;
  var reduced = !/[?&]motion=full/.test(location.search) &&
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tl = g.timeline({ paused: true });
  var camD = Object.assign({}, shots[startD]);
  var camM = Object.assign({}, shots[startM || startD]);
  var S = {
    g: g, tl: tl, world: world, reduced: reduced,
    $: function (s) { return world.querySelector(s); },
    $$: function (s) { return Array.prototype.slice.call(world.querySelectorAll(s)); },
    // position inside the world, ignoring the camera transform
    pos: function (el) {
      var x = 0, y = 0;
      while (el && el !== world) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
      return { x: x, y: y };
    },
    apply: function () {
      var W = stage.clientWidth, H = stage.clientHeight;
      var c = W <= 700 ? camM : camD;
      var s = Math.min(W / c.w, H / c.h);
      world.style.transform = 'translate(' + ((W - c.w * s) / 2 - c.x * s) + 'px,' +
        ((H - c.h * s) / 2 - c.y * s) + 'px) scale(' + s + ')';
    },
    // move the camera; mobile can take a different shot (or none)
    cam: function (d, at, dur, m) {
      var ease = reduced ? 'steps(1)' : 'power3.inOut';
      if (d) tl.to(camD, Object.assign({ duration: dur, ease: ease }, shots[d]), at);
      if (m) tl.to(camM, Object.assign({ duration: dur, ease: ease }, shots[m]), at);
    },
    hide: function (els) { g.set(els, { autoAlpha: 0 }); },
    // original text, saved on first read so a rebuild (after fonts load)
    // doesn't pick up the cleared, half-typed version
    text: function (el) {
      if (el.dataset.text == null) el.dataset.text = el.textContent;
      return el.dataset.text;
    },
    // fade + rise in
    rise: function (el, at, dur) {
      tl.fromTo(el, { autoAlpha: 0, y: reduced ? 0 : 12 }, { autoAlpha: 1, y: 0, duration: dur || .5, ease: 'power3.out', immediateRender: false }, at);
    },
    // springy entrance for small things like tags
    pop: function (el, at) {
      tl.fromTo(el, { autoAlpha: 0, scale: reduced ? 1 : .4 }, { autoAlpha: 1, scale: 1, duration: .45, ease: reduced ? 'none' : 'back.out(2.2)', immediateRender: false }, at);
    },
    // type text into an element over dur seconds
    type: function (el, text, at, dur) {
      var p = { n: 0 };
      tl.to(p, {
        n: text.length, duration: reduced ? .01 : dur, ease: 'none',
        onUpdate: function () { el.textContent = text.slice(0, Math.round(p.n)); }
      }, at);
    },
    // a quick background flash, then back to clear
    flash: function (el, color, at, back) {
      tl.to(el, { keyframes: [{ backgroundColor: color, duration: .05 }, { backgroundColor: back || color.replace(/[\d.]+\)$/, '0)'), duration: .9, ease: 'power1.out' }] }, at);
    },
    // fly a chip from one element to another along an arc
    fly: function (chip, fromEl, toEl, at, dur, lift, off) {
      if (reduced) return;
      var a = S.pos(fromEl), b = S.pos(toEl);
      if (off) { b.x += off.x; b.y += off.y; }
      dur = dur || .75;
      tl.set(chip, { x: a.x, y: a.y, autoAlpha: 1, scale: 1 }, at);
      tl.to(chip, { x: b.x, duration: dur, ease: 'power2.inOut' }, at);
      tl.to(chip, { keyframes: [
        { y: Math.min(a.y, b.y) - (lift || 40), duration: dur * .47, ease: 'power2.out' },
        { y: b.y, duration: dur * .53, ease: 'power2.in' }] }, at);
      tl.to(chip, { scale: .9, autoAlpha: 0, duration: .15 }, at + dur - .03);
    },
    done: function () {
      tl.time(0, false);
      S.apply();
      return { tl: tl, apply: S.apply };
    }
  };
  return S;
};

// ---------------------------------------------------------------- 1. agent
window.reelTimelines.agent = function (slide) {
  if (!window.gsap) return null;
  var S = window.reelScene(slide, {
    all:    { x: -24, y: -16, w: 1088, h: 492 },
    chat:   { x: -10, y: 50, w: 560, h: 370 },
    site:   { x: 440, y: 0, w: 620, h: 420 },
    units:  { x: 470, y: 110, w: 560, h: 300 },
    mChat:  { x: -12, y: 60, w: 444, h: 380 },
    mSite:  { x: 456, y: 40, w: 420, h: 380 },
    mUnits: { x: 456, y: 120, w: 420, h: 300 }
  }, 'all', 'mChat');
  var $ = S.$, tl = S.tl, g = S.g;

  var field = $('.a-field'), q = $('.a-q'), dots = $('.a-dots'), reply = $('.a-reply'),
      link = $('.a-link'), cursor = $('.a-cursor'), load = $('.a-load'), url = $('.a-url'),
      home = $('.a-home'), site = $('.a-site'), hl = $('.unit.hl');
  var replyText = reply.getAttribute('data-text');
  var qText = S.text(q);

  S.hide([q, dots, reply, link, cursor, site]);
  g.set(load, { scaleX: 0, autoAlpha: 1 });
  g.set(field, { textContent: '' });
  g.set(url, { textContent: '/' });
  g.set(reply, { textContent: '' });
  g.set(hl, { backgroundColor: 'rgba(238,242,255,0)', borderColor: 'rgba(10,15,44,.08)' });

  // customer types and sends
  S.cam('chat', .3, 1.1);
  S.type(field, qText, .9, 1.6);
  tl.to($('.a-send'), { keyframes: [{ scale: .85, duration: .1 }, { scale: 1, duration: .25, ease: 'back.out(3)' }] }, 2.6);
  tl.set(field, { textContent: '' }, 2.7);
  S.rise(q, 2.7, .45);
  // agent thinks, then answers word by word
  tl.to(dots, { autoAlpha: 1, duration: .2 }, 3.2);
  tl.to(dots, { autoAlpha: 0, duration: .15 }, 4.2);
  tl.set(reply, { autoAlpha: 1 }, 4.25);
  S.type(reply, replyText, 4.25, 1.1);
  S.pop(link, 5.4);
  // cursor comes in and clicks the link
  var lp = S.pos(link);
  tl.fromTo(cursor, { x: lp.x + 260, y: lp.y + 120, autoAlpha: 0 },
    { x: lp.x + 110, y: lp.y + 38, autoAlpha: 1, duration: S.reduced ? 0 : .8, ease: 'power2.inOut', immediateRender: false }, 5.8);
  tl.to(link, { keyframes: [{ scale: .96, backgroundColor: '#EEF2FF', duration: .12 }, { scale: 1, duration: .3, ease: 'back.out(3)' }] }, 6.6);
  tl.to(cursor, { autoAlpha: 0, duration: .2 }, 7.0);
  // the website opens on the right unit page
  S.cam('site', 6.8, 1.0, 'mSite');
  tl.to(load, { scaleX: 1, duration: .7, ease: 'power2.inOut' }, 7.0);
  tl.to(load, { autoAlpha: 0, duration: .2 }, 7.7);
  S.type(url, '/units/10x15', 7.0, .5);
  tl.to(home, { autoAlpha: 0, duration: .25 }, 7.6);
  tl.set(site, { autoAlpha: 1 }, 7.7);
  S.$$('.a-site > *').forEach(function (el, i) { S.rise(el, 7.7 + i * .09, .45); });
  S.cam('units', 8.6, .9, 'mUnits');
  tl.to(hl, { backgroundColor: 'rgba(238,242,255,1)', borderColor: '#3652E3', duration: .4 }, 9.0);
  tl.to(hl.querySelector('.box'), { backgroundColor: '#3652E3', duration: .4 }, 9.0);
  tl.to(hl.querySelector('.btnx'), { backgroundColor: '#3652E3', color: '#FFFFFF', duration: .4 }, 9.0);
  tl.to(hl, { keyframes: [{ scale: 1.03, duration: .25, ease: 'power2.out' }, { scale: 1, duration: .5, ease: 'power2.inOut' }] }, 9.0);
  S.cam('all', 10.6, 1.0, 'mChat');
  return S.done();
};

// ---------------------------------------------------------------- 3. research
window.reelTimelines.research = function (slide) {
  if (!window.gsap) return null;
  var S = window.reelScene(slide, {
    all:    { x: -24, y: -16, w: 1088, h: 492 },
    claims: { x: -10, y: 0, w: 560, h: 330 },
    c1:     { x: 470, y: 20, w: 590, h: 150 },
    c2:     { x: 470, y: 120, w: 590, h: 150 },
    c3:     { x: 470, y: 220, w: 590, h: 150 },
    mLeft:  { x: -12, y: 0, w: 464, h: 420 },
    mC1:    { x: 470, y: 0, w: 540, h: 400 },
    mC2:    { x: 470, y: 0, w: 540, h: 400 },
    mC3:    { x: 470, y: 0, w: 540, h: 400 },
    mSum:   { x: 470, y: 0, w: 540, h: 400 }
  }, 'claims', 'mLeft');
  var $$ = S.$$, tl = S.tl, g = S.g;

  var claims = $$('.r-claim'), quotes = $$('.r-q'), srcs = $$('.r-src'), slots = $$('.r-slot'),
      checks = $$('.r-check'), heads = $$('.r-head'), verdicts = $$('.r-verdict'),
      qlines = $$('.r-qline'), scans = $$('.r-scan'), pages = $$('.r-page'),
      srcChips = $$('.r-srcchip'), vChips = $$('.r-vchip');
  var notes = S.$('.r-notes'), lock = S.$('.r-lock'), summary = S.$('.r-summary'), me = S.$('.r-me');
  var qTexts = quotes.map(S.text);

  S.hide([].concat(claims, slots, checks, verdicts, srcChips, vChips, [notes, lock, summary, me]));
  quotes.forEach(function (q) { q.textContent = ''; });
  g.set(scans, { yPercent: -100, autoAlpha: 0 });

  // agent 1 gathers three quotes with their sources
  claims.forEach(function (c, i) {
    var at = .5 + i * 1.0;
    S.rise(c, at);
    S.type(quotes[i], qTexts[i], at + .2, .7);
  });
  S.rise(notes, 3.4);
  // hand-off: only the links go across; the notes get locked
  S.cam('all', 3.8, 1.0, 'mLeft');
  S.pop(lock, 4.3);
  tl.to(notes, { opacity: .45, duration: .4 }, 4.4);
  srcs.forEach(function (s, i) { S.fly(srcChips[i], s, heads[i], 4.6 + i * .15, .8, 60); });
  checks.forEach(function (c, i) { S.rise(c, 5.2 + i * .1, .4); });

  // agent 2 opens each page and looks for the quote
  var found = [true, true, false];
  var t = 6.0;
  checks.forEach(function (c, i) {
    S.cam('c' + (i + 1), t - .4, .7, 'mC' + (i + 1));
    tl.fromTo(pages[i], { scale: S.reduced ? 1 : .96 }, { scale: 1, duration: .3, ease: 'back.out(2)', immediateRender: false }, t);
    tl.fromTo(scans[i], { yPercent: -100, autoAlpha: 1 }, { yPercent: 500, duration: S.reduced ? 0 : .9, ease: 'power1.inOut', immediateRender: false }, t);
    tl.set(scans[i], { autoAlpha: 0 }, t + .9);
    if (found[i]) {
      tl.to(qlines[i], { backgroundColor: '#3652E3', duration: .25 }, t + .6);
    } else if (!S.reduced) {
      tl.to(pages[i], { keyframes: [{ x: -5, duration: .06 }, { x: 5, duration: .06 }, { x: -3, duration: .06 }, { x: 0, duration: .06 }] }, t + .95);
    }
    S.pop(verdicts[i], t + .95);
    t += 1.6;
  });

  // verdicts travel back to the claims
  S.cam('all', t - .2, .9, 'mLeft');
  verdicts.forEach(function (v, i) {
    S.fly(vChips[i], v, slots[i], t + .4 + i * .15, .8, 50);
    S.pop(slots[i], t + 1.15 + i * .15);
  });
  S.flash(claims[2], 'rgb(185,200,255)', t + 1.5, 'rgb(255,255,255)');
  S.rise(summary, t + 1.6);
  S.cam(null, t + 1.4, .7, 'mSum');
  S.pop(me, t + 2.2);
  return S.done();
};

// ---------------------------------------------------------------- 4. content
window.reelTimelines.content = function (slide) {
  if (!window.gsap) return null;
  var S = window.reelScene(slide, {
    all:   { x: -24, y: -20, w: 958, h: 410 },
    brief: { x: -10, y: 0, w: 640, h: 340 },
    pack:  { x: 330, y: 0, w: 640, h: 340 },
    postT: { x: 640, y: 14, w: 300, h: 290 },
    post:  { x: 590, y: 0, w: 400, h: 400 },
    mB:    { x: -12, y: 0, w: 354, h: 360 },
    mP:    { x: 338, y: 0, w: 314, h: 360 },
    mPost: { x: 610, y: 0, w: 360, h: 400 }
  }, 'brief', 'mB');
  var $ = S.$, $$ = S.$$, tl = S.tl, g = S.g;

  var cmd1 = $('.c-cmd1'), cmd2 = $('.c-cmd2'), brief = $('.c-brief'), pack = $('.c-pack');
  var bVals = $$('.c-brief .c-v'), pRows = $$('.c-pack .field-row');
  var img = $('.c-img'), checks = $$('.c-check');
  var chips = $$('.c-chip'), copyRow = $('.c-copyrow'), frame = $('.c-frame');
  var cmd1Text = S.text(cmd1), cmd2Text = S.text(cmd2);
  var bTexts = bVals.map(S.text);

  S.hide([brief, pack, checks, chips, pRows].reduce(function (a, b) { return a.concat(b); }, []));
  g.set([cmd1, cmd2], { textContent: '' });
  bVals.forEach(function (v) { v.textContent = ''; });
  g.set(img, { clipPath: 'inset(0% 0% 100% 0%)' });

  // step 1: the command writes a brief
  S.type(cmd1, cmd1Text, .4, 1.3);
  S.rise(brief, 1.9);
  bVals.forEach(function (v, i) { S.type(v, bTexts[i], 2.1 + i * .55, .5); });

  var cols = $$('.w-col'), dimEase = 'power2.inOut';

  // step 2: the brief is packaged with platform and format only
  S.cam('pack', 4.4, 1.1, 'mP');
  tl.to(cols[0], { opacity: .3, duration: .8, ease: dimEase }, 4.6);
  S.type(cmd2, cmd2Text, 4.9, .7);
  S.rise(pack, 5.6);
  pRows.forEach(function (r, i) { S.rise(r, 5.8 + i * .25, .4); });

  // step 3: push in on the empty frame; the copy lands in it and the post builds up
  S.cam('postT', 7.1, 1.2, 'mPost');
  tl.to(cols[1], { opacity: .3, duration: .8, ease: dimEase }, 7.5);
  var fw = frame.offsetWidth, fh = frame.offsetHeight;
  chips.forEach(function (c, i) {
    S.fly(c, copyRow, frame, 7.4 + i * .15, .9, 40,
      { x: fw / 2 - c.offsetWidth / 2, y: fh / 2 - c.offsetHeight / 2 + (i ? 14 : -14) });
  });
  tl.to(img, { clipPath: 'inset(0% 0% 76% 0%)', duration: .6, ease: 'power3.out' }, 8.4);
  tl.to(img, { clipPath: 'inset(0% 0% 22% 0%)', duration: .6, ease: 'power3.out' }, 9.0);
  tl.to(img, { clipPath: 'inset(0% 0% 0% 0%)', duration: .5, ease: 'power3.out' }, 9.6);
  // ease back just enough to fit the checks
  S.cam('post', 10.1, 1.0);
  checks.forEach(function (c, i) { S.rise(c, 10.6 + i * .4, .35); });

  // calm pull back to the whole flow, columns brighten as it goes
  S.cam('all', 12.4, 1.5, 'mPost');
  tl.to(cols.slice(0, 2), { opacity: 1, duration: 1.2, ease: dimEase }, 12.6);
  return S.done();
};
