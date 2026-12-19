/* "Ask this page": local keyword retrieval over the page's own text.
   No model, no network, no storage. Registers an `ask` command with site.js. */
(function () {
  'use strict';
  var P = window.portfolio;
  if (!P) return;
  var STOP = new Set('a an the is are was were be been to of in on at for and or with what who whom how does do did he his him her it its this that which about me tell can you i my your has have had from as by any there their they them please show where when why much many tell know get use using'.split(' '));
  var SYN = {
    job: 'experience work', role: 'experience work', employer: 'cdata', company: 'cdata', work: 'experience',
    built: 'project', build: 'project', made: 'project', repo: 'project', repos: 'project',
    cert: 'credential', certificate: 'credential', certification: 'credential', course: 'credential', badge: 'credential', credential: 'credential',
    hire: 'email contact', reach: 'email contact', contact: 'email', mail: 'email',
    cv: 'resume', resume: 'resume', llm: 'ai', agent: 'ai agents', agents: 'ai agents', skill: 'stack', skills: 'stack', tech: 'stack', stack: 'stack'
  };
  function stem(w) { return w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w; }
  function tokens(s) {
    return (s.toLowerCase().match(/[a-z0-9+#]+/g) || []).filter(function (w) { return w.length > 1 && !STOP.has(w); });
  }
  function expand(ws) {
    var out = [];
    ws.forEach(function (w) {
      out.push(stem(w));
      if (SYN[w]) SYN[w].split(' ').forEach(function (x) { out.push(stem(x)); });
    });
    return out;
  }

  /* which section a question is most likely about (added to the keyword score) */
  var INTENT = [
    [/\b(work(s|ed)?\s+(at|for)|job|role|employer|company|cdata|career|experience|position|do(es)? .* do)\b|\bat work\b|\bwhat does he do\b/, 'experience'],
    [/\b(credential|certif\w*|course|badge|learn\w*|ibm|anthropic|train\w*)\b/, 'ai'],
    [/\b(built|build|project|repo|repos|repositor\w*|github|made|created)\b/, 'work'],
    [/\b(contact|email|e-mail|hire|hiring|reach|linkedin|message|talk)\b/, 'contact'],
    [/\b(based|live|lives|located|location|tirana|albania|hobb\w*|chess|movie|about|background|who is)\b/, 'about'],
    [/\b(workflow|process|approach|method|how .* (use|work with) ai|ai workflow)\b/, 'workflow'],
    [/\b(stack|skills?|tech\w*|tools?|languages?|frameworks?)\b/, 'about'],
    [/\b(resume|cv|download)\b/, 'experience']
  ];
  function intentBoost(q) {
    var b = {}; q = q.toLowerCase();
    INTENT.forEach(function (r) { if (r[0].test(q)) b[r[1]] = (b[r[1]] || 0) + 3; });
    return b;
  }

  var passages = [];
  Array.prototype.forEach.call(document.querySelectorAll('main section[id]'), function (sec) {
    var headEl = sec.querySelector('h1,h2'), head = headEl ? headEl.textContent : sec.id;
    var seen = new Set();
    function add(text) {
      text = text.replace(/\s+/g, ' ').trim();
      if (text.length < 25 || seen.has(text)) return;
      seen.add(text);
      var set = new Set(expand(tokens(text + ' ' + head + ' ' + sec.id)));
      passages.push({ text: text, id: sec.id, head: new Set(expand(tokens(head + ' ' + sec.id))), set: set });
    }
    Array.prototype.forEach.call(sec.querySelectorAll('p, li, .stack > div'), function (el) {
      if (el.closest('.term, .trace, .sr-only, .results, .actions, .prompt')) return;
      if (el.matches('li') && el.querySelector('p, details')) {
        var sm = el.querySelector('summary');
        if (sm) {
          var lead = sm.querySelector('span:last-child'), sk = el.querySelector('.skills');
          add((lead ? lead.textContent : sm.textContent) + (sk ? ' (' + sk.textContent + ')' : ''));
        }
        else add(el.innerText || el.textContent);
        return;
      }
      if (el.closest('li') && !el.matches('li')) return;
      add(el.innerText || el.textContent);
    });
  });
  var df = {};
  passages.forEach(function (p) { p.set.forEach(function (w) { df[w] = (df[w] || 0) + 1; }); });

  function search(q) {
    var qs = Array.from(new Set(expand(tokens(q))));
    if (!qs.length) return [];
    var boost = intentBoost(q);
    return passages.map(function (p) {
      var s = 0;
      qs.forEach(function (w) {
        if (p.set.has(w)) s += Math.log(1 + passages.length / (df[w] || 1)) + (p.head.has(w) ? 0.6 : 0);
      });
      if (s > 0) s += boost[p.id] || 0; else if (boost[p.id]) s = 1.3;
      return { p: p, s: s };
    }).filter(function (r) { return r.s >= 1.2; })
      .sort(function (a, b) { return b.s - a.s; });
  }

  function clip(t) { return t.length > 230 ? t.slice(0, 227).replace(/\s+\S*$/, '') + '…' : t; }

  P.commands.splice(Math.max(0, P.commands.map(function (c) { return c.name; }).indexOf('help')), 0, {
    name: 'ask', desc: 'ask a question about this page', takesArg: true,
    run: function (q) {
      if (!q) { P.print('Ask in plain words, e.g. ask what does he do at work? (local search over this page, no model)'); return; }
      var hits = search(q), picked = [], ids = {};
      hits.forEach(function (r) { if (picked.length < 2 && !ids[r.p.id + r.p.text.slice(0, 20)]) { picked.push(r); ids[r.p.id + r.p.text.slice(0, 20)] = 1; } });
      if (!picked.length) { P.print('No match on this page for "' + q.slice(0, 60) + '". Try: ask his projects, ask AI credentials, or help.'); return; }
      var parts = ['› ' + q.slice(0, 80) + '\n'];
      picked.forEach(function (r, i) {
        parts.push('\n' + clip(r.p.text) + ' ');
        parts.push({ href: '#' + r.p.id, text: '[' + r.p.id + ']' });
      });
      if (/\b(resume|cv|download)\b/i.test(q)) { parts.push('\n\nRésumé (PDF): '); parts.push({ href: '/resume/Skerdian_Shehaj_Resume.pdf', text: 'open the CV' }); }
      parts.push('\n\nLocal search over this page. No model, no network.');
      P.print.apply(null, parts);
    }
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-ask]'), function (b) {
    b.addEventListener('click', function () { P.run('ask ' + b.getAttribute('data-ask')); });
  });
})();
