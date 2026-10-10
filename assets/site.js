// Custom GA4 events. Each call is skipped until the gtag snippet is on the page.
(function () {
  function send(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }

  var project = document.body.getAttribute('data-project');
  if (project) send('project_view', { project_name: project });

  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[data-event]');
    if (!link) return;
    send(link.getAttribute('data-event'), {
      link_label: link.getAttribute('data-label') || link.textContent.trim(),
      link_url: link.href
    });
  });
})();

// Subtle entrance: fade plus a 6px rise when a block scrolls into view.
(function () {
  if (!('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js');
  var blocks = document.querySelectorAll('.hero-copy, .field, figure, .section-head, .card, .stat, .jobs li, .prose, .plain, .swatches');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      el.classList.add('in');
      io.unobserve(el);
      // hand the element back to its own hover transitions once it has settled
      setTimeout(function () {
        el.classList.remove('reveal', 'in');
        el.style.transitionDelay = '';
      }, 600);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  blocks.forEach(function (el, i) {
    el.classList.add('reveal');
    // small stagger for items that sit in the same row
    el.style.transitionDelay = (i % 4) * 40 + 'ms';
    io.observe(el);
  });
})();
