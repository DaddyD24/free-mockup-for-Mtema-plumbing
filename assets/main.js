/* Mtema Plumbing & Maintenance. GSAP scroll motion runs everywhere unless reduced-motion is set. Lenis, cursor and magnetic buttons are desktop only (html.fine). Phones use native scroll and unpinned scrubs. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var NS = 'http://www.w3.org/2000/svg';

  /* 24-hour dial ticks (decorative, always drawn) */
  var tk = d.querySelector('.d-ticks');
  if (tk) {
    for (var i = 0; i < 24; i++) {
      var a = (i * 15 - 90) * Math.PI / 180, long = i % 6 === 0;
      var r1 = long ? 366 : 380, r2 = 410;
      var l = d.createElementNS(NS, 'line');
      l.setAttribute('x1', (Math.cos(a) * r1).toFixed(1));
      l.setAttribute('y1', (Math.sin(a) * r1).toFixed(1));
      l.setAttribute('x2', (Math.cos(a) * r2).toFixed(1));
      l.setAttribute('y2', (Math.sin(a) * r2).toFixed(1));
      if (long) l.setAttribute('class', 'long');
      tk.appendChild(l);
    }
  }

  if (!root.classList.contains('motion')) return;

  var CDN = {
    gsap: 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js',
    st: 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js',
    lenis: 'https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js'
  };
  function load(src) {
    return new Promise(function (res, rej) {
      var s = d.createElement('script');
      s.src = src; s.onload = res; s.onerror = rej; d.head.appendChild(s);
    });
  }
  function fail() { root.classList.remove('motion'); }

  var fine = root.classList.contains('fine');
  var wide = matchMedia('(min-width: 900px)').matches;
  Promise.all([load(CDN.gsap).then(function () { return load(CDN.st); }), fine ? load(CDN.lenis) : Promise.resolve()])
    .then(init).catch(fail);

  /* ---------- helpers ---------- */
  function splitChars(el) {
    var t = el.textContent;
    el.setAttribute('aria-hidden', 'true');
    el.textContent = '';
    Array.prototype.forEach.call(t, function (c) {
      var s = d.createElement('span');
      s.className = 'ch';
      s.textContent = c === ' ' ? ' ' : c;
      el.appendChild(s);
    });
    return el.querySelectorAll('.ch');
  }
  function splitWords(el) {
    var out = [];
    (function walk(node, parent) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(' ')); return; }
            var w = d.createElement('span'), wi = d.createElement('span');
            w.className = 'w'; wi.className = 'w-in'; wi.textContent = part;
            w.appendChild(wi); frag.appendChild(w); out.push(wi);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) {
          walk(n, n);
        }
      });
    })(el, el);
    return out;
  }

  function init() {
    var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger, Lenis = window.Lenis;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    var q = function (s, c) { return (c || d).querySelector(s); };
    var qa = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
    var EASE = 'power4.out';

    /* ---------- Lenis + ScrollTrigger ---------- */
    var lenis = null;
    if (fine) {
      lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
      qa('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
          var id = a.getAttribute('href');
          if (id.length < 2) return;
          var t = q(id);
          if (!t) return;
          e.preventDefault();
          lenis.scrollTo(id === '#top' ? 0 : t, { offset: id === '#top' ? 0 : -70, duration: 1.4 });
        });
      });
    }

    /* ---------- hero: intro ---------- */
    var lines = qa('.ln-in');
    var chars = [];
    lines.forEach(function (el) { chars = chars.concat(Array.prototype.slice.call(splitChars(el))); });
    var intro = gsap.timeline({ defaults: { ease: EASE } });
    gsap.set(chars, { yPercent: 115 });
    root.classList.add('motion-ready');
    intro
      .to('.hero .label', { opacity: 1, duration: .5 }, 0)
      .to(chars, { yPercent: 0, duration: .9, stagger: .028 }, .05)
      .fromTo('.hero-dial', { opacity: 0, scale: .92 }, { opacity: 1, scale: 1, duration: 1.1 }, .1)
      .to('.hero .lede', { opacity: 1, duration: .6 }, .55)
      .to('.hero .cta-row', { opacity: 1, duration: .6 }, .65)
      .to('.hero .week', { opacity: 1, duration: .6 }, .75);

    /* ---------- hero: pinned dial scrub ---------- */
    var ring = q('.d-prog');
    gsap.set(ring, { strokeDashoffset: 1 });
    var chips = qa('.week li');
    var rot = { a: 0 }, redEl = q('.m-red');
    var htl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: wide
        ? { trigger: '.hero', start: 'top top+=78', end: '+=110%', pin: true, scrub: true, anticipatePin: 1 }
        : { trigger: '.hero', start: 'top top+=60', end: 'bottom top+=60', scrub: .6 }
    });
    htl
      .to(ring, { strokeDashoffset: 0 }, 0)
      .to('.d-ticks', { rotation: 360, transformOrigin: '50% 50%', svgOrigin: '0 0' }, 0)
      .to('.m-green', { yPercent: -34, ease: 'power2.inOut' }, 0)
      .to('.m-gold', { yPercent: 34, ease: 'power2.inOut' }, 0)
      .to(rot, { a: 90, ease: 'power2.inOut', onUpdate: function () { redEl.setAttribute('transform', 'rotate(' + rot.a + ' 415 418)'); } }, 0)
      .to('.m-green', { yPercent: 0, ease: 'power2.inOut' }, .55)
      .to('.m-gold', { yPercent: 0, ease: 'power2.inOut' }, .55)
      .to('.dial', { scale: 1.06, transformOrigin: '50% 50%' }, 0)
      .to('.hero-copy', { y: -24 }, 0)
      .to('.ln-red .ln-in', { x: 18 }, .2);
    chips.forEach(function (c, i) {
      htl.fromTo(c, { backgroundColor: 'rgba(217,177,21,0)' }, { backgroundColor: 'rgba(217,177,21,1)', duration: .08, ease: 'power2.out' }, .1 + i * .11);
    });

    /* ---------- ticker ---------- */
    var track = q('.ticker-track');
    if (track) {
      var base = track.innerHTML;
      track.innerHTML = base + base + base;
      var third = 0, tx = 0;
      var measure = function () { third = track.scrollWidth / 3; };
      measure();
      ScrollTrigger.addEventListener('refreshInit', measure);
      gsap.ticker.add(function () {
        var v = lenis ? (lenis.velocity || 0) : 0;
        tx -= .7 + Math.abs(v) * .45;
        if (-tx >= third) tx += third;
        gsap.set(track, { x: tx });
      });
    }

    /* ---------- thesis: pinned scene ---------- */
    var words = [];
    var tt = q('.thesis-text');
    (function () {
      var nodes = Array.prototype.slice.call(tt.childNodes);
      nodes.forEach(function (n) {
        var host = n.nodeType === 1 ? n : null;
        var txt = n.textContent;
        var frag = d.createDocumentFragment();
        txt.split(/(\s+)/).forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(d.createTextNode(' ')); return; }
          var s = d.createElement('span'); s.className = 'tw'; s.textContent = p; frag.appendChild(s); words.push(s);
        });
        if (host) { host.textContent = ''; host.appendChild(frag); } else { tt.replaceChild(frag, n); }
      });
    })();
    gsap.set(words, { opacity: .16 });
    gsap.set('.scene .van', { x: -360 });
    var ttl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: wide
        ? { trigger: '.thesis', start: 'top top+=78', end: '+=170%', pin: true, scrub: true, anticipatePin: 1 }
        : { trigger: '.thesis', start: 'top 75%', end: 'bottom 70%', scrub: .6 }
    });
    ttl
      .to(words, { opacity: 1, stagger: .5, duration: .5 }, 0)
      .to('.scene .van', { x: 0, duration: 4.4, ease: 'power2.out' }, 1.2)
      .to('.scene .van-lamp', { opacity: 1, duration: .5 }, 3)
      .to('.scene .beam', { opacity: 1, duration: 1 }, 3.4)
      .to('.scene .win-glow', { opacity: 1, duration: 1.2 }, 4.6)
      .to('.scene .win-lit', { opacity: 1, duration: .6 }, 4.8)
      .to({}, { duration: .8 }, 5.6);

    /* ---------- split headings ---------- */
    qa('.split').forEach(function (h) {
      var words = splitWords(h);
      gsap.fromTo(words, { yPercent: 110 }, {
        yPercent: 0, duration: .85, ease: EASE, stagger: .05,
        scrollTrigger: { trigger: h, start: 'top 85%', once: true }
      });
    });

    /* ---------- services rows ---------- */
    gsap.set('.svc-list li', { opacity: 0, y: 36 });
    ScrollTrigger.batch('.svc-list li', {
      start: 'top 90%', once: true,
      onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: .8, ease: EASE, stagger: .07 }); }
    });

    /* ---------- why: reveal + parallax on markers ---------- */
    qa('.why-item').forEach(function (it, i) {
      gsap.fromTo(it, { opacity: 0, y: 48 }, { opacity: 1, y: 0, duration: .9, ease: EASE, scrollTrigger: { trigger: it, start: 'top 88%', once: true } });
      var m = q('.why-mark', it);
      gsap.fromTo(m, { yPercent: 12 }, { yPercent: -12, ease: 'none', scrollTrigger: { trigger: it, start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo(m, { rotation: i % 2 ? 12 : -12 }, { rotation: i % 2 ? -12 : 12, ease: 'none', scrollTrigger: { trigger: it, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    gsap.fromTo('.review-ph', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .8, ease: EASE, scrollTrigger: { trigger: '.review-ph', start: 'top 92%', once: true } });

    /* ---------- reach: panels ---------- */
    gsap.set('.route', { opacity: 0, y: 60 });
    ScrollTrigger.batch('.route', {
      start: 'top 90%', once: true,
      onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: .9, ease: EASE, stagger: .12 }); }
    });

    /* ---------- contact: pin pulse ---------- */
    gsap.fromTo('.pin-pulse', { scale: .6, transformOrigin: 'center', opacity: 1 }, { scale: 1.6, opacity: 0, duration: 2, ease: 'power2.out', repeat: -1 });

    /* ---------- custom cursor ---------- */
    if (fine) {
    var ring2 = q('.cursor-ring'), dot = q('.cursor-dot'), label = q('.cursor-label');
    var setDX = gsap.quickSetter(dot, 'x', 'px'), setDY = gsap.quickSetter(dot, 'y', 'px');
    var rx = gsap.quickTo(ring2, 'x', { duration: .35, ease: 'power3.out' });
    var ry = gsap.quickTo(ring2, 'y', { duration: .35, ease: 'power3.out' });
    addEventListener('pointermove', function (e) {
      root.classList.add('cursor-on');
      setDX(e.clientX); setDY(e.clientY); rx(e.clientX); ry(e.clientY);
      var t = e.target.closest ? e.target : null;
      var svc = t && t.closest('.svc');
      var link = t && t.closest('a,button');
      var dark = t && t.closest('.thesis,.contact,.site-foot,.route-wa,.route-call');
      ring2.classList.toggle('is-svc', !!svc);
      ring2.classList.toggle('is-link', !!link && !svc);
      ring2.classList.toggle('is-dark', !!dark && !svc);
      label.textContent = svc ? 'WhatsApp' : '';
      root.classList.toggle('cursor-svc', !!svc);
    }, { passive: true });
    root.addEventListener('mouseleave', function () { root.classList.remove('cursor-on'); });
    root.addEventListener('mouseenter', function () { root.classList.add('cursor-on'); });

    /* ---------- magnetic buttons ---------- */
    qa('[data-magnet]').forEach(function (b) {
      var mx = gsap.quickTo(b, 'x', { duration: .4, ease: 'power3.out' });
      var my = gsap.quickTo(b, 'y', { duration: .4, ease: 'power3.out' });
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * .28);
        my((e.clientY - (r.top + r.height / 2)) * .35);
      });
      b.addEventListener('pointerleave', function () { mx(0); my(0); });
    });

    }

    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    addEventListener('load', function () { ScrollTrigger.refresh(); });
  }
})();
