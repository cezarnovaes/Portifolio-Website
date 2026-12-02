(function () {
  var root = document.documentElement;

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }

  // Language
  var langBtn = document.getElementById('lang-btn');
  if (langBtn) {
    langBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-lang') === 'en' ? 'pt' : 'en';
      root.setAttribute('data-lang', next);
      root.lang = next === 'en' ? 'en' : 'pt-BR';
      save('lang', next);
    });
  }

  // Theme
  var themeBtn = document.getElementById('theme-btn');
  function currentTheme() {
    var t = root.getAttribute('data-theme');
    if (t) return t;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      save('theme', next);
    });
  }

  // Nav border on scroll
  var nav = document.querySelector('.nav');
  function onScroll() { if (nav) nav.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Carousels
  var ARROW_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
  var isEn = function () { return root.getAttribute('data-lang') === 'en'; };

  document.querySelectorAll('[data-carousel]').forEach(function (car) {
    var track = car.querySelector('.track');
    var slides = Array.prototype.slice.call(track.querySelectorAll('.slide'));
    slides.forEach(function (s, i) {
      s.addEventListener('click', function () { openLightbox(slides, i); });
    });
    var hint = document.createElement('span');
    hint.className = 'zoom-hint';
    hint.innerHTML = '<span data-l="pt">Clique para ampliar</span><span data-l="en">Click to enlarge</span>';
    car.appendChild(hint);
    if (slides.length < 2) return;

    var prev = document.createElement('button');
    prev.type = 'button'; prev.className = 'c-btn c-prev'; prev.innerHTML = ARROW_L; prev.setAttribute('aria-label', 'Imagem anterior');
    var next = document.createElement('button');
    next.type = 'button'; next.className = 'c-btn c-next'; next.innerHTML = ARROW_R; next.setAttribute('aria-label', 'Próxima imagem');
    var dots = document.createElement('div');
    dots.className = 'dots';
    slides.forEach(function (_, i) {
      var d = document.createElement('button');
      d.type = 'button';
      d.setAttribute('aria-label', (i + 1) + ' / ' + slides.length);
      d.addEventListener('click', function () { go(i); });
      dots.appendChild(d);
    });
    car.appendChild(prev); car.appendChild(next); car.appendChild(dots);

    function index() { return Math.round(track.scrollLeft / Math.max(track.clientWidth, 1)); }
    function go(i) {
      i = (i + slides.length) % slides.length;
      track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
    }
    function update() {
      var i = index();
      Array.prototype.forEach.call(dots.children, function (d, k) { d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    }
    prev.addEventListener('click', function () { go(index() - 1); });
    next.addEventListener('click', function () { go(index() + 1); });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(index() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index() - 1); }
    });
    window.addEventListener('resize', update);
    update();
  });

  // Lightbox
  var lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.innerHTML = '<img alt=""><p class="lb-cap"></p>' +
    '<button type="button" class="lb-btn lb-close" aria-label="Fechar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' +
    '<button type="button" class="lb-btn lb-prev" aria-label="Anterior">' + ARROW_L + '</button>' +
    '<button type="button" class="lb-btn lb-next" aria-label="Próxima">' + ARROW_R + '</button>';
  document.body.appendChild(lb);
  var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('.lb-cap');
  var lbSet = [], lbIdx = 0, lastFocus = null;
  function showLb() {
    var img = lbSet[lbIdx].querySelector('img');
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = img.alt + (lbSet.length > 1 ? '  ·  ' + (lbIdx + 1) + ' / ' + lbSet.length : '');
    lb.querySelector('.lb-prev').style.display = lbSet.length > 1 ? '' : 'none';
    lb.querySelector('.lb-next').style.display = lbSet.length > 1 ? '' : 'none';
  }
  function openLightbox(set, i) {
    lbSet = set; lbIdx = i; lastFocus = document.activeElement;
    showLb(); lb.classList.add('open'); document.body.style.overflow = 'hidden';
    lb.querySelector('.lb-close').focus();
  }
  function closeLb() {
    lb.classList.remove('open'); document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  function step(d) { lbIdx = (lbIdx + d + lbSet.length) % lbSet.length; showLb(); }
  lb.querySelector('.lb-close').addEventListener('click', closeLb);
  lb.querySelector('.lb-prev').addEventListener('click', function () { step(-1); });
  lb.querySelector('.lb-next').addEventListener('click', function () { step(1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });

  // Reveal on scroll
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach(function (el) { io.observe(el); });
})();
