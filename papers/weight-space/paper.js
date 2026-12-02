/* Interactive views for the weight-space paper page. Every value shown is read from window.NUMS,
   which is the paper's numbers.tex as JSON. Nothing here computes or invents a result. */
(function () {
  'use strict';
  var N = window.NUMS || {}, W = window.WIDGETS || {};
  var SVGNS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function txt(k) { return k === '0' ? '0' : N[k]; }
  function num(k) {
    if (k === '0') return 0;
    var s = String(N[k]).replace('−', '-').replace(/,/g, '').replace('%', '');
    var v = parseFloat(s);
    if (isNaN(v)) throw new Error('not a number: ' + k);
    return v;
  }
  function fill(s) { return s.replace(/\{(\w+)\}/g, function (_, k) { return N[k]; }); }
  function el(tag, attrs, parent, text) {
    var e = document.createElement(tag);
    for (var a in attrs || {}) e.setAttribute(a, attrs[a]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function sv(tag, attrs, parent, text) {
    var e = document.createElementNS(SVGNS, tag);
    for (var a in attrs || {}) e.setAttribute(a, attrs[a]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function seg(parent, labels, onPick, start) {
    var box = el('div', { 'class': 'seg', role: 'group' }, parent), btns = [];
    labels.forEach(function (l, i) {
      var b = el('button', { type: 'button', 'aria-pressed': 'false' }, box, l);
      b.addEventListener('click', function () { pick(i); });
      btns.push(b);
    });
    function pick(i) {
      btns.forEach(function (b, j) { b.setAttribute('aria-pressed', String(i === j)); });
      onPick(i);
    }
    pick(start || 0);
    return pick;
  }
  function onVisible(node, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } });
    }, { threshold: 0.35 });
    io.observe(node);
  }

  /* ---------- tooltip for tables and dots ---------- */
  var tip = document.getElementById('tip');
  function showTip(target, html) {
    tip.innerHTML = html; tip.hidden = false;
    var r = target.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    var x = Math.min(Math.max(8, r.left + r.width / 2 - tw / 2), document.documentElement.clientWidth - tw - 8);
    var y = r.top - th - 8; if (y < 8) y = r.bottom + 8;
    tip.style.left = (x + window.scrollX) + 'px'; tip.style.top = (y + window.scrollY) + 'px';
  }
  function hideTip() { tip.hidden = true; }
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function bindTip(node, html) {
    node.addEventListener('mouseenter', function () { showTip(node, html()); });
    node.addEventListener('mouseleave', hideTip);
    node.addEventListener('focus', function () { showTip(node, html()); });
    node.addEventListener('blur', hideTip);
    node.addEventListener('click', function (e) { e.stopPropagation(); showTip(node, html()); });
  }
  document.addEventListener('click', hideTip);
  window.addEventListener('scroll', hideTip, { passive: true });

  document.querySelectorAll('.paper-table td[data-row]').forEach(function (td) {
    bindTip(td, function () {
      return '<span class="tip-k">' + esc(td.dataset.row) + '</span><span class="tip-c">' + esc(td.dataset.col) +
        '</span><span class="tip-v">' + esc(td.textContent) + '</span>';
    });
    td.addEventListener('mouseenter', function () { td.parentNode.classList.add('hl'); colHL(td, true); });
    td.addEventListener('mouseleave', function () { td.parentNode.classList.remove('hl'); colHL(td, false); });
  });
  function colHL(td, on) {
    var i = Array.prototype.indexOf.call(td.parentNode.children, td);
    td.closest('table').querySelectorAll('tr').forEach(function (tr) {
      var c = tr.children[i]; if (c && tr.children.length > 1) c.classList.toggle('hl-col', on);
    });
  }

  /* ---------- scroll reveal ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (r) { ro.observe(r); });
  } else reveals.forEach(function (r) { r.classList.add('in'); });

  /* ---------- horizontal bar list, shared by several widgets ---------- */
  function barList(parent, rows, opt) {
    opt = opt || {};
    var wrap = el('div', { 'class': 'bars' + (opt.delta ? ' delta' : '') }, parent), items = [];
    rows.forEach(function (r) {
      var row = el('div', { 'class': 'bar-row' + (r.cls ? ' ' + r.cls : '') }, wrap);
      el('span', { 'class': 'bar-label' }, row, r.label);
      var track = el('span', { 'class': 'bar-track' }, row);
      if (opt.delta) el('span', { 'class': 'bar-zero' }, track);
      var bar = el('span', { 'class': 'bar-fill' }, track);
      var val = el('span', { 'class': 'bar-val' }, row, '');
      items.push({ bar: bar, val: val, row: row });
    });
    function set(values) {
      values.forEach(function (v, i) {
        var it = items[i];
        if (opt.delta) {
          var span = opt.span || 0.05, w = Math.min(Math.abs(v.v) / span, 1) * 50;
          it.bar.style.left = (v.v < 0 ? 50 - w : 50) + '%'; it.bar.style.width = w + '%';
          it.bar.classList.toggle('neg', v.v < 0);
        } else {
          it.bar.style.width = (Math.max(0, Math.min(1, v.v / (opt.max || 1))) * 100) + '%';
        }
        it.val.textContent = v.t;
        if (v.lo != null) {
          var wh = it.row.querySelector('.bar-whisk') || el('span', { 'class': 'bar-whisk' }, it.row.querySelector('.bar-track'));
          wh.style.left = (v.lo * 100) + '%'; wh.style.width = ((v.hi - v.lo) * 100) + '%'; wh.style.opacity = v.showWhisk ? 1 : 0;
        }
      });
    }
    return { set: set, items: items };
  }

  var builders = {};

  /* ---------- 1. activations to weight edit (schematic) ---------- */
  builders['edit-anim'] = function (body) {
    var W0 = 640, H0 = 250;
    var svg = sv('svg', { viewBox: '0 0 ' + W0 + ' ' + H0, 'class': 'anim-svg', role: 'img',
      'aria-label': 'Schematic: NK and CD8 T hidden states, their difference d, the direction u, written as a rank-one edit into a weight matrix, after which NK recall falls from ' + N.BaseNK + ' to ' + N.DeepNK + '.' }, body);
    function stepHead(g, x, n, t) { var tx = sv('text', { x: x, y: 22, 'class': 'a-h' }, g); sv('tspan', { 'class': 'a-n' }, tx, n); sv('tspan', { dx: 8 }, tx, t); }
    var g1 = sv('g', { 'class': 'stage s1' }, svg), g2 = sv('g', { 'class': 'stage s2' }, svg), g3 = sv('g', { 'class': 'stage s3' }, svg);
    // stage 1: two clouds of hidden states (illustrative), seeded so the picture is stable
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function gauss() { return (rnd() + rnd() + rnd() - 1.5) / 1.5; }
    stepHead(g1, 20, '1', 'Read hidden states on practice cells');
    var nk = { x: 70, y: 150 }, cd = { x: 175, y: 105 };
    var pts = [];
    for (var i = 0; i < 26; i++) {
      pts.push(sv('circle', { cx: nk.x + gauss() * 34, cy: nk.y + gauss() * 30, r: 4, 'class': 'pt nk' }, g1));
      pts.push(sv('circle', { cx: cd.x + gauss() * 34, cy: cd.y + gauss() * 30, r: 4, 'class': 'pt cd8' }, g1));
    }
    sv('text', { x: nk.x - 14, y: 192, 'class': 'a-lab nk' }, g1, 'NK');
    sv('text', { x: cd.x - 18, y: 60, 'class': 'a-lab cd8' }, g1, 'CD8 T');
    var dline = sv('line', { x1: nk.x, y1: nk.y, x2: cd.x, y2: cd.y, 'class': 'vec d', 'marker-end': 'url(#arr)' }, g1);
    sv('text', { x: 128, y: 148, 'class': 'a-vec' }, g1, 'd');
    var defs = sv('defs', {}, svg), mk = sv('marker', { id: 'arr', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, defs);
    sv('path', { d: 'M0,0 L10,5 L0,10 z', 'class': 'arrhead' }, mk);
    var uline = sv('line', { x1: 40, y1: 230, x2: 200, y2: 230, 'class': 'vec u', 'marker-end': 'url(#arr)' }, g1);
    sv('text', { x: 206, y: 234, 'class': 'a-vec' }, g1, 'u');
    // stage 2: rank-one write into a matrix
    stepHead(g2, 250, '2', 'Write u × d into layer 16');
    var gx = 270, gy = 50, n = 10, c = 15, cells = [];
    for (var r = 0; r < n; r++) for (var q = 0; q < n; q++) {
      cells.push(sv('rect', { x: gx + q * c, y: gy + r * c, width: c - 2, height: c - 2, rx: 2, 'class': 'cell', 'data-r': r, 'data-q': q }, g2));
    }
    var uw = [0.9, 0.2, 0.6, 0.1, 0.8, 0.3, 0.7, 0.15, 0.5, 0.35], dw = [0.4, 0.9, 0.1, 0.7, 0.3, 0.85, 0.2, 0.6, 0.95, 0.25];
    sv('text', { x: gx, y: gy + n * c + 20, 'class': 'a-sm' }, g2, 'weights, rank one');
    // stage 3: what happens to NK recall
    stepHead(g3, 450, '3', 'Score the frozen edit');
    sv('text', { x: 450, y: 54, 'class': 'a-sm' }, g3, 'NK recall, 500 test NK cells');
    sv('rect', { x: 450, y: 64, width: 170, height: 18, rx: 3, 'class': 'trk' }, g3);
    var rb = sv('rect', { x: 450, y: 64, width: 170 * num('BaseNK'), height: 18, rx: 3, 'class': 'rb' }, g3);
    var rt = sv('text', { x: 450, y: 104, 'class': 'a-big' }, g3, N.BaseNK);
    var rs = sv('text', { x: 450, y: 127, 'class': 'a-sm' }, g3, 'unedited');
    sv('text', { x: 450, y: 162, 'class': 'a-sm' }, g3, 'parameters changed: ' + N.DeepShare);
    sv('text', { x: 450, y: 182, 'class': 'a-sm' }, g3, 'other-type F1 change: ' + N.DeepOth);

    // narrow screens: stack the three stages so the labels stay readable
    function layout() {
      var narrow = body.clientWidth < 520;
      svg.setAttribute('viewBox', narrow ? '10 0 260 690' : '20 0 620 ' + H0);
      g1.setAttribute('transform', narrow ? 'translate(-10,0)' : '');
      g2.setAttribute('transform', narrow ? 'translate(-240,250)' : '');
      g3.setAttribute('transform', narrow ? 'translate(-440,492)' : '');
    }
    layout(); window.addEventListener('resize', layout);
    var ctl = el('div', { 'class': 'anim-ctl' }, body);
    var btn = el('button', { type: 'button', 'class': 'play' }, ctl, 'Play');
    var T = 0, raf = null, DUR = 7000;
    function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }
    function frame(t) {
      var a = ease(t / 0.25), b = ease((t - 0.3) / 0.35), z = ease((t - 0.72) / 0.22);
      g1.style.opacity = 0.25 + 0.75 * a; g2.style.opacity = 0.25 + 0.75 * Math.max(b, 0); g3.style.opacity = 0.25 + 0.75 * z;
      var dl = 1 - a; dline.style.strokeDashoffset = String(140 * dl); uline.style.strokeDashoffset = String(170 * (1 - ease((t - 0.12) / 0.15)));
      cells.forEach(function (cl) {
        var rr = +cl.getAttribute('data-r'), qq = +cl.getAttribute('data-q');
        var lit = ease((t - 0.3 - (rr + qq) * 0.012) / 0.12);
        cl.style.fillOpacity = String(0.08 + 0.9 * lit * uw[rr] * dw[qq]);
      });
      var v = num('BaseNK') + (num('DeepNK') - num('BaseNK')) * z;
      rb.setAttribute('width', 170 * v);
      rt.textContent = z >= 1 ? N.DeepNK : (z <= 0 ? N.BaseNK : rt.textContent);
      rs.textContent = z >= 1 ? "Astra's layer-16 edit" : 'unedited';
      rb.classList.toggle('done', z >= 1);
    }
    function play() {
      if (raf) cancelAnimationFrame(raf);
      if (reduce) { frame(1); return; }
      var t0 = null;
      function step(ts) { if (t0 == null) t0 = ts; T = (ts - t0) / DUR; frame(T); if (T < 1) raf = requestAnimationFrame(step); else raf = null; }
      raf = requestAnimationFrame(step);
    }
    btn.addEventListener('click', function () { btn.textContent = 'Replay'; play(); });
    frame(0);
    onVisible(svg, function () { btn.textContent = 'Replay'; play(); });
  };

  /* ---------- 2. Table 1 as bars ---------- */
  builders.steer = function (body, w) {
    var arms = Object.keys(w.arms);
    var rows = w.cols.map(function (c, i) { return { label: c, cls: i === 1 ? 'astra' : (i === 0 ? 'base' : '') }; });
    var segHost = el('div', {}, body);
    var h1 = el('p', { 'class': 'w-sub' }, body); var b1 = barList(body, rows);
    var h2 = el('p', { 'class': 'w-sub' }, body);
    var b2s = barList(body, rows), b2d = barList(body, rows, { delta: true, span: 0.05 });
    seg(segHost, arms, function (i) {
      var a = w.arms[arms[i]];
      h1.textContent = a[0][0]; h2.textContent = a[1][0] + '';
      b1.set(a[0][1].map(function (k) { return { v: num(k), t: txt(k) }; }));
      var isDelta = a[1][2] === 'delta', tgt = isDelta ? b2d : b2s;
      b2d.items[0].row.parentNode.style.display = isDelta ? '' : 'none';
      b2s.items[0].row.parentNode.style.display = isDelta ? 'none' : '';
      tgt.set(a[1][1].map(function (k) { return { v: num(k), t: txt(k) }; }));
    });
  };

  /* ---------- 3. the script on eight types ---------- */
  builders.script = function (body, w) {
    var grid = el('div', { 'class': 'chips' }, body), info = el('p', { 'class': 'w-sub chip-info' }, body);
    var count = el('p', { 'class': 'w-count' }, body);
    var meets = w.types.filter(function (t) { return t[1]; }).length;
    if (String(meets) !== N.RxLesioned) throw new Error('script widget: meets count differs from RxLesioned');
    count.textContent = 'Meets the rule on ' + N.RxLesioned + ' of 8 types, and on ' + (meets - 1) + ' of the 7 types new to the edit\'s form.';
    var chips = w.types.map(function (t, i) {
      var c = el('button', { type: 'button', 'class': 'chip ' + (t[1] ? 'yes' : 'no') + (i === 0 ? ' origin' : '') }, grid);
      el('span', { 'class': 'chip-name' }, c, t[0]);
      el('span', { 'class': 'chip-tag' }, c, t[1] ? 'meets rule' : 'does not');
      c.addEventListener('click', function () {
        chips.forEach(function (o) { o.classList.remove('on'); }); c.classList.add('on');
        var d = t[2] ? fill(t[2]) : (t[1] ? 'meets the rule.' : 'does not meet the rule.'); info.textContent = t[0] + ': ' + d.charAt(0).toLowerCase() + d.slice(1);
      });
      return c;
    });
    if (!reduce) chips.forEach(function (c, i) { c.style.transitionDelay = (i * 70) + 'ms'; });
    onVisible(grid, function () { grid.classList.add('lit'); });
    chips[0].click();
  };

  /* ---------- 4. sizing the up edit ---------- */
  builders.shrink = function (body, w) {
    el('p', { 'class': 'w-sub' }, body, 'Share of NK calls on validation practice cells, by edit size');
    var bs = barList(body, w.sizes.map(function (s, i) { return { label: s[0], cls: i === w.sizes.length - 1 ? 'astra' : '' }; }));
    el('p', { 'class': 'w-sub' }, body, 'Share called NK, full direction, 192 practice cells');
    var bc = barList(body, w.checks.map(function (s) { return { label: s[0], cls: /^unedited/.test(s[0]) ? 'base' : (/^push/.test(s[0]) ? 'astra' : '') }; }));
    function go() {
      bs.set(w.sizes.map(function (s) { return { v: num(s[1]), t: N[s[1]] }; }));
      bc.set(w.checks.map(function (s) { return { v: num(s[1]), t: N[s[1]] }; }));
    }
    bs.set(w.sizes.map(function () { return { v: 0, t: '' }; })); bc.set(w.checks.map(function () { return { v: 0, t: '' }; }));
    onVisible(body, go);
  };

  /* ---------- 5. before and after, Experiment 2 ---------- */
  builders.newlabel = function (body, w) {
    var segHost = el('div', { 'class': 'seg-row' }, body);
    var which = el('div', { 'class': 'seg-group' }, segHost), when = el('div', { 'class': 'seg-group' }, segHost);
    el('span', { 'class': 'seg-lab' }, which, 'Held-out type'); el('span', { 'class': 'seg-lab' }, when, 'Show');
    var head = el('p', { 'class': 'w-sub' }, body);
    var rows = [{ label: 'recall on the unseen type' }, { label: 'accuracy on the seen types' }];
    var bl = barList(body, rows);
    var marks = el('div', { 'class': 'marks' }, bl.items[0].row.querySelector('.bar-track'));
    var mConst = el('span', { 'class': 'mark const' }, marks), mMark = el('span', { 'class': 'mark mk' }, marks);
    var legend = el('p', { 'class': 'w-legend' }, body);
    var ti = 0, after = 1;
    function draw() {
      var p = w.types[ti][1];
      head.textContent = w.types[ti][0] + ' cells: ' + N[p + 'N'] + ' test cells from 2 donors the model never saw.';
      if (!after) {
        bl.set([{ v: 0, t: '0', lo: 0, hi: 0, showWhisk: false }, { v: num('NlSeenBase'), t: N.NlSeenBase }]);
        legend.innerHTML = 'Before the edit the model never wrote the label.';
      } else {
        bl.set([{ v: num(p + 'Rec'), t: N[p + 'Rec'], lo: num(p + 'RecLo'), hi: num(p + 'RecHi'), showWhisk: true },
                { v: num(p + 'Seen'), t: N[p + 'Seen'] }]);
        legend.innerHTML = 'Median of 3 sessions, range ' + N[p + 'RecLo'] + ' to ' + N[p + 'RecHi'] +
          '. <span class="nw"><span class="lg const"></span> label offset ' + N[p + 'Const'] + '</span> <span class="nw"><span class="lg mk"></span> marker list ' + N[p + 'Mark'] + '.</span>';
      }
      mConst.style.left = (num(p + 'Const') * 100) + '%'; mMark.style.left = (num(p + 'Mark') * 100) + '%';
      marks.style.opacity = after ? 1 : 0;
      bl.items.forEach(function (it) { it.row.classList.toggle('astra', !!after); it.row.classList.toggle('base', !after); });
    }
    seg(which, w.types.map(function (t) { return t[0]; }), function (i) { ti = i; draw(); });
    var pickWhen = seg(when, ['before the edit', 'after the edit'], function (i) { after = i; draw(); }, 0);
    onVisible(body, function () { setTimeout(function () { pickWhen(1); }, reduce ? 0 : 400); });
  };

  /* ---------- 6. written networks ---------- */
  builders.written = function (body, w) {
    var wrap = el('div', { 'class': 'dotrows' }, body), pts = [];
    w.dots.forEach(function (d) {
      var row = el('div', { 'class': 'dotrow ' + d[2] + (d[1] === 'OffF' ? ' off' : d[1] === 'ScType' ? ' mk' : '') }, wrap);
      el('span', { 'class': 'bar-label' }, row, d[0]);
      var track = el('span', { 'class': 'dot-track' }, row);
      var pt = el('span', { 'class': 'dot-pt' }, track);
      el('span', { 'class': 'bar-val' }, row, N[d[1]]);
      pts.push([pt, num(d[1])]);
    });
    var axis = el('div', { 'class': 'dotrow dot-axis', 'aria-hidden': 'true' }, wrap);
    el('span', {}, axis); var at = el('span', { 'class': 'dot-track' }, axis); el('span', {}, axis);
    [0, 0.5, 1].forEach(function (t) { el('span', { 'class': 'dot-tick', style: 'left:' + (t * 100) + '%' }, at, String(t)); });
    pts.forEach(function (p) { p[0].style.left = '0%'; });
    onVisible(wrap, function () {
      pts.forEach(function (p, i) { setTimeout(function () { p[0].style.left = (p[1] * 100) + '%'; }, reduce ? 0 : i * 90); });
    });
  };

  /* ---------- 7. replication ---------- */
  builders.replication = function (body, w) {
    var segHost = el('div', {}, body);
    var bl = barList(body, w.rows.map(function (r, i) { return { label: r, cls: i === 1 ? 'astra' : (i === 0 ? 'base' : '') }; }));
    seg(segHost, w.metrics.map(function (m) { return m[0]; }), function (i) {
      bl.set(w.metrics[i][1].map(function (k) { return { v: num(k), t: N[k] }; }));
    });
  };

  /* ---------- 8. layer 23 steps ---------- */
  builders.layer23 = function (body, w) {
    var stage = el('div', { 'class': 'step-stage' }, body);
    var lab = el('p', { 'class': 'step-lab' }, stage), verdict = el('p', { 'class': 'step-verdict' }, stage);
    var bl = barList(stage, [{ label: 'NK recall, 25 practice NK cells', cls: 'astra' }]);
    var trail = el('ol', { 'class': 'step-trail' }, body), lis = [];
    w.steps.forEach(function (s, i) {
      var li = el('li', {}, trail); var b = el('button', { type: 'button' }, li);
      el('span', {}, b, s[0]); el('b', {}, b, N[s[1]]);
      b.addEventListener('click', function () { show(i); }); lis.push(li);
    });
    var cur = 0;
    function show(i) {
      cur = Math.max(0, Math.min(w.steps.length - 1, i));
      var s = w.steps[cur];
      lab.textContent = s[0]; verdict.textContent = s[2];
      bl.set([{ v: num(s[1]), t: N[s[1]] }]);
      lis.forEach(function (l, j) { l.classList.toggle('on', j === cur); l.classList.toggle('past', j < cur); });
    }
    show(0);
  };

  /* ---------- 9. depth ---------- */
  builders.depth = function (body, w) {
    var max = Math.max.apply(null, w.bars.map(function (b) { return num(b[1]); }));
    var bl = barList(body, w.bars.map(function (b) { return { label: b[0] }; }), { max: max * 1.08 });
    bl.set(w.bars.map(function () { return { v: 0, t: '' }; }));
    onVisible(body, function () { bl.set(w.bars.map(function (b) { return { v: num(b[1]), t: N[b[1]] }; })); });
  };

  document.querySelectorAll('.tbl-scroll').forEach(function (t) {
    function upd() { t.classList.toggle('scrolls', t.scrollWidth > t.clientWidth + 1); t.classList.toggle('at-end', t.scrollLeft + t.clientWidth >= t.scrollWidth - 2); }
    upd(); window.addEventListener('resize', upd); t.addEventListener('scroll', upd, { passive: true });
  });

  document.querySelectorAll('[data-widget]').forEach(function (node) {
    var id = node.dataset.widget, body = node.querySelector('.w-body');
    try { builders[id](body, W[id]); }
    catch (e) { node.classList.add('w-failed'); body.textContent = ''; if (window.console) console.error('widget ' + id + ': ' + e.message); }
  });
})();
