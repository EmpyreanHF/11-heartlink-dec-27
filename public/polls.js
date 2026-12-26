/* Heart Link: "Polls & research" sub-section in Spotlight (client). Uses window.HL.api and HL.toast. */
(function () {
  'use strict';
  var COL = ['#be185d', '#b7791f', '#0f766e', '#7c3aed', '#60a5fa', '#fb923c', '#a3e635', '#f87171', '#c084fc', '#94a3b8'];
  var ICON = { choice: '◔', multi: '☑', rating: '★', number: '#', rank: '↕', text: '✎' };
  var items = [], groups = [], draft = {}, view = 'posts', filter = 'All', sort = 'Trending', sheet = null;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function api(p, b) { return window.HL.api('/polls/' + p, b || {}); }
  function say(e) { if (window.HL.toast) window.HL.toast((e && e.message) || e); }
  function btn(c, x, fn) { var b = el('button', c, x); b.type = 'button'; b.onclick = fn; return b; }

  var css = el('style');
  css.textContent = '.pl-full{position:fixed;inset:0;z-index:100000;overflow:auto;background:var(--card,#fbf8f5);color:var(--ink,#3b0a24);padding:calc(12px + env(safe-area-inset-top,0px)) 14px calc(24px + env(safe-area-inset-bottom,0px))}.pl-head{display:flex;justify-content:space-between;align-items:center}.pl-head button{width:44px;height:44px;border-radius:50%;border:1px solid #fbcfe8;background:none;color:inherit;font-size:22px}.pl-box{border:1px solid #fbcfe8;border-radius:18px;padding:14px;margin:12px 0}.pl-box h3{margin:0 0 10px;font-size:15px}.pl-box svg{width:100%;height:auto}.pl-key{display:flex;gap:8px;align-items:center;font-size:13px}.pl-key i{width:12px;height:12px;border-radius:3px;flex:none}.pl-tabs{display:flex;border-bottom:1px solid #fbcfe8}.pl-tabs button{flex:1;min-height:44px;border:0;border-bottom:3px solid transparent;background:none;color:inherit;font:700 14px system-ui}.pl-tabs button.on{color:#be185d;border-color:#be185d}.pl-chips{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.pl-chips button{min-height:44px;border-radius:99px;border:1px solid #fbcfe8;background:none;color:inherit;padding:0 14px}.pl-chips button.on{background:#be185d;color:#fff}.pl-list{display:flex;flex-direction:column;gap:12px}.pl{margin:14px 0}' +
    '.pl-new{border:0;border-radius:99px;background:#be185d;color:#fff;padding:8px 16px;font-weight:700}' +
    '' +
    '.pl-c{background:#3b0a24;color:#fff;border-radius:22px;padding:16px;display:flex;flex-direction:column;gap:12px}' +
    '.pl-top{display:flex;justify-content:space-between;color:#f4c869;font-size:13px}.pl-q{font-weight:800;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pl-q.all{white-space:normal}' +
    '.pl-ring{width:132px;height:132px;border-radius:50%;margin:auto;display:grid;place-items:center;position:relative}.pl-ring:before{content:"";position:absolute;inset:18px;border-radius:50%;background:#3b0a24}.pl-ring b{position:relative;font-size:28px}' +
    '.pl-o{position:relative;display:flex;justify-content:space-between;gap:8px;width:100%;border:1px solid #ffffff2b;background:transparent;color:#fff;border-radius:12px;padding:10px 12px;overflow:hidden;text-align:left}' +
    '.pl-o i{position:absolute;left:0;top:0;bottom:0;opacity:.45}.pl-o span{position:relative;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pl-o b{position:relative}.pl-o.on{border-color:#f4c869;border-width:2px}' +
    '.pl-cols{display:flex;align-items:flex-end;gap:6px;height:110px}.pl-cols div{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;text-align:center;font-size:12px}.pl-cols i{display:block;border-radius:6px 6px 0 0;min-height:4px}' +
    '.pl-stars{display:flex;justify-content:center}.pl-stars button{border:0;background:none;font-size:32px;color:#ffffff40;padding:2px 6px}.pl-stars button.on{color:#f4c869}' +
    '.pl-in{width:100%;min-width:0;border-radius:12px;border:1px solid #fbcfe8;padding:10px;font:inherit;background:#fff;color:#3b0a24}' +
    '.pl-f{display:flex;gap:14px;margin-top:auto;font-size:13px;align-items:center}.pl-f button{border:0;background:none;color:#f9a8d4;font:inherit;padding:6px 0}' +
    '.pl-ms{position:fixed;inset:0;z-index:100001;background:#0009;display:flex;align-items:flex-end}.pl-sheet{width:100%;max-height:88vh;overflow:auto;background:#3b0a24;color:#fff;border-radius:22px 22px 0 0;padding:18px;display:flex;flex-direction:column;gap:10px}';
  css.textContent += '.pl-make{display:flex;flex-direction:column;gap:10px}.pl-make>*{flex:none}.pl-make h3{margin:6px 0 0;font-size:16px}.pl-make .pl-chips{margin:0;gap:8px}.pl-make .pl-chips button{font-weight:700;min-height:48px;padding:0 18px}.pl-make [hidden]{display:none!important}.pl-make .pl-chips button:disabled{opacity:.4}.pl-add{width:100%;min-height:48px;margin-top:8px;border-radius:99px;border:1px dashed #be185d;background:none;color:#be185d;font-weight:700}.pl-pub{min-height:50px;border:0;border-radius:99px;background:#be185d;color:#fff;font-weight:700}';
  css.textContent += '.pl-o .pl-thumb{position:relative;width:56px;height:56px;border-radius:10px;object-fit:cover;flex:none}.pl-o{align-items:center}.pl-o span{flex:1;min-width:0}.pl-row{display:flex;gap:8px;align-items:center}.pl-row .pl-in{flex:1}.pl-photo{flex:none;width:48px;height:48px;border-radius:12px;border:1px dashed #be185d;display:grid;place-items:center;background:center/cover;cursor:pointer}.pl-drop{flex:none;width:44px;height:44px;border:0;background:none;color:inherit;font-size:22px}.pl-drop[hidden]{display:none}.pl-zoom{position:fixed;inset:0;z-index:100004;background:#000e;color:#fff;display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center}.pl-names{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}.pl-add{display:flex;align-items:center;justify-content:center;gap:8px;padding:0 16px;text-align:center}.pl-cover{cursor:pointer;flex:none}.pl-cover[hidden],button.pl-add[hidden]{display:none}.pl-cv{width:100%;max-height:220px;object-fit:cover;border-radius:12px}.pl-o span{white-space:normal!important}.pl-zoom img{max-width:94%;max-height:80%;object-fit:contain}';
  // white pink cards: plum text, deep pink for the lead, gold for the chosen answer, teal for the open status
  css.textContent += '.pl-c,.pl-sheet{background:#fff0f6;color:#3b0a24}.pl-c{border:1px solid #f5c2da;box-shadow:0 6px 18px #be185d1a}.pl-top{color:#0f766e;font-weight:700}.pl-ring:before{background:#fff0f6}.pl-o{background:#fff;color:#3b0a24;border-color:#f5c2da}.pl-o i{opacity:.24}.pl-o.on{border-color:#b7791f}.pl-stars button{color:#3b0a2433}.pl-stars button.on{color:#b7791f}.pl-f button{color:#be185d}';
  // light pink everywhere, plus the animated 3D column / orbit ring chart
  css.textContent += '.pl-full,.pl-sheet{background:#ffe8f2;color:#3b0a24}.pl-c{background:#fff3f9}.pl-viz{display:flex;flex-direction:column;gap:6px}.pl-viz svg{display:block;width:100%;max-width:360px;height:auto;margin:auto}.pl-leg{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;font-size:13px}.pl-leg span{display:flex;align-items:center;gap:6px}.pl-leg i{width:10px;height:10px;border-radius:50%}.pl-grow{transform-box:fill-box;transform-origin:bottom;animation:plg .9s cubic-bezier(.2,.8,.2,1) both}.pl-arc{animation:plr 1.1s ease-out both}@keyframes plg{from{transform:scaleY(0)}}@keyframes plr{from{stroke-dasharray:0 2000}}@media(prefers-reduced-motion:reduce){.pl-grow,.pl-arc{animation:none}}';
  document.head.appendChild(css);

  var box = el('section', 'pl'), tabs = el('div', 'pl-tabs'), bar = el('div'), list = el('div', 'pl-list');
  [['posts', 'Posts'], ['polls', 'Polls'], ['board', 'Live board']].forEach(function (t) {
    var b = btn(t[0] === view ? 'on' : '', t[1], function () {
      view = t[0]; [].forEach.call(tabs.children, function (x) { x.classList.toggle('on', x === b); });
      if (view === 'posts') return shut(); popup(); draw(); load();
    });
    tabs.append(b);
  });
  box.append(tabs);
  var full = el('div', 'pl-full'), title = el('h2', '', '');
  function head(t, fn) { var h = el('div', 'pl-head'), x = btn('', '×', fn); x.setAttribute('aria-label', 'Close'); h.append(t, x); return h; }
  full.append(head(title, shut), bar, list);
  function popup() { title.textContent = view === 'board' ? 'Live board' : 'Polls'; full.setAttribute('role', 'dialog'); if (!full.isConnected) document.body.append(full); }
  function shut() { view = 'posts'; full.remove(); [].forEach.call(tabs.children, function (x, i) { x.classList.toggle('on', !i); }); }
  function chips(names, on, pick) { var w = el('div', 'pl-chips'); names.forEach(function (n) { w.append(btn(n === on ? 'on' : '', n, function () { pick(n); draw(); })); }); return w; }

  function left(p) { if (!p.ends) return 'Open'; if (p.closed) return 'Ended'; var h = Math.ceil((p.ends - Date.now()) / 36e5); return h > 48 ? Math.ceil(h / 24) + 'd left' : h + 'h left'; }
  function update(n) {
    items = items.map(function (x) { return x.id === n.id ? n : x; }); draw();
    if (sheet && sheet.id === n.id) sheet.body.replaceChildren(card(n));
    delete kept[n.id];   // polls shown inside chats redraw with the new result
    [].forEach.call(document.querySelectorAll('.pl-embed'), function (h) { if (h.dataset.poll === n.id) { kept[n.id] = { at: Date.now(), p: Promise.resolve(n) }; h.replaceChildren(card(n)); } });
  }
  var named = {}, seen = {}, kept = {};
  // the real poll card inside a chat or community post; kept for a minute so redraws do not re-read the database
  function embed(id, holder) {
    holder.className = 'pl-embed'; holder.dataset.poll = id;
    var k = kept[id];
    if (!k || Date.now() - k.at > 60000) k = kept[id] = { at: Date.now(), p: api('get', { id: id }) };
    k.p.then(function (p) { holder.replaceChildren(card(p)); }).catch(function (e) {
      delete kept[id]; holder.replaceChildren(btn('pl-new', (e && e.message) || 'Could not load this poll. Tap to retry', function () { embed(id, holder); }));
    });
    return holder;
  }
  function share(text) {
    var copy = function () { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { say('Copied. Paste it into a chat.'); }).catch(function () { say('Sharing is not available on this device.'); }); };
    if (navigator.share) navigator.share({ text: text }).catch(function (e) { if (e.name !== 'AbortError') copy(); }); else copy();
  }
  function leaders(p) {
    api('board', { id: p.id }).then(function (r) {
      var w = el('div', 'pl-full'); w.style.zIndex = 100002; w.setAttribute('role', 'dialog');
      w.append(head(el('h2', '', 'Quiz leaderboard'), function () { w.remove(); }), el('b', '', p.q),
        el('div', '', r.players + ' played · ' + (r.players ? Math.round(r.right / r.players * 100) : 0) + '% got it right' + (r.rank ? ' · your rank: ' + r.rank : '')));
      r.top.forEach(function (x) { w.append(el('div', 'pl-key', x.rank + '. ' + (x.you ? 'You' : x.name))); });
      w.append(el('small', '', 'Ranked by who answered correctly first. Only players who agreed are named.'));
      document.body.append(w);
    }).catch(say);
  }
  function send(p, v) { api('answer', { id: p.id, v: v, show: !!named[p.id], secs: seen[p.id] ? (Date.now() - seen[p.id]) / 1000 : 0 }).then(function (n) { delete draft[p.id]; update(n); }).catch(say); }

  function cols(vals, labels) {
    var w = el('div', 'pl-cols'), max = Math.max.apply(null, vals.concat(1));
    vals.forEach(function (n, i) { var d = el('div'), bar = el('i'); bar.style.height = (n / max * 70) + '%'; bar.style.background = COL[i % COL.length]; d.append(el('span', '', n), bar, el('span', '', labels[i])); w.append(d); });
    return w;
  }
  function numbers(c, p) {
    var v = p.vals.slice().sort(function (a, b) { return a - b; }); if (!v.length) return;
    var lo = v[0], hi = v[v.length - 1], k = lo === hi ? 1 : 6, bins = [], lab = [], i;
    var f = function (x) { return String(+x.toFixed(1)); };
    for (i = 0; i < k; i++) { bins.push(0); lab.push(f(lo + (hi - lo) * i / k)); }
    v.forEach(function (x) { bins[hi === lo ? 0 : Math.min(k - 1, Math.floor((x - lo) / (hi - lo) * k))]++; });
    var avg = v.reduce(function (a, b) { return a + b; }, 0) / v.length, med = (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2;
    c.append(cols(bins, lab), el('div', 'pl-top', 'Avg ' + f(avg) + ' · Median ' + f(med) + ' · Range ' + f(lo) + '–' + f(hi) + ' ' + p.unit));
  }

  /* ----- each poll wears one chart style. It comes from the poll's id, so it is the same for every viewer and never changes ----- */
  function style(id) { var h = 0; String(id).split('').forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) >>> 0; }); return (h >>> 4) % 2; }
  // darker or lighter shade of a #rrggbb colour, for the sides and tops of the 3D columns
  function shade(hex, f) { return '#' + [1, 3, 5].map(function (i) { var n = parseInt(hex.slice(i, i + 2), 16); n = Math.round(f < 0 ? n * (1 + f) : n + (255 - n) * f); return (n < 16 ? '0' : '') + n.toString(16); }).join(''); }
  function columns(p, pct, ids, texts) {
    var n = p.o.length, slot = 300 / n, w = Math.min(54, slot * 0.6), d = w * 0.3, base = 170, fs = n > 6 ? 10 : 14;
    var s = svg('svg', { viewBox: '0 0 320 200', class: 'pl-cs' });
    [50, 90, 130].forEach(function (y) { s.append(svg('path', { d: 'M8 ' + y + 'H312', stroke: '#be185d22', fill: 'none' })); });
    s.append(svg('path', { d: 'M8 ' + base + 'H312', stroke: '#be185d66', 'stroke-width': 2, fill: 'none' }));
    pct.forEach(function (v, i) {
      var h = Math.max(v * 1.3, 3), x = 10 + i * slot + (slot - w - d) / 2, y = base - h, col = COL[(ids ? ids[i] : i) % COL.length], g = svg('g', { class: 'pl-grow' });
      g.append(svg('path', { d: 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h' + -w + 'z', fill: col }),
        svg('path', { d: 'M' + (x + w) + ' ' + y + 'l' + d + ' ' + -d * 0.6 + 'v' + h + 'l' + -d + ' ' + d * 0.6 + 'z', fill: shade(col, -0.35) }),
        svg('path', { d: 'M' + x + ' ' + y + 'l' + d + ' ' + -d * 0.6 + 'h' + w + 'l' + -d + ' ' + d * 0.6 + 'z', fill: shade(col, 0.35) }));
      var mid = x + (w + d) / 2, max = Math.max(2, Math.floor(slot / (fs * 0.6))), name = p.o[i];
      s.append(g, svg('text', { x: mid, y: y - d * 0.6 - 6, 'text-anchor': 'middle', 'font-size': fs + 1, 'font-weight': 800, fill: '#3b0a24' }, texts ? texts[i] : v + '%'),
        svg('text', { x: mid, y: 190, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 700, fill: '#3b0a24' }, name.length > max ? name.slice(0, max - 1) + '…' : name));
    });
    return s;
  }
  function rings(p, pct) {
    var wrap = el('div'), s = svg('svg', { viewBox: '0 0 320 200' }), leg = el('div', 'pl-leg');
    // rings stay readable up to five, so longer polls show the top five (every option is still listed below)
    var order = pct.map(function (v, i) { return i; }).sort(function (a, b) { return pct[b] - pct[a]; }).slice(0, 5), step = Math.min(24, 70 / order.length);
    order.forEach(function (i, k) {
      var r = 90 - k * step, len = 2 * Math.PI * r, col = COL[i % COL.length], at = { cx: 160, cy: 100, r: r, fill: 'none', stroke: col, 'stroke-width': step * 0.72 };
      s.append(svg('circle', Object.assign({ 'stroke-opacity': 0.16 }, at)));
      if (pct[i]) s.append(svg('circle', Object.assign({ class: 'pl-arc', 'stroke-linecap': 'round', 'stroke-dasharray': len * pct[i] / 100 + ' ' + len, transform: 'rotate(-90 160 100)' }, at)));
      var item = el('span'), dot = el('i'); dot.style.background = col; item.append(dot, p.o[i] + ' ' + pct[i] + '%'); leg.append(item);
    });
    s.append(svg('text', { x: 160, y: 101, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 800, fill: '#3b0a24' }, p.n),
      svg('text', { x: 160, y: 115, 'text-anchor': 'middle', 'font-size': 10, fill: '#3b0a24' }, p.n === 1 ? 'vote' : 'votes'));
    wrap.append(s, leg); return wrap;
  }
  function viz(p, pct) {
    var v = el('div', 'pl-viz'); v.append(style(p.id) ? rings(p, pct) : columns(p, pct)); return v;
  }

  // small 3D chart for the Spotlight thumbnail: same style as the full card, only when this person may see results
  // one small picture and/or 3D column per option, side by side; it swipes when there are many options
  function strip(p, pct, shown) {
    var pics = p.pics || [], any = pics.some(Boolean), max = Math.max.apply(null, pct.concat(1)), row = el('div', 'pl-strip');
    p.o.forEach(function (t, i) {
      var item = el('div'), col = COL[i % COL.length];
      if (any) {
        var pic;
        if (pics[i]) { pic = el('img'); pic.src = pics[i]; pic.alt = 'Picture of ' + t; pic.loading = 'lazy'; pic.draggable = false; }
        else pic = el('em', '', String(t).charAt(0).toUpperCase());
        pic.className = shown ? 'pl-sm' : 'pl-big'; pic.style.borderColor = col; item.append(pic);
      }
      if (shown) {
        var H = any ? 20 : 62, h = Math.max(pct[i] / max * H, 3), y = H + 6 - h, s = svg('svg', { viewBox: '0 0 48 ' + (H + 6), width: 48, height: H + 6 }), g = svg('g', { class: 'pl-grow' });
        g.append(svg('path', { d: 'M6 ' + y + 'h28v' + h + 'h-28z', fill: col }), svg('path', { d: 'M34 ' + y + 'l8 -5v' + h + 'l-8 5z', fill: shade(col, -0.35) }), svg('path', { d: 'M6 ' + y + 'l8 -5h28l-8 5z', fill: shade(col, 0.35) }));
        s.append(g); item.append(s);
      }
      item.append(el('span', '', t)); if (shown) item.append(el('span', '', pct[i] + '%'));
      row.append(item);
    });
    return row;
  }
  function graph(p) {
    var choice = p.o && ['choice', 'multi', 'rank'].indexOf(p.type) > -1, pics = choice && (p.pics || []).some(Boolean);
    if (!pics && p.cover) {   // no option pictures: show the poll's own picture
      var cv = el('img', 'pl-cover'); cv.src = p.cover; cv.alt = 'Picture for this poll'; cv.loading = 'lazy'; return cv;
    }
    if (!choice) return null;
    var sum = p.c ? (p.type === 'multi' ? p.n : p.c.reduce(function (a, b) { return a + b; }, 0)) : 0;
    if (pics || p.o.length > 3) return strip(p, p.o.map(function (t, i) { return sum ? Math.round(p.c[i] / sum * 100) : 0; }), sum > 0);
    if (!p.c) return null;
    var total = p.type === 'multi' ? p.n : p.c.reduce(function (a, b) { return a + b; }, 0);
    var pct = p.o.map(function (t, i) { return total ? Math.round(p.c[i] / total * 100) : 0; }), v = el('div', 'pl-viz');
    if (style(p.id) && total) { v.append(rings(p, pct)); v.querySelector('svg').setAttribute('viewBox', '62 2 196 196'); }
    else {
      var ids = pct.map(function (x, i) { return i; });
      if (ids.length > 3) ids = ids.sort(function (a, b) { return pct[b] - pct[a]; }).slice(0, 3);
      v.append(columns({ o: ids.map(function (i) { var t = p.o[i]; return t.length > 7 ? t.slice(0, 6) + '…' : t; }) }, ids.map(function (i) { return pct[i]; }), ids));
    }
    return v;
  }

  // 3D columns for plain counts (likes and replies on a post card)
  function stats(names, vals) {
    var max = Math.max.apply(null, vals.concat(1)), v = el('div', 'pl-viz');
    v.append(columns({ o: names }, vals.map(function (n) { return n / max * 100; }), null, vals)); return v;
  }

  function card(p) {
    var done = p.closed || p.mine !== null, c = el('article', 'pl-c'), top = el('div', 'pl-top'), q = el('div', 'pl-q', p.q), shown = !!p.c;
    top.append(el('span', '', ICON[p.type] + ' ' + p.n + (p.purpose ? ' · ' + p.purpose : '')), el('span', '', '◷ ' + left(p)));
    q.onclick = function () { q.classList.toggle('all'); };
    c.append(top, q);
    if (p.cover) { var cv = el('img', 'pl-cv'); cv.src = p.cover; cv.alt = 'Picture for this poll'; cv.onclick = function () { zoom(p.cover, p.q); }; c.append(cv); }
    if (!shown && p.mine !== null) c.append(el('small', '', p.res === 'own' ? 'Answer saved. Only the creator sees results.' : 'Answer saved. Results show when the poll ends.'));
    var total = p.type === 'multi' ? p.n : (p.c || []).reduce(function (a, b) { return a + b; }, 0);
    var pc = function (n) { return total ? Math.round(n / total * 100) : 0; };
    if (p.type === 'choice' || p.type === 'multi' || p.type === 'rank') {
      if (shown && total) c.append(viz(p, p.c.map(pc)));
      var picked = draft[p.id] || (draft[p.id] = [].concat(p.mine === null ? [] : p.mine));
      p.o.forEach(function (t, i) {
        var b = btn('pl-o', '', function () {
          if (done) return;
          if (p.type === 'choice') return send(p, i);
          var at = picked.indexOf(i); if (at > -1) picked.splice(at, 1); else picked.push(i);
          draw(); if (sheet && sheet.id === p.id) sheet.body.replaceChildren(card(p));
        });
        var bar = el('i'); bar.style.background = COL[i]; bar.style.width = (shown ? pc(p.c[i]) : 0) + '%';
        if (picked.indexOf(i) > -1) b.classList.add('on');
        var src = p.pics && p.pics[i];
        b.disabled = done && !src;   // stays tappable so the picture can still be enlarged
        b.append(bar, el('span', '', (p.type === 'rank' && picked.indexOf(i) > -1 ? (picked.indexOf(i) + 1) + '. ' : '') + t + (p.tags && p.tags[i] ? ' (' + p.tags[i] + ')' : '')), el('b', '', shown ? pc(p.c[i]) + '%' : '')); c.append(b);
        if (src) {
          var img = el('img', 'pl-thumb'); img.src = src; img.alt = 'Picture of ' + t; b.insertBefore(img, b.children[1]);
          img.onclick = function (e) { e.stopPropagation(); zoom(src, t); };
        }
      });
      if (p.quiz && p.correct !== null) {
        if (p.mine !== null) c.append(el('b', 'pl-q', p.mine === p.correct ? '✓ Correct!' : '✗ Not correct'));
        c.append(el('div', '', 'Correct answer: ' + p.o[p.correct]), btn('pl-new', 'Leaderboard', function () { leaders(p); }));
      } else if (p.quiz && !done) {
        var box = el('input'), agree = el('label', '', ' Show my name on the leaderboard'); box.type = 'checkbox'; box.checked = !!named[p.id];
        seen[p.id] = seen[p.id] || Date.now(); box.onchange = function () { named[p.id] = box.checked; }; agree.prepend(box); c.append(agree);
      }
      if (p.mine !== null && !p.private) c.append(btn('pl-new', p.quiz ? 'Challenge a friend' : 'Share this poll', function () {
        share((p.quiz ? 'Can you get this quiz right? ' : 'What do you think? ') + '“' + p.q + '” Find it in Polls on Heart Link.');
      }));
      if (p.type === 'rank' && !done) c.append(el('small', '', 'Tap choices from first to last. Bars show share of points.'));
      if (p.type !== 'choice' && !done) c.append(btn('pl-new', 'Send', function () { if (picked.length) send(p, picked); }));
    } else if (p.type === 'rating') {
      if (shown && total) c.append(el('div', 'pl-q', '★ ' + (p.c.reduce(function (a, n, i) { return a + n * (i + 1); }, 0) / total).toFixed(1)), cols(p.c, ['1★', '2★', '3★', '4★', '5★']));
      if (!p.closed) { var s = el('div', 'pl-stars'); [0, 1, 2, 3, 4].forEach(function (i) { var b = btn(p.mine !== null && i <= p.mine ? 'on' : '', '★', function () { send(p, i); }); b.disabled = done; b.setAttribute('aria-label', (i + 1) + ' stars'); s.append(b); }); c.append(s); }
    } else if (p.type === 'text') {
      if (shown) (p.vals || []).slice(-5).forEach(function (t) { c.append(el('div', 'pl-o', t)); });
      if (!done) {
        var ta = el('textarea', 'pl-in'); ta.maxLength = 280; ta.placeholder = 'Your answer'; ta.value = draft[p.id] || p.mine || ''; ta.oninput = function () { draft[p.id] = ta.value; };
        c.append(ta, btn('pl-new', 'Send', function () { if (ta.value.trim()) send(p, ta.value); }));
      }
    } else {
      if (shown) numbers(c, p);
      if (!done) {
        var inp = el('input', 'pl-in'); inp.type = 'number'; inp.step = 'any'; inp.placeholder = p.unit || 'Number'; if (p.mine !== null) inp.value = p.mine;
        c.append(inp, btn('pl-new', 'Send', function () { if (inp.value !== '') send(p, Number(inp.value)); }));
      }
    }
    if (shown && p.type !== 'text' && p.n) c.append(btn('pl-new', 'See full analysis', function () { analyse(p); }));
    if (p.mine !== null) c.append(el('small', '', 'Your vote is final.'));
    var f = el('div', 'pl-f'); f.append(el('span', '', p.group ? '👥 ' + p.group : '🔒 Unnamed'));
    if (p.canShare) f.append(btn('', 'Show to everyone', function () { api('share', { id: p.id }).then(function () { say('Your poll is now public.'); load(); }).catch(say); }));
    if (p.own) f.append(btn('', 'CSV', function () { csv(p); }), btn('', 'Delete', function () { if (this.textContent === 'Delete') { this.textContent = 'Tap again'; return; } api('delete', { id: p.id }).then(load).catch(say); }));
    else f.append(btn('', 'Report', function () {
      var k = p.id.split('.');
      (p.group && p.member ? window.HL.api('/hub/group-report', { g: k[1], id: k[2] }) : api('report', { id: p.id })).then(load).catch(say);
    }));
    c.append(f); return c;
  }

  function csv(p) {
    api('export', { id: p.id }).then(function (r) {
      var safe = function (x) { x = String(x); if (/^[=+@]/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; };
      var text = [['time', r.q]].concat(r.rows.map(function (x) { return [new Date(x.at).toISOString(), x.a]; })).map(function (l) { return l.map(safe).join(','); }).join('\n');
      var a = el('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = 'poll-' + p.id + '.csv'; document.body.append(a); a.click(); a.remove();
    }).catch(say);
  }

  var NS = 'http://www.w3.org/2000/svg';
  function svg(tag, at, text) { var e = document.createElementNS(NS, tag); Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); }); if (text != null) e.textContent = text; return e; }
  function panel(name) { var d = el('section', 'pl-box'); d.append(el('h3', '', name)); return d; }
  function analyse(p) {
    var w = el('div', 'pl-full'); w.style.zIndex = 100002; w.setAttribute('role', 'dialog');
    w.append(head(el('h2', '', 'Poll analysis'), function () { w.remove(); }), el('b', '', p.q), el('div', '', p.n + (p.n === 1 ? ' response' : ' responses') + ' · ' + left(p)));
    var sum = p.c.reduce(function (a, b) { return a + b; }, 0), labels, data = p.c;
    if (p.type === 'number') {
      var v = p.vals.slice().sort(function (a, b) { return a - b; }), lo = v[0], hi = v[v.length - 1], k = lo === hi ? 1 : 6;
      data = []; labels = [];
      for (var i = 0; i < k; i++) { data.push(0); labels.push(String(+(lo + (hi - lo) * i / k).toFixed(1))); }
      v.forEach(function (x) { data[hi === lo ? 0 : Math.min(k - 1, Math.floor((x - lo) / (hi - lo) * k))]++; });
      var h = panel('Histogram'); h.append(cols(data, labels)); w.append(h); numberNote(w, v, p.unit);
    } else if (sum) {
      labels = p.type === 'rating' ? ['1★', '2★', '3★', '4★', '5★'] : p.o;
      var bars = panel(p.type === 'rating' ? 'Histogram' : p.type === 'rank' ? 'Bar graph (ranking points)' : 'Bar graph');
      if (p.type === 'rating') bars.append(cols(data, labels));
      else data.forEach(function (n, i) {
        var pc = Math.round(n / (p.type === 'multi' ? p.n : sum) * 100), row = el('div', 'pl-key'), b = el('i');
        row.append(el('span', '', labels[i] + ' · ' + n + ' (' + pc + '%)'));
        b.style.cssText = 'display:block;width:' + Math.max(pc, 1) + '%;background:' + COL[i] + ';margin:4px 0 10px;height:14px';
        bars.append(row, b);
      });
      var pie = panel(p.type === 'choice' || p.type === 'rating' ? 'Pie chart' : 'Pie chart (share of all ' + (p.type === 'rank' ? 'points' : 'picks') + ')'), disc = el('div', 'pl-ring'), at = 0;
      disc.style.background = 'conic-gradient(' + data.map(function (n, i) { var a = at; at += n / sum * 100; return COL[i] + ' ' + a + '% ' + at + '%'; }).join() + ')';
      disc.className = ''; disc.style.cssText += ';width:160px;height:160px;border-radius:50%;margin:0 auto 12px';
      pie.append(disc);
      data.forEach(function (n, i) { var row = el('div', 'pl-key'), dot = el('i'); dot.style.background = COL[i]; row.append(dot, el('span', '', labels[i] + ' ' + Math.round(n / sum * 100) + '%')); pie.append(row); });
      w.append(bars, pie);
      if (p.type === 'choice' && p.id.indexOf('g.') !== 0) trend(w, p);
    }
    if (p.type === 'choice' && sum > 1) {
      var order = p.c.map(function (n, i) { return [n, i]; }).sort(function (a, b) { return b[0] - a[0]; }), gap = Math.round((order[0][0] - order[1][0]) / sum * 100);
      w.append(el('p', '', gap ? p.o[order[0][1]] + ' leads ' + p.o[order[1][1]] + ' by ' + gap + ' points.' : 'The top choices are level.'));
    }
    w.append(el('p', '', 'Votes today: ' + (p.today || 0) + (p.quiz && p.avgSecs ? ' · average answer time: ' + p.avgSecs + 's' : '')));
    if (p.private) { var turnout = el('p'); w.append(turnout); (p.members ? Promise.resolve(p) : api('turnout', { id: p.id })).then(function (r) {
      if (r.members) turnout.textContent = 'Turnout: ' + p.n + ' of ' + r.members + ' group members (' + Math.min(100, Math.round(p.n / r.members * 100)) + '%)';
    }).catch(say); }
    else if (sum) w.append(btn('pl-new', 'Share results', function () {
      var top = p.c.indexOf(Math.max.apply(null, p.c));
      share('“' + p.q + '” — ' + p.n + ' responses so far' + (p.type === 'choice' ? '. Leading: ' + p.o[top] + ' (' + Math.round(p.c[top] / sum * 100) + '%)' : '') + '. From Heart Link polls.');
    }));
    w.append(el('small', '', 'Voter names are not shown here or in the export.'));
    w.append(el('small', '', 'Results reflect only the people who voted; not a scientific survey.'));
    document.body.append(w);
  }
  function numberNote(w, v, unit) {
    var avg = v.reduce(function (a, b) { return a + b; }, 0) / v.length, med = (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2;
    w.append(el('p', '', 'Average ' + +avg.toFixed(1) + ' · Median ' + med + ' · Range ' + v[0] + ' to ' + v[v.length - 1] + ' ' + (unit || '')));
  }
  // leading choice: daily running share, then a straight-line projection to the closing date
  function trend(w, p) {
    if (String(p.id).indexOf('g.') === 0) return;   // group chat polls have no daily history
    var box = panel('Trend and projection'); w.append(box);
    api('trend', { id: p.id }).then(function (r) {
      var days = r.days;
      if (days.length < 3) { box.append(el('p', '', 'Shows after 30 votes spread over at least 3 days.')); return; }
      var top = p.c.indexOf(Math.max.apply(null, p.c)), pts = days.map(function (d) { var t = d.c.reduce(function (a, b) { return a + b; }, 0); return { x: d.d, y: (d.c[top] || 0) / t * 100 }; });
      var n = pts.length, mx = 0, my = 0, num = 0, den = 0;
      pts.forEach(function (q) { mx += q.x / n; my += q.y / n; });
      pts.forEach(function (q) { num += (q.x - mx) * (q.y - my); den += (q.x - mx) * (q.x - mx); });
      var slope = den ? num / den : 0, last = pts[n - 1], x0 = pts[0].x, end = Math.max(Math.floor(p.ends / 864e5), last.x);
      var clamp = function (y) { return Math.min(100, Math.max(0, y)); }, est = clamp(last.y + slope * (end - last.x));
      var share = last.y / 100, err = end > last.x ? 196 * Math.sqrt(share * (1 - share) / p.n) : 0;
      var X = function (d) { return 34 + (d - x0) / Math.max(end - x0, 1) * 290; }, Y = function (y) { return 110 - y; };
      var s = svg('svg', { viewBox: '0 0 330 132', role: 'img', 'aria-label': 'Share over time for ' + p.o[top] });
      [0, 50, 100].forEach(function (y) { s.append(svg('path', { d: 'M34 ' + Y(y) + 'H324', stroke: '#8884', fill: 'none' }), svg('text', { x: 0, y: Y(y) + 4, 'font-size': 10, fill: 'currentColor' }, y + '%')); });
      if (end > last.x) s.append(svg('path', { d: 'M' + X(last.x) + ' ' + Y(last.y) + 'L' + X(end) + ' ' + Y(clamp(est + err)) + 'V' + Y(clamp(est - err)) + 'Z', fill: '#be185d', opacity: .18 }),
        svg('path', { d: 'M' + X(last.x) + ' ' + Y(last.y) + 'L' + X(end) + ' ' + Y(est), stroke: '#be185d', 'stroke-width': 3, 'stroke-dasharray': '6 5', fill: 'none' }));
      s.append(svg('polyline', { points: pts.map(function (q) { return X(q.x) + ',' + Y(q.y); }).join(' '), stroke: '#be185d', 'stroke-width': 3, fill: 'none' }));
      var day = function (d) { return new Date(d * 864e5).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); };
      s.append(svg('text', { x: 34, y: 128, 'font-size': 10, fill: 'currentColor' }, day(x0)), svg('text', { x: 324, y: 128, 'font-size': 10, fill: 'currentColor', 'text-anchor': 'end' }, day(end)));
      box.append(el('div', '', p.o[top] + ': ' + Math.round(last.y) + '% now' + (end > last.x ? ', about ' + Math.round(est) + '% at close (estimate)' : '')), s);
    }).catch(function (e) { box.append(el('p', '', (e && e.message) || 'Could not load the trend.')); });
  }

  function modal(kids) {
    var w = el('div', 'pl-ms'), b = el('div', 'pl-sheet'); b.append.apply(b, kids); w.append(b); document.body.append(w);
    w.onclick = function (e) { if (e.target === w) w.remove(); };
    return w;
  }

  function create(gid, done, first) {
    var w = el('div', 'pl-full pl-make'); w.style.zIndex = 100003; w.setAttribute('role', 'dialog');
    function field(tag, ph) { var e = el(tag, 'pl-in'); if (ph) { e.placeholder = ph; e.setAttribute('aria-label', ph); } return e; }
    function pills(list, on, multi, change) {
      var box = el('div', 'pl-chips');
      list.forEach(function (t) {
        var b = btn('', t[1], function () {
          if (multi) { var k = on.indexOf(t[0]); if (k > -1) on.splice(k, 1); else on.push(t[0]); } else on.splice(0, 1, t[0]);
          paint(); if (change) change();
        });
        b.dataset.v = t[0]; b.dataset.t = t[1]; box.append(b);
      });
      function paint() { [].forEach.call(box.children, function (b) { var is = on.indexOf(b.dataset.v) > -1; b.classList.toggle('on', is); b.setAttribute('aria-pressed', is); b.textContent = (multi && is ? '✓ ' : '') + b.dataset.t; }); }
      paint(); return box;
    }
    var q = field('input', 'Your question'); q.maxLength = 140;
    var why = ['Opinion'], to = first ? [first] : gid ? ['group'] : ['spotlight'], type = ['choice'];
    var group = field('select'), room = field('select'), unit = field('input', 'Unit (kg, cm, hours)'), date = field('input'), days = field('select'), res = field('select');
    date.type = 'date'; date.setAttribute('aria-label', 'Add a date');
    var cover = null, coverIn = el('input'), coverBtn = el('label', 'pl-add pl-cover'), coverText = el('span', '', 'Add a picture to the question');
    var coverDrop = btn('pl-add', 'Remove question picture', function () { setCover(null); });
    coverIn.type = 'file'; coverIn.accept = 'image/*'; coverIn.hidden = true; coverBtn.append(camera(), coverText, coverIn); coverDrop.hidden = true;
    function setCover(f) { cover = f; coverText.textContent = f ? '✓ ' + f.name + ' (tap to change)' : 'Add a picture to the question'; coverDrop.hidden = !f; coverIn.value = ''; }
    coverIn.onchange = function () { if (coverIn.files[0]) setCover(coverIn.files[0]); };
    var opts = el('div'), rows = el('div', 'pl-list'), add = btn('pl-add', '+ Add option', function () { addRow('').focus(); });
    function addRow(v) { var i = field('input', 'Option ' + (rows.children.length + 1)); i.classList.add('pl-name'); i.maxLength = 60; i.value = v;
      var tag = field('input', 'Party or detail (optional)'), names = el('div', 'pl-names'); tag.classList.add('pl-tag'); tag.maxLength = 40; names.append(i, tag); var line = el('div', 'pl-row'), pick = el('label', 'pl-photo'), icon = camera(), file = el('input'), drop = btn('pl-drop', '×', function () { show(null); });
      file.type = 'file'; file.accept = 'image/*'; file.hidden = true; pick.append(icon, file); pick.setAttribute('aria-label', 'Add a picture for this option'); drop.setAttribute('aria-label', 'Remove picture'); drop.hidden = true;
      function show(f) { if (i.src) URL.revokeObjectURL(i.src); i.file = f; i.src = f ? URL.createObjectURL(f) : ''; pick.style.backgroundImage = f ? 'url(' + i.src + ')' : ''; icon.style.display = f ? 'none' : ''; drop.hidden = !f; file.value = ''; }
      file.onchange = function () { if (file.files[0]) show(file.files[0]); };
      line.append(names, pick, drop); rows.append(line); add.hidden = rows.children.length >= 10; return i; }
    addRow(''); addRow(''); opts.append(el('h3', '', 'Options'), date, rows, add);
    date.onchange = function () { if (date.value) { var free = [].filter.call(rows.querySelectorAll('.pl-name'), function (i) { return !i.value; })[0]; if (free) free.value = date.value; else if (rows.children.length < 10) addRow(date.value); } date.value = ''; };
    function sync() {
      group.hidden = !!gid || to.indexOf('group') < 0; room.hidden = to.indexOf('community') < 0;
      var t = type[0]; if (typeof answerBox !== 'undefined' && answerBox) { answerBox.hidden = why[0] !== 'Quiz'; choices(); } opts.hidden = ['choice', 'multi', 'rank', 'date'].indexOf(t) < 0; date.hidden = t !== 'date'; unit.hidden = t !== 'number';
    }
    function fill(list) { groups = list; group.replaceChildren(new Option('Choose a group', '')); list.forEach(function (g) { group.add(new Option(g.name, g.id)); }); }
    fill(groups); if (!gid && !groups.length) api('list').then(function (r) { fill(r.groups); }).catch(say);
    window.HL.api('/hub/topics', {}).then(function (r) { r.groups.forEach(function (g) { room.add(new Option(g.name, g.id)); }); }).catch(say);
    [1, 3, 7, 30, 90].forEach(function (d) { days.add(new Option('Ends in ' + d + (d > 1 ? ' days' : ' day'), d)); }); days.value = 7;
    [['vote', 'Results after voting'], ['end', 'Results when it ends'], ['own', 'Results only for me']].forEach(function (t) { res.add(new Option(t[1], t[0])); });
    var share = pills([['spotlight', 'Spotlight'], ['group', 'Group chat'], ['community', 'Community'], ['live', 'Live room'], ['profile', 'Profile']], to, true, sync);
    var err = el('div'); err.style.color = '#e11d48'; err.setAttribute('role', 'alert');
    var pub = el('input'), lab = el('label', '', ' Show on the Live board'); pub.type = 'checkbox'; pub.checked = true; lab.prepend(pub);
    var answer = el('select'), answerBox = el('div'); answerBox.append(el('h3', '', 'Correct answer'), answer); answerBox.hidden = true;
    function choices() {
      var was = answer.value, names = type[0] === 'yesno' ? ['Yes', 'No'] : [].map.call(rows.querySelectorAll('.pl-name'), function (i) { return i.value.trim(); }).filter(Boolean);
      answer.replaceChildren(new Option('Choose the correct answer', '')); names.forEach(function (n) { answer.add(new Option(n, n)); }); answer.value = names.indexOf(was) > -1 ? was : '';
    }
    rows.addEventListener('input', choices);
    var go = btn('pl-pub', 'Publish poll', function () {
      var t = type[0]; go.disabled = true; err.textContent = '';
      var inputs = [].slice.call(rows.querySelectorAll('.pl-name')), withPics = ['choice', 'multi', 'rank', 'date'].indexOf(t) > -1;
      Promise.all([cover ? upload(cover) : ''].concat(inputs.map(function (i) { return withPics && i.file && i.value.trim() ? upload(i.file) : ''; }))).then(function (pics) { return api('create', { cover: pics.shift(), pics: pics, tags: inputs.map(function (i) { return i.parentNode.querySelector('.pl-tag').value; }), q: q.value, type: t === 'yesno' ? 'choice' : t === 'date' ? 'multi' : t, o: t === 'yesno' ? ['Yes', 'No'] : inputs.map(function (i) { return i.value; }),
        purpose: why[0], answer: answer.value, to: to, room: room.value, gid: gid || group.value, unit: unit.value, days: days.value, res: res.value, pub: pub.checked }); })
        .then(function () { w.remove(); say('Poll published.'); load(); if (done) done(); }).catch(function (e) { go.disabled = false; err.textContent = (e && e.message) || 'Could not publish. Try again.'; });
    });
    w.append(head(el('h2', '', 'Create a poll'), function () { w.remove(); }), q, coverBtn, coverDrop,
      el('h3', '', 'Purpose'), pills(['Opinion', 'Election', 'Research', 'Feedback', 'Quiz', 'Event'].map(function (x) { return [x, x]; }), why, false, sync), answerBox,
      el('h3', '', 'Share to (pick any)'), share, group, room,
      el('h3', '', 'Answer type'), pills([['choice', 'Pick one'], ['multi', 'Pick many'], ['rank', 'Rank'], ['rating', 'Rating'], ['number', 'Number'], ['text', 'Text'], ['yesno', 'Yes or no'], ['date', 'Dates']], type, false, sync),
      opts, unit, days, res, lab, err, go);
    sync(); document.body.append(w); q.focus();
  }

  // thin line camera drawn in the app's own colour, so it looks the same on every phone
  function camera() {
    var s = svg('svg', { viewBox: '0 0 24 24', width: 24, height: 24, fill: 'none', stroke: '#be185d', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
    s.append(svg('path', { d: 'M4 7.5h3L8.8 5h6.4L17 7.5h3a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.500 18V9A1.500 1.500 0 0 1 4 7.500Z' }), svg('circle', { cx: 12, cy: 13, r: 3.5 }));
    return s;
  }
  function zoom(src, label) { var big = el('div', 'pl-zoom'), pic = el('img'); pic.src = src; pic.alt = label; big.append(pic, el('b', '', label)); big.onclick = function () { big.remove(); }; document.body.append(big); }

  // shrink a phone photo, then send it straight to the file server
  function upload(file) {
    return createImageBitmap(file).then(function (img) {
      var k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = el('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', 0.85); });
    }).then(function (small) {
      return api('pic-upload').then(function (u) {
        var fd = new FormData(); Object.keys(u.params).forEach(function (k) { fd.append(k, u.params[k]); }); fd.append('file', small, 'option.jpg');
        return fetch(u.url, { method: 'POST', body: fd }).then(function (r) { return r.json(); });
      });
    }).then(function (r) { if (!r.secure_url) throw new Error('A picture did not upload. Try again.'); return r.secure_url; });
  }

  // polls shown on someone's profile
  function profile(uid, host) {
    api('by-user', { uid: uid }).then(function (r) {
      if (!r.items.length || !host.isConnected) return;
      var box = el('div', 'pl-list'); box.append(el('h3', '', 'Polls'));
      r.items.forEach(function (p) { box.append(btn('pl-add', '📊 ' + p.q, function () { openOne(p.id); })); });
      host.append(box);
    }).catch(function (e) { console.warn('profile polls', e); });
  }

  function openOne(id, again) {
    // group polls ('g.' ids) have no 'get' route on the server, so take them from the list this person is allowed to see
    var load = String(id).indexOf('g.') === 0 ? api('list', {}).then(function (r) {
      var found = r.items.filter(function (x) { return x.id === id; })[0];
      if (!found) throw new Error('This poll is not available');
      return found;
    }) : api('get', { id: id });
    load.then(function (p) {
      if (again) return sheet.body.replaceChildren(card(p));
      var body = el('div'), w = modal([body, btn('pl-o', 'Close', function () { w.remove(); })]);
      sheet = { id: id, body: body }; body.append(card(p));
    }).catch(say);
  }
  window.HLPolls = { create: create, open: openOne, profile: profile, graph: graph, stats: stats, embed: embed };

  function draw() {
    bar.textContent = ''; list.textContent = '';
    if (view === 'posts') return;
    var shown;
    if (view === 'polls') {
      bar.append(chips(['All', 'Mine', 'Groups', 'Ended'], filter, function (n) { filter = n; }), btn('pl-new', '+ Create a poll', function () { create('', null); }));
      shown = items.filter(function (p) { return filter === 'Mine' ? p.own : filter === 'Groups' ? !!p.group : filter === 'Ended' ? p.closed : !p.closed; });
    } else {
      bar.append(chips(['Trending', 'Newest', 'Ending soon', 'Ended'], sort, function (n) { sort = n; }));
      shown = items.filter(function (p) { return p.pub !== false && (sort === 'Ended' ? p.closed : !p.closed); })
        .sort(function (a, b) { return sort === 'Newest' ? b.at - a.at : sort === 'Ending soon' ? (a.ends || 9e15) - (b.ends || 9e15) : b.n - a.n; });
    }
    shown.forEach(function (p) { list.append(card(p)); });
    if (!shown.length) list.append(el('p', '', 'No polls here yet.'));
  }
  function load() { if (window.HL && window.HL.api) api('list').then(function (r) { items = r.items; groups = r.groups; draw(); }).catch(function (e) { console.warn('polls', e); if (view !== 'posts') list.replaceChildren(el('p', '', 'Could not load polls: ' + ((e && e.message) || e))); }); }
  // live board refreshes itself, but never while someone is typing
  setInterval(function () {
    if (view === 'board' && !document.hidden && full.isConnected && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) load();
  }, 20000);

  var tab = document.getElementById('tab-feed'), after = document.getElementById('rlStrip');
  if (!tab || !after) return;
  after.after(box);
  var open = false;
  function check() { var now = !tab.classList.contains('hidden'); if (now && !open && view !== 'posts') load(); open = now; }
  new MutationObserver(check).observe(tab, { attributes: true, attributeFilter: ['class'] });
  check();
})();