/* Section streaming: each section plays like a prompt and response when first scrolled to.
   Content is always present in the HTML. Pending text is only made transparent, so nothing
   moves, find-in-page works, and assistive tech reads everything. */
(function () {
  'use strict';
  var root = document.documentElement;
  var P = window.portfolio || (window.portfolio = {});
  if (!root.classList.contains('stream') || !('IntersectionObserver' in window)) { root.classList.remove('stream'); return; }

  var blocks = Array.prototype.slice.call(document.querySelectorAll('main .block'));
  if (!blocks.length) { root.classList.remove('stream'); return; }
  var state = new Map();           // block -> { skip, playing }
  var queue = [], busy = false, current = null, disabled = false;

  function status(s) { if (P.setStatus) P.setStatus(s); }
  function sleep(ctx, ms) { return new Promise(function (r) { if (ctx.skip) r(); else setTimeout(r, ms); }); }
  function done(b) { b.classList.remove('sx-run'); b.classList.add('sx-done'); Array.prototype.forEach.call(b.querySelectorAll('.sx-row'), function (e) { e.classList.remove('sx-row', 'in'); }); Array.prototype.forEach.call(b.querySelectorAll('.tok.wait'), function (t) { t.classList.remove('wait'); }); Array.prototype.forEach.call(b.querySelectorAll('.who.thinking'), function (w) { w.classList.remove('thinking'); }); }

  /* split text nodes into word spans (keeps links and inline elements intact) */
  function wrap(node, toks) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        if (!n.textContent.trim()) return;
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var s = document.createElement('span'); s.className = 'tok wait'; s.textContent = part; toks.push(s); frag.appendChild(s);
        });
        node.replaceChild(frag, n);
      } else if (n.nodeType === 1 && !/^(SCRIPT|STYLE|SVG)$/i.test(n.tagName)) wrap(n, toks);
    });
  }

  /* what to reveal inside an answer turn: words for headings and paragraphs, rows for everything else */
  function collect(el, out) {
    Array.prototype.forEach.call(el.children, function (c) {
      if (c.classList.contains('who')) return;
      var t = c.tagName;
      if (/^H[1-3]$/.test(t) || (t === 'P' && !c.matches('.skills, .when, .note, .call'))) out.push({ kind: 'words', el: c });
      else if (/^(UL|OL|DL)$/.test(t)) Array.prototype.forEach.call(c.children, function (r) { out.push({ kind: 'row', el: r }); });
      else if (t === 'DIV' && !c.matches('.ask-chips, .actions')) collect(c, out);
      else out.push({ kind: 'row', el: c });
    });
  }

  function typePrompt(ctx, turn) {
    var p = turn.querySelector('.prompt');
    if (!p) return Promise.resolve();
    var textNode = null;
    Array.prototype.forEach.call(p.childNodes, function (n) { if (n.nodeType === 3 && n.textContent.trim()) textNode = n; });
    if (!textNode) return Promise.resolve();
    var full = textNode.textContent.trim(), cmd = document.createElement('span'), caret = document.createElement('span');
    cmd.className = 'cmd'; caret.className = 'caret'; caret.setAttribute('aria-hidden', 'true');
    p.replaceChild(cmd, textNode); p.insertBefore(document.createTextNode(' '), cmd); p.appendChild(caret);
    cmd.textContent = full; p.style.minHeight = p.offsetHeight + 'px'; cmd.textContent = '';   // reserve the final height so wrapping text does not shift the page
    return (async function () {
      for (var i = 0; i < full.length && !ctx.skip; i++) { cmd.textContent = full.slice(0, i + 1); await sleep(ctx, 22); }
      cmd.textContent = full; caret.remove(); p.style.minHeight = '';
    })();
  }

  async function play(b) {
    var ctx = state.get(b); if (!ctx || ctx.played) return; ctx.played = true;
    var r = b.getBoundingClientRect();
    if (r.bottom < 0) { done(b); return; }          // already scrolled past: no show
    if (document.hidden) ctx.skip = true;
    current = b; status('writing…');
    b.classList.add('sx-run');
    var turns = [], promptTurn = null, answers = [], units = [];
    try {
      turns = Array.prototype.slice.call(b.querySelectorAll(':scope > .turn'));
      promptTurn = turns[0]; answers = turns.slice(1);
      if (!promptTurn) return;
      // hide every unit first (same tick, before any turn becomes visible)
      answers.forEach(function (t) {
        var us = []; collect(t, us);
        us.forEach(function (u) {
          if (u.kind === 'words') { u.toks = []; wrap(u.el, u.toks); } else u.el.classList.add('sx-row');
        });
        units.push({ turn: t, items: us });
      });
      var totalWords = 0, totalRows = 0;
      units.forEach(function (g) { g.items.forEach(function (u) { if (u.kind === 'words') totalWords += u.toks.length; else totalRows++; }); });
      var wd = Math.min(32, Math.max(4, 1800 / Math.max(totalWords, 1))), rd = Math.min(80, Math.max(25, 800 / Math.max(totalRows, 1)));
      promptTurn.classList.add('sx-on');
      await typePrompt(ctx, promptTurn);
      await sleep(ctx, 120);
      for (var g = 0; g < units.length && !ctx.skip; g++) {
        var who = units[g].turn.querySelector('.who');
        units[g].turn.classList.add('sx-on');
        if (who && g === 0) { who.classList.add('thinking'); await sleep(ctx, 320); who.classList.remove('thinking'); }
        var items = units[g].items;
        for (var i = 0; i < items.length && !ctx.skip; i++) {
          var u = items[i];
          if (u.kind === 'words') { for (var k = 0; k < u.toks.length && !ctx.skip; k++) { u.toks[k].classList.remove('wait'); await sleep(ctx, wd); } }
          else { u.el.classList.add('in'); await sleep(ctx, rd); }
        }
      }
    } finally {
      turns.forEach(function (t) { t.classList.add('sx-on'); });
      done(b); ctx.skip = true; current = null;
    }
  }

  function pump() {
    if (busy || disabled) return;
    var b = queue.shift();
    if (!b) { status('ready'); return; }
    if (queue.length) state.get(b).skip = true;      // more is waiting: only the last block animates
    busy = true;
    play(b).then(function () { busy = false; pump(); }, function () { busy = false; pump(); });
  }
  function enqueue(b) {
    var ctx = state.get(b);
    if (!ctx || ctx.queued || ctx.played) return;
    if (b.getBoundingClientRect().bottom < 0) { ctx.played = true; done(b); return; }
    if (current && current !== b) state.get(current).skip = true;   // the reader moved on
    ctx.queued = true; queue.push(b); pump();
  }

  /* make something visible immediately (jumps, hashes, palette, ask links, print) */
  function reveal(id) {
    var el = typeof id === 'string' ? document.getElementById(id) : id; if (!el) return;
    var b = el.closest ? el.closest('.block') : null; if (!b) return;
    var ctx = state.get(b); if (!ctx) return;
    ctx.skip = true; ctx.played = true;
    queue = queue.filter(function (x) { return x !== b; });
    if (current !== b) done(b);
  }
  function finishAll() { blocks.forEach(function (b) { var c = state.get(b); c.skip = true; c.played = true; }); queue = []; blocks.forEach(function (b) { if (current !== b) done(b); }); }
  function disable() { disabled = true; finishAll(); root.classList.remove('stream', 'stream-ready'); status('ready'); }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var b = e.target, ctx = state.get(b);
      if (!ctx || ctx.played || ctx.queued) { if (ctx && (ctx.played)) io.unobserve(b); return; }
      if (!e.isIntersecting) { if (e.boundingClientRect.bottom < 0) { ctx.played = true; done(b); io.unobserve(b); } return; }
      var big = e.intersectionRect.height >= innerHeight * 0.4;
      if (e.intersectionRatio >= 0.25 || big) { io.unobserve(b); enqueue(b); }
    });
  }, { threshold: Array.from({ length: 21 }, function (_, i) { return i / 20; }) });

  blocks.forEach(function (b) { state.set(b, { skip: false, played: false, queued: false }); });
  root.classList.add('stream-ready');
  blocks.forEach(function (b) { io.observe(b); });

  /* anything already scrolled past completes without a show */
  var sweeping = false;
  addEventListener('scroll', function () {
    if (sweeping) return; sweeping = true;
    requestAnimationFrame(function () {
      sweeping = false;
      blocks.forEach(function (b) {
        var c = state.get(b);
        if (!c.played && !c.queued && b.getBoundingClientRect().bottom < 0) { c.played = true; done(b); io.unobserve(b); }
      });
    });
  }, { passive: true });

  /* user intent beats animation */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href').length > 1) reveal(a.getAttribute('href').slice(1));
    else if (current && current.contains(e.target)) { state.get(current).skip = true; }
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && current) state.get(current).skip = true; });
  document.addEventListener('focusin', function (e) { if (!(current && current.contains(e.target))) reveal(e.target); });
  addEventListener('hashchange', function () { reveal(location.hash.slice(1)); });
  if (location.hash.length > 1) reveal(location.hash.slice(1));
  addEventListener('beforeprint', finishAll);
  document.addEventListener('visibilitychange', function () { if (document.hidden && current) state.get(current).skip = true; });

  P.stream = { reveal: reveal, finishAll: finishAll, disable: disable };
})();
