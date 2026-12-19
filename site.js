/* Portfolio behaviour: theme, command line + palette, context meter, attention arcs, session replay.
   Everything here is an enhancement; the page is complete without it. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CV = '/resume/Skerdian_Shehaj_Resume.pdf';

  /* ---------- theme ---------- */
  function setTheme(t) {
    root.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch (e) {}
    var m = $('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'light' ? '#eceff5' : '#10131a');
  }
  function toggleTheme() { var t = root.dataset.theme === 'light' ? 'dark' : 'light'; setTheme(t); return t; }
  $$('[data-toggle-theme]').forEach(function (b) { b.addEventListener('click', toggleTheme); });
  var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  $$('[data-open-palette] kbd').forEach(function (k) { k.textContent = mac ? '⌘K' : 'Ctrl K'; });

  /* ---------- terminal output ---------- */
  var out = $('#term-out');
  function print() {
    if (!out) return;
    out.textContent = '';
    Array.prototype.forEach.call(arguments, function (p) {
      if (typeof p === 'string') { out.appendChild(document.createTextNode(p)); return; }
      var a = document.createElement('a');
      a.href = p.href; a.textContent = p.text;
      if (p.href.indexOf('http') === 0) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      out.appendChild(a);
    });
  }
  function go(id) {
    var el = document.getElementById(id);
    if (window.portfolio && window.portfolio.stream) window.portfolio.stream.reveal(id);
    if (el) {
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      var head = el.querySelector('h1,h2');
      if (head) { head.setAttribute('tabindex', '-1'); head.focus({ preventScroll: true }); }
    }
    return el;
  }

  /* ---------- commands (shared by terminal and palette) ---------- */
  var commands = [
    { name: 'experience', desc: 'where he works', run: function () { go('experience'); print('Jumped to experience.'); } },
    { name: 'ai', desc: 'credentials and AI work', run: function () { go('ai'); print('Jumped to AI work. Every badge has a verification link.'); } },
    { name: 'projects', desc: 'selected work', run: function () { go('work'); print('Jumped to selected work.'); } },
    { name: 'workflow', desc: 'how I work with AI', run: function () { go('workflow'); print('Jumped to how I work with AI.'); } },
    { name: 'about', desc: 'a little context', run: function () { go('about'); print('Jumped to about.'); } },
    { name: 'contact', desc: 'email and links', run: function () { go('contact'); print('Email: ', { href: 'mailto:skerdianshehaj@gmail.com', text: 'skerdianshehaj@gmail.com' }); } },
    { name: 'cv', desc: 'open the résumé (PDF)', run: function () { window.open(CV, '_blank', 'noopener'); print('Opening the résumé (1 page PDF).'); } },
    { name: 'theme', desc: 'switch dark and light', run: function () { print('Theme: ' + toggleTheme() + '.'); } },
    { name: 'llms', desc: 'machine-readable summary', run: function () { window.open('/llms.txt', '_blank', 'noopener'); print('Opening /llms.txt, the same facts in plain text for agents.'); } },
    { name: 'whoami', desc: 'one-line answer', run: function () { print('Skerdian Shehaj. Software developer in Tirana. Java, SQL, API integrations, and AI agents.'); } },
    { name: 'motion', desc: 'turn typing animations on or off', run: function () {
        var off = false; try { off = localStorage.getItem('motion') === 'off'; } catch (e) {}
        try { off ? localStorage.removeItem('motion') : localStorage.setItem('motion', 'off'); } catch (e) {}
        if (off) print('Motion on. It applies the next time the page loads.');
        else { if (window.portfolio.stream) window.portfolio.stream.disable(); print('Motion off. Sections now show instantly, and it is remembered.'); }
      } },
    { name: 'help', desc: 'list commands', run: function () { print('Commands: ' + commands.filter(function (c) { return !c.hidden; }).map(function (c) { return c.name; }).join(', ') + ', clear. Try one.'); } },
    { name: 'clear', desc: 'clear the output', hidden: true, run: function () { print(''); } },
    { name: 'sudo hire skerdian', desc: '', hidden: true, run: function () { print('[sudo] permission granted. Say hello: ', { href: 'mailto:skerdianshehaj@gmail.com', text: 'skerdianshehaj@gmail.com' }); } }
  ];
  function runCommand(raw) {
    var text = raw.trim().replace(/^\//, '');
    if (!text) return false;
    var q = text.toLowerCase();
    var c = commands.filter(function (x) { return x.name === q; })[0];
    if (c) { c.run(''); return true; }
    var sp = text.search(/\s/), head = (sp < 0 ? text : text.slice(0, sp)).toLowerCase();
    c = commands.filter(function (x) { return x.takesArg && x.name === head; })[0];
    if (c) { c.run(sp < 0 ? '' : text.slice(sp).trim()); return true; }
    print('command not found: ' + q.slice(0, 40) + '. Try help, or ask a question: ask what does he do?');
    return false;
  }
  function setStatus(s) {
    if (s === 'ready' && replaying) return;            // the hero replay is still writing
    var t = $('#agent-status'), box = $('.status');
    if (t) t.textContent = s;
    if (box) box.classList.toggle('busy', s !== 'ready');
  }
  window.portfolio = window.portfolio || {};
  window.portfolio.print = print; window.portfolio.go = go; window.portfolio.commands = commands;
  window.portfolio.run = runCommand; window.portfolio.setStatus = setStatus;

  /* terminal form */
  var form = $('#term'), tin = $('#term-input');
  if (form && tin) {
    form.addEventListener('submit', function (e) { e.preventDefault(); runCommand(tin.value); tin.value = ''; });
    var hints = ['type help', 'try: cv', 'try: whoami', 'try: sudo hire skerdian', 'try: theme'], hi = 0;
    if (!reduced) setInterval(function () {
      if (document.hidden || document.activeElement === tin || tin.value) return;
      hi = (hi + 1) % hints.length; tin.placeholder = hints[hi];
    }, 3500);
  }

  /* ---------- palette ---------- */
  var dlg = $('#palette'), pin = $('#palette-input'), plist = $('#palette-list'), sel = 0, shown = [];
  function renderPalette() {
    var q = pin.value.trim().toLowerCase();
    shown = commands.filter(function (c) { return !c.hidden && (!q || c.name.indexOf(q) > -1 || c.desc.toLowerCase().indexOf(q) > -1); });
    if (sel >= shown.length) sel = 0;
    plist.textContent = '';
    shown.forEach(function (c, i) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option'); li.id = 'pal-' + i;
      li.setAttribute('aria-selected', String(i === sel));
      var a = document.createElement('span'); a.textContent = c.name;
      var b = document.createElement('small'); b.textContent = c.desc;
      li.appendChild(a); li.appendChild(b);
      li.addEventListener('click', function () { choose(i); });
      plist.appendChild(li);
    });
    var cnt = $('#palette-count'); if (cnt) cnt.textContent = shown.length + (shown.length === 1 ? ' command' : ' commands');
    if (shown[sel]) pin.setAttribute('aria-activedescendant', 'pal-' + sel); else pin.removeAttribute('aria-activedescendant');
  }
  function choose(i) {
    var c = shown[i]; if (!c) return;
    dlg.close();
    if (c.takesArg && tin) { go('contact'); tin.value = c.name + ' '; tin.focus({ preventScroll: true }); return; }
    c.run();
  }
  function openPalette() {
    if (!dlg || dlg.open) return;
    pin.value = ''; sel = 0; renderPalette(); dlg.showModal(); pin.focus();
  }
  if (dlg && pin) {
    $$('[data-open-palette]').forEach(function (b) { b.addEventListener('click', openPalette); });
    pin.addEventListener('input', function () { sel = 0; renderPalette(); });
    pin.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(shown.length, 1); renderPalette(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(shown.length, 1); renderPalette(); }
      else if (e.key === 'Enter') { e.preventDefault(); choose(sel); }
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && (e.key || '').toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
  });

  addEventListener('beforeprint', function () { $$('details').forEach(function (d) { d.open = true; }); });

  /* ---------- konami: debug view ---------- */
  var seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], pos = 0;
  document.addEventListener('keydown', function (e) {
    if (/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) { pos = 0; return; }
    var key = e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.repeat) return;
    pos = key === seq[pos] ? pos + 1 : (key === seq[0] ? 1 : 0);
    if (pos === seq.length) { pos = 0; root.classList.toggle('debug'); print('Debug view ' + (root.classList.contains('debug') ? 'on' : 'off') + '. This is how the page is structured.'); }
  });

  /* ---------- footer year (the HTML keeps a static fallback) ---------- */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- run-log elapsed time (computed from the real start date) ---------- */
  var elapsed = $('#elapsed');
  if (elapsed) {
    var now = new Date(), months = (now.getFullYear() - 2023) * 12 + now.getMonth() - 3;
    var yy = Math.floor(months / 12), mm = months % 12, parts = [];
    if (yy) parts.push(yy + (yy === 1 ? ' year' : ' years'));
    if (mm) parts.push(mm + (mm === 1 ? ' month' : ' months'));
    if (parts.length) elapsed.textContent = ' · ' + parts.join(' ');
  }

  /* ---------- workflow rail: one pulse down the rail when first seen ---------- */
  var flow = $('.flow');
  if (flow && 'IntersectionObserver' in window && !reduced) {
    var fo = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { flow.classList.add('go'); fo.disconnect(); }
    }, { threshold: 0.35 });
    fo.observe(flow);
  }

  /* ---------- context meter ---------- */
  var meter = $('.meter'), mLabel = $('#meter-label'), mFill = $('#meter-fill'), ticking = false;
  var totalTokens = Math.round(((document.body.textContent || '').replace(/\s+/g, ' ').length) / 4);
  function updateMeter() {
    ticking = false;
    var max = document.documentElement.scrollHeight - innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 1;
    var full = p > 0.985;
    mFill.style.width = (p * 100).toFixed(1) + '%';
    mLabel.textContent = full ? 'context full: say hi' : 'context ' + Math.round(p * 100) + '% · ' + (totalTokens * p / 1000).toFixed(1) + 'k tokens';
    meter.classList.toggle('full', full);
  }
  if (meter) {
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(updateMeter); } }, { passive: true });
    addEventListener('resize', updateMeter);
    updateMeter();
  }

  /* ---------- attention arcs ---------- */
  var relations = {
    backend: { java: 0.95, spring: 0.8, sql: 0.6, rest: 0.45 },
    builds: { docker: 0.55, git: 0.5, coding: 0.8, react: 0.3 },
    ai: { coding: 0.9, agents: 0.85 },
    agents: { agents: 0.95, coding: 0.7 }
  };
  var hero = $('#home'), svg = $('.arcs'), chips = $('.results');
  var NS = 'http://www.w3.org/2000/svg';
  function clearArcs() {
    if (!svg) return;
    svg.textContent = '';
    $$('.w.on').forEach(function (w) { w.classList.remove('on'); });
    if (chips) { chips.classList.remove('dim'); $$('li.hot', chips).forEach(function (l) { l.classList.remove('hot'); }); }
  }
  function showArcs(word) {
    if (!svg || !hero || !chips || replaying) return;
    clearArcs();
    var rel = relations[word.dataset.k]; if (!rel) return;
    word.classList.add('on'); chips.classList.add('dim');
    var base = hero.getBoundingClientRect(), wr = word.getBoundingClientRect();
    var x1 = wr.left + wr.width / 2 - base.left, y1 = wr.bottom - base.top;
    Object.keys(rel).forEach(function (id) {
      var chip = $('[data-id="' + id + '"]', chips); if (!chip) return;
      chip.classList.add('hot');
      var cr = chip.getBoundingClientRect();
      var x2 = cr.left + cr.width / 2 - base.left, y2 = cr.top - base.top, dy = Math.max(40, (y2 - y1) * 0.55);
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', 'M' + x1 + ',' + y1 + ' C' + x1 + ',' + (y1 + dy) + ' ' + x2 + ',' + (y2 - dy) + ' ' + x2 + ',' + y2);
      p.style.strokeOpacity = String(0.25 + rel[id] * 0.75);
      p.style.strokeWidth = String(1 + rel[id] * 1.6);
      svg.appendChild(p);
      var len = p.getTotalLength(); p.style.setProperty('--len', len);
    });
  }
  $$('.w').forEach(function (w) {
    w.addEventListener('mouseenter', function () { showArcs(w); });
    w.addEventListener('mouseleave', function () { if (!w.dataset.pin) clearArcs(); });
    w.addEventListener('click', function () {
      if (w.dataset.pin) { delete w.dataset.pin; clearArcs(); return; }
      $$('.w').forEach(function (o) { delete o.dataset.pin; });
      showArcs(w); w.dataset.pin = '1';
    });
  });
  function clearAll() { $$('.w').forEach(function (o) { delete o.dataset.pin; }); clearArcs(); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') clearAll(); });
  addEventListener('resize', clearAll);

  /* ---------- session replay (scripted, played once per visit) ---------- */
  var replaying = false;
  function startReplay() {
    var cmd = $('.cmd'), caret = $('.caret'), trace = $('.replay-step'), lines = $$('.trace li'), answerTurns = $$('.hero-answer');
    if (!cmd || !trace || answerTurns.length < 2) { root.classList.remove('pre'); return; }
    var full = cmd.textContent, skipped = false, h1 = $('#intro-title');
    var lede = $('.lede'), actions = $('.actions', answerTurns[0]), results = answerTurns[1];
    var count = {
      resume: '1 page', creds: $$('.cred').length + ' verified', projects: $$('.projects > li').length + ' repositories', experience: '1 role'
    };
    $$('.res').forEach(function (r) { if (count[r.dataset.res]) r.textContent = count[r.dataset.res]; });

    /* tokenise the headline (keeps the interactive words intact) */
    var toks = [];
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement('span'); s.className = 'tok wait'; s.textContent = part; toks.push(s); frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) wrap(n);
      });
    })(h1);

    replaying = true; setStatus('writing…');
    hero.classList.add('replaying');
    cmd.textContent = '';
    trace.classList.add('pending');
    lines.forEach(function (l) { l.classList.add('pending'); });
    answerTurns.forEach(function (t) { t.classList.add('pending'); });
    [lede, actions].forEach(function (el) { el.classList.add('pending'); });
    root.classList.remove('pre');

    var skipBtn = document.createElement('button');
    skipBtn.type = 'button'; skipBtn.className = 'skip-replay'; skipBtn.textContent = 'skip replay';
    hero.insertBefore(skipBtn, hero.firstChild);

    function sleep(ms) { return new Promise(function (r) { if (skipped) r(); else setTimeout(r, ms); }); }
    function finish() {
      skipped = true; replaying = false;
      cmd.textContent = full;
      [trace].concat(lines, answerTurns, [lede, actions]).forEach(function (el) { el.classList.remove('pending'); });
      toks.forEach(function (t) { t.classList.remove('wait'); });
      hero.classList.remove('replaying'); setStatus('ready');
      if (caret) caret.classList.add('off');
      $$('.res.pending, .thinking').forEach(function (el) { el.classList.remove('pending', 'thinking'); });
      skipBtn.remove();
      removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') finish(); }
    skipBtn.addEventListener('click', finish);
    addEventListener('keydown', onKey);
    addEventListener('wheel', finish, { once: true, passive: true });
    try { sessionStorage.setItem('replayed', '1'); } catch (e) {}

    (async function () {
      await sleep(350);
      for (var i = 0; i < full.length && !skipped; i++) { cmd.textContent = full.slice(0, i + 1); await sleep(26); }
      await sleep(350);
      trace.classList.remove('pending');
      for (var j = 0; j < lines.length && !skipped; j++) {
        var res = $('.res', lines[j]);
        lines[j].classList.remove('pending');
        if (res) { res.classList.add('pending'); }
        lines[j].classList.toggle('thinking', !res);
        await sleep(res ? 420 : 650);
        if (res) res.classList.remove('pending');
        lines[j].classList.remove('thinking');
      }
      answerTurns[0].classList.remove('pending');
      for (var k = 0; k < toks.length && !skipped; k++) { toks[k].classList.remove('wait'); await sleep(40); }
      await sleep(180); lede.classList.remove('pending');
      await sleep(260); actions.classList.remove('pending');
      await sleep(260); answerTurns[1].classList.remove('pending');
      await sleep(300);
      finish();
    })();
  }

  if (root.classList.contains('pre') && !reduced) startReplay();
  else root.classList.remove('pre');
})();
