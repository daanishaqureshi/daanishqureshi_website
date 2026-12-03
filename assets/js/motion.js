/* Site motion, his 2026-12-02 rules: nothing repeats, nothing random, tasteful.

   Every piece is a still picture drawn as a pure function of one number, p, from 0 to 1.
   p only ever grows (it is latched), so each piece plays once and then rests as its
   finished picture. Scrolling back never replays it. The one exception is the Home
   genome piece, which loops after its first assembly on his word (1:56 PM 2026-12-02).

   How p moves:
   - the Home genome piece (timed: true) is on time only, never on scroll, on his word
     (1:05 AM 2026-12-03). Its first assembly runs over a fixed few seconds, starting the
     first time the band is on screen, wherever the page is scrolled, then it loops forever.
     It pauses while off screen. Scrolling never moves it.
   - every other piece is decided when the page loads. Below the fold: p follows the
     reader's scroll, from where the piece first sits on screen to when it reaches 30%
     from the top. No scroll, no motion. Already near the top of the screen at load:
     p runs once, over a few seconds, with slow easing.
   Once a piece reaches p = 1 its listeners are removed. At rest nothing runs.
   prefers-reduced-motion draws every piece at p = 1 and attaches nothing.

   Markup: <div class="motion" data-piece="genome" aria-hidden="true"><canvas></canvas></div>
   The band's height is reserved in academic.css, so nothing shifts. */
(function () {
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BLUE = '0,53,107', LIGHT = '40,109,192', GREY = '154,160,166', MUTED = '95,99,104';

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }
  function easeOut(v) { v = clamp(v); return 1 - Math.pow(1 - v, 3); }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function gauss(r) { return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r()); }
  function softEnds(g, W, H, e) {
    g.globalCompositeOperation = 'destination-in';
    var f = g.createLinearGradient(0, 0, W, 0);
    f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(e, 'rgba(0,0,0,1)');
    f.addColorStop(1 - e, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = f; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
  }

  var PIECES = {};

  /* Home, the signature piece. Scattered points (data) gather onto one strand
     (a sequence), the strand opens into two, base pairs zip in from left to right,
     and the whole thing turns a little as it settles into a double helix. */
  PIECES.genome = {
    duration: 3.2,
    timed: true,   /* on time, never on scroll (his word, 1:05 AM 2026-12-03) */
    /* The one exception to play-once, on his word (1:56 PM 2026-12-02): after the first
       assembly it loops forever. Each cycle, on his word (1:15 AM 2026-12-03, "only sit on
       the helix for like 4 seconds, then go back, and repeat for infinity"): hold the helix
       4 s, ease back to the point cloud, and reassemble at once, with no pause at the cloud.
       4 + 3.5 + 3.5 = 11 s. It pauses off screen and in a hidden tab. Reduced motion never
       starts it. */
    loop: { hold: 4, apart: 3.5, together: 3.5 },
    init: function (W, H) {
      var r = rng(29), lam = Math.max(110, Math.min(170, W / 4.6)), pts = [[], []], step = W < 480 ? 6 : 5;
      for (var s = 0; s < 2; s++) {
        for (var x = 0; x <= W + step; x += step) {
          var u = r();
          pts[s].push({
            x: x,
            sx: Math.max(4, Math.min(W - 4, x + (r() - 0.5) * W * 0.3)),
            sy: 6 + r() * (H - 12),
            d: 0.03 + 0.4 * (x / W) + 0.06 * u
          });
        }
      }
      return { lam: lam, k: 2 * Math.PI / lam, A: H * 0.3, pts: pts };
    },
    draw: function (g, W, H, p, S) {
      var mid = H / 2, k = S.k, A = S.A;
      var open = smooth(0.42, 0.86, p), ph = 1.3 + 1.15 * Math.PI * smooth(0.1, 1, p), gap = 0.78 * Math.PI;
      function env(x) { var v = x / W; return smooth(0.12, 0.36, v) * (1 - smooth(0.64, 0.88, v)); }
      function phase(s, x) { var p1 = k * x - ph; return s ? p1 + gap * env(x) * open : p1; }
      g.lineCap = 'round';
      for (var s = 0; s < 2; s++) {
        var P = S.pts[s], front = new Path2D(), back = new Path2D(), dots = new Path2D(), prev = null;
        for (var i = 0; i < P.length; i++) {
          var q = P[i], t = smooth(q.d, q.d + 0.36, p), ang = phase(s, q.x);
          var x = q.sx + (q.x - q.sx) * t, y = q.sy + (mid + A * Math.sin(ang) - q.sy) * t;
          if (t > 0.995 && prev && prev.t > 0.995) {
            var path = Math.cos(ang) > 0 ? front : back;
            path.moveTo(prev.x, prev.y); path.lineTo(x, y);
          } else if (t < 0.995) {
            dots.moveTo(x + 1.5, y); dots.arc(x, y, 1.5, 0, 6.2832);
          }
          prev = { x: x, y: y, t: t };
        }
        var col = s ? LIGHT : BLUE;
        g.fillStyle = 'rgba(' + col + ',0.55)'; g.fill(dots);
        g.lineWidth = 1.2; g.strokeStyle = 'rgba(' + col + ',0.28)'; g.stroke(back);
        g.lineWidth = 1.6; g.strokeStyle = 'rgba(' + col + ',' + (s ? 0.75 : 0.9) + ')'; g.stroke(front);
      }
      /* base pairs: they appear only where the strands have opened, left to right */
      if (p > 0.55) {
        var front2 = new Path2D(), back2 = new Path2D(), sp = S.lam / 10, off = ((ph / k) % sp + sp) % sp;
        for (var xr = off; xr <= W; xr += sp) {
          var h = env(xr) * open; if (h < 0.35) continue;
          var a1 = phase(0, xr), a2 = phase(1, xr), y1 = mid + A * Math.sin(a1), y2 = mid + A * Math.sin(a2);
          if (Math.abs(y1 - y2) < 3) continue;
          var v = smooth(0.58 + 0.3 * (xr / W), 0.68 + 0.3 * (xr / W), p); if (v <= 0) continue;
          var c = (y1 + y2) / 2, half = (y2 - y1) / 2 * v, r2 = (Math.cos(a1) + Math.cos(a2)) > 0 ? front2 : back2;
          r2.moveTo(xr, c - half); r2.lineTo(xr, c + half);
        }
        g.lineWidth = 1;
        g.strokeStyle = 'rgba(' + GREY + ',0.35)'; g.stroke(back2);
        g.strokeStyle = 'rgba(' + GREY + ',0.75)'; g.stroke(front2);
      }
      softEnds(g, W, H, 0.07);
    }
  };

  /* Research, Yale section: scattered cells resolve into cell-type clusters,
     like a UMAP of single-cell data. */
  PIECES.cells = {
    duration: 2.8,
    init: function (W, H) {
      var r = rng(7), K = 6, cs = [], pad = 40, span = (W - 2 * pad) / K, P = [], i;
      for (i = 0; i < K; i++) cs.push({
        x: pad + span * (i + 0.5) + (r() - 0.5) * span * 0.5, y: H * (0.25 + 0.5 * r()),
        sx: 8 + r() * Math.min(20, span * 0.24), sy: 5 + r() * H * 0.1, a: (r() - 0.5) * 1.2
      });
      var n = Math.round(Math.max(110, Math.min(260, W * 0.38)));
      for (i = 0; i < n; i++) {
        var kk = Math.floor(Math.pow(r(), 1.4) * K), q = cs[kk], u = gauss(r) * q.sx, v = gauss(r) * q.sy;
        P.push({
          k: kk, x0: r() * W, y0: 4 + r() * (H - 8),
          x1: q.x + u * Math.cos(q.a) - v * Math.sin(q.a),
          y1: Math.max(4, Math.min(H - 4, q.y + u * Math.sin(q.a) + v * Math.cos(q.a))),
          d: r() * 0.4
        });
      }
      return { P: P, K: K };
    },
    draw: function (g, W, H, p, S) {
      var COLORS = ['#00356b', '#286dc0', '#7d9cc4', '#5f6368', '#9aa0a6', '#b4bec9'];
      for (var k = 0; k < S.K; k++) {
        g.beginPath();
        for (var i = 0; i < S.P.length; i++) {
          var q = S.P[i]; if (q.k !== k) continue;
          var t = smooth(q.d, q.d + 0.6, p), x = q.x0 + (q.x1 - q.x0) * t, y = q.y0 + (q.y1 - q.y0) * t;
          g.moveTo(x + 1.7, y); g.arc(x, y, 1.7, 0, 6.2832);
        }
        g.fillStyle = COLORS[k]; g.globalAlpha = 0.55 + 0.25 * p; g.fill(); g.globalAlpha = 1;
      }
      softEnds(g, W, H, 0.05);
    }
  };

  /* Research, Brown section: the heat (diffusion) equation u_t = D u_xx, the Fick's law
     the drug release PINN builds in. Sharp blocks of drug relax into one smooth hump,
     leaving faint copies of earlier moments behind. */
  PIECES.heat = {
    duration: 3,
    init: function () {
      var N = 48, b = [], blocks = [[0.14, 0.1, 0.8], [0.43, 0.07, 1], [0.66, 0.15, 0.6]];
      for (var n = 1; n <= N; n++) b[n] = 0;
      blocks.forEach(function (q) {
        for (var n = 1; n <= N; n++) b[n] += 2 * q[2] / (n * Math.PI) * (Math.cos(n * Math.PI * q[0]) - Math.cos(n * Math.PI * (q[0] + q[1])));
      });
      var S = { N: N, b: b, e: [], scale: 1 };
      var m = 0; this.decay(S, this.tau(0));
      for (var i = 0; i <= 200; i++) m = Math.max(m, Math.abs(this.sum(S, i / 200)));
      S.scale = m > 0 ? 1 / m : 1;
      return S;
    },
    tau: function (p) { var s = 0.08 + 0.92 * p; return 0.005 * s * s; },   /* a time-lapse that starts slow */
    decay: function (S, tau) { for (var n = 1; n <= S.N; n++) S.e[n] = S.b[n] * Math.exp(-n * n * Math.PI * Math.PI * tau); },
    sum: function (S, x) {
      var c2 = 2 * Math.cos(Math.PI * x), s0 = 0, s1 = Math.sin(Math.PI * x), v = 0, s2;
      for (var n = 1; n <= S.N; n++) { v += S.e[n] * s1; s2 = c2 * s1 - s0; s0 = s1; s1 = s2; }
      return v;
    },
    draw: function (g, W, H, p, S) {
      var self = this, base = H - 8, amp = H - 16, step = Math.max(2, W / 240);
      function curve(q, alpha, width) {
        self.decay(S, self.tau(q));
        g.beginPath();
        for (var x = 0; x <= W + 0.5; x += step) {
          var y = base - amp * S.scale * self.sum(S, Math.min(1, x / W));
          if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.lineWidth = width; g.strokeStyle = 'rgba(' + BLUE + ',' + alpha + ')'; g.stroke();
      }
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.fillStyle = 'rgba(' + GREY + ',0.45)'; g.fillRect(0, H - 8, W, 1);
      /* earlier moments, on a fixed grid so they never slide */
      var GAP = 0.13, j = Math.floor(p / GAP);
      for (var i = Math.max(1, j - 6); i <= j; i++) {
        var q = i * GAP; if (q >= p - 0.02) continue;
        curve(q, 0.07 + 0.2 * (1 - (j - i) / 7), 1);
      }
      curve(p, 0.9, 1.5);
      softEnds(g, W, H, 0.06);
    }
  };

  /* Research, earlier work (mechanics): the phase portrait of a pendulum,
     theta'' = -sin(theta). Trajectories are traced out along the flow: closed orbits
     (swinging) between the dashed separatrices, open ones (spinning over the top) outside. */
  PIECES.flow = {
    duration: 3,
    init: function (W, H) {
      var OM = 2.6, sx = Math.max(96, Math.min(150, W / 5)) / (2 * Math.PI), sy = (H / 2 - 4) / OM;
      var r = rng(11), T = [], STEPS = 140, dt = 0.045, i, j;
      function f(a) { return [a[1], -Math.sin(a[0])]; }
      var n = Math.round(Math.max(36, Math.min(70, W * 0.08))), half = W / 2 / sx;
      for (i = 0; i < n; i++) {
        var th = (i + 0.5) / n * 2 * half - half + (r() - 0.5) * 0.3, om = (r() * 2 - 1) * OM * 0.95, s = [th, om], pts = [];
        for (j = 0; j <= STEPS; j++) {
          pts.push([W / 2 + s[0] * sx, H / 2 - s[1] * sy]);
          var k1 = f(s), k2 = f([s[0] + k1[0] * dt / 2, s[1] + k1[1] * dt / 2]),
            k3 = f([s[0] + k2[0] * dt / 2, s[1] + k2[1] * dt / 2]), k4 = f([s[0] + k3[0] * dt, s[1] + k3[1] * dt]);
          s = [s[0] + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), s[1] + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
        }
        T.push({ pts: pts, d: r() * 0.35 });
      }
      var sep = new Path2D();
      for (var sg = -1; sg <= 1; sg += 2) for (var x = 0; x <= W; x += 3) {
        var y = H / 2 - sg * 2 * Math.abs(Math.cos((x - W / 2) / sx / 2)) * sy;
        if (x === 0) sep.moveTo(x, y); else sep.lineTo(x, y);
      }
      return { T: T, sep: sep };
    },
    draw: function (g, W, H, p, S) {
      g.lineWidth = 1; g.strokeStyle = 'rgba(' + GREY + ',' + (0.35 * smooth(0, 0.25, p)).toFixed(3) + ')';
      g.setLineDash([2, 4]); g.stroke(S.sep); g.setLineDash([]);
      g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 1.1;
      g.strokeStyle = 'rgba(' + BLUE + ',0.5)';
      var path = new Path2D();
      for (var i = 0; i < S.T.length; i++) {
        var tr = S.T[i], m = Math.floor(smooth(tr.d, tr.d + 0.65, p) * (tr.pts.length - 1));
        for (var j = 1; j <= m; j++) {
          var a = tr.pts[j - 1], b = tr.pts[j];
          if (j === 1 || Math.abs(a[0] - b[0]) > 30) path.moveTo(b[0], b[1]); else { path.moveTo(a[0], a[1]); path.lineTo(b[0], b[1]); }
        }
      }
      g.stroke(path);
      softEnds(g, W, H, 0.07);
    }
  };

  /* CV: a dotted timeline from 2018 to 2026 that draws itself in, one stop per year,
     with the years that hold an entry marked. */
  PIECES.timeline = {
    duration: 2.6,
    init: function () { return {}; },
    draw: function (g, W, H, p) {
      var Y0 = 2018, Y1 = 2026, KEY = { 2018: 1, 2021: 1, 2022: 1, 2024: 1, 2025: 1, 2026: 1 };
      var pad = Math.min(28, W * 0.05), x0 = pad, x1 = W - pad, y = Math.round(H * 0.62) + 0.5, span = x1 - x0;
      var head = x0 + span * easeOut(p / 0.8), small = W < 480;
      g.strokeStyle = 'rgba(' + GREY + ',0.8)'; g.lineWidth = 1; g.lineCap = 'round';
      g.setLineDash([1, 5]); g.beginPath(); g.moveTo(x0, y); g.lineTo(head, y); g.stroke(); g.setLineDash([]);
      g.font = (small ? 11 : 12) + 'px "Source Sans 3", -apple-system, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      for (var yr = Y0; yr <= Y1; yr++) {
        var f = (yr - Y0) / (Y1 - Y0), x = x0 + span * f;
        var pop = easeOut((p - 0.8 * f * 0.9) / 0.2); if (pop <= 0) continue;
        var key = KEY[yr], r = (key ? 3.2 : 1.6) * pop;
        if (yr === Y1) { g.strokeStyle = 'rgba(' + BLUE + ',' + (0.25 * pop) + ')'; g.beginPath(); g.arc(x, y, r + 4, 0, 6.2832); g.stroke(); }
        g.fillStyle = key ? 'rgba(' + BLUE + ',' + (0.9 * pop) + ')' : 'rgba(' + GREY + ',' + pop + ')';
        g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
        if (key) { g.fillStyle = 'rgba(' + MUTED + ',' + (0.9 * pop) + ')'; g.fillText(small ? "'" + String(yr).slice(2) : String(yr), x, y - 13); }
      }
    }
  };

  /* Industry: a network grows one node at a time by preferential attachment, so a few
     hubs emerge. Each node appears at its final place, so nothing jitters or drifts. */
  PIECES.network = {
    duration: 3.4,
    init: function (W, H) {
      var r = rng(11), max = Math.max(14, Math.min(24, Math.round(W / 28))), nodes = [], edges = [];
      function add(x, y) { nodes.push({ x: x, y: y, vx: 0, vy: 0, d: 0, hy: 12 + r() * (H - 24) }); return nodes.length - 1; }
      function link(a, b) { edges.push([a, b]); nodes[a].d++; nodes[b].d++; }
      function pick(skip) {
        var tot = 0, i, q; for (i = 0; i < nodes.length; i++) if (i !== skip) tot += nodes[i].d;
        q = r() * tot; for (i = 0; i < nodes.length; i++) { if (i === skip) continue; q -= nodes[i].d; if (q <= 0) return i; }
        return 0;
      }
      add(W * 0.5, H * 0.5); add(W * 0.5 + 24, H * 0.4); link(0, 1);
      while (nodes.length < max) {
        var a = pick(-1), ang = r() * 6.2832, n = add(nodes[a].x + 18 * Math.cos(ang), nodes[a].y + 12 * Math.sin(ang));
        link(n, a);
        if (nodes.length > 4 && r() < 0.45) { var b = pick(a); if (b !== n) link(n, b); }
      }
      /* one force layout of the finished graph */
      var L = Math.max(22, Math.min(40, W / 22)), kk = Math.min(1, W / 640), rep = 240 * kk * kk, IT = 500;
      for (var it = 0; it < IT; it++) {
        var cool = 1 - it / IT, i, j, A, B, dx, dy, d2, f;
        for (i = 0; i < nodes.length; i++) for (j = i + 1; j < nodes.length; j++) {
          A = nodes[i]; B = nodes[j]; dx = A.x - B.x; dy = A.y - B.y; d2 = dx * dx + dy * dy + 1;
          if (d2 > 25600) continue;
          f = rep / d2; A.vx += dx * f; A.vy += dy * f * 0.12; B.vx -= dx * f; B.vy -= dy * f * 0.12;
        }
        for (i = 0; i < edges.length; i++) {
          A = nodes[edges[i][0]]; B = nodes[edges[i][1]]; dx = B.x - A.x; dy = B.y - A.y;
          var d = Math.sqrt(dx * dx + dy * dy) + 0.01; f = (d - L) * 0.09 / d;
          A.vx += dx * f; A.vy += dy * f; B.vx -= dx * f; B.vy -= dy * f;
        }
        for (i = 0; i < nodes.length; i++) {
          A = nodes[i]; A.vx += (W / 2 - A.x) * 0.0015; A.vy += (A.hy - A.y) * 0.05;
          A.vx *= 0.6; A.vy *= 0.6; A.x += A.vx * cool; A.y += A.vy * cool;
          A.x = Math.max(14, Math.min(W - 14, A.x)); A.y = Math.max(7, Math.min(H - 7, A.y));
        }
      }
      return { nodes: nodes, edges: edges };
    },
    draw: function (g, W, H, p, S) {
      var N = S.nodes.length, shown = 2 + (N - 2) * smooth(0, 0.92, p), vis = [], deg = [], i;
      for (i = 0; i < N; i++) { vis.push(easeOut(shown - i)); deg.push(0); }
      g.lineCap = 'round'; g.lineWidth = 1;
      for (i = 0; i < S.edges.length; i++) {
        var e = S.edges[i], a = S.nodes[e[0]], b = S.nodes[e[1]], v = Math.min(vis[e[0]], vis[e[1]]);
        if (v <= 0) continue;
        deg[e[0]] += v; deg[e[1]] += v;
        var from = e[0] > e[1] ? a : b, to = from === a ? b : a;   /* draw out from the newcomer */
        g.strokeStyle = 'rgba(' + BLUE + ',0.35)';
        g.beginPath(); g.moveTo(from.x, from.y); g.lineTo(from.x + (to.x - from.x) * v, from.y + (to.y - from.y) * v); g.stroke();
      }
      for (i = 0; i < N; i++) {
        if (vis[i] <= 0) continue;
        var n = S.nodes[i], rr = (1.6 + 1.1 * Math.sqrt(Math.max(1, deg[i]))) * vis[i], hub = clamp(deg[i] - 3);
        g.fillStyle = '#fff'; g.beginPath(); g.arc(n.x, n.y, rr + 1, 0, 6.2832); g.fill();
        if (hub > 0) { g.fillStyle = 'rgba(' + BLUE + ',' + (0.9 * hub) + ')'; g.fill(); }
        g.strokeStyle = 'rgba(' + (deg[i] > 1.5 ? BLUE : GREY) + ',0.85)'; g.lineWidth = 1.2; g.stroke();
      }
    }
  };

  /* ---------------- the driver ---------------- */

  var items = [], active = [], raf = 0, last = 0, listening = false;

  function paint(it) {
    if (!it.W) return;
    var g = it.g;
    g.setTransform(it.d, 0, 0, it.d, 0, 0);
    g.clearRect(0, 0, it.W, it.H);
    it.piece.draw(g, it.W, it.H, it.p, it.S);
  }

  function size(it) {
    var d = Math.min(2, window.devicePixelRatio || 1), w = it.host.clientWidth, h = it.host.clientHeight;
    if (!w || !h) return;
    it.d = d; it.c.width = Math.round(w * d); it.c.height = Math.round(h * d);
    if (Math.abs(w - it.W) > 1 || h !== it.H) { it.W = w; it.H = h; it.S = it.piece.init(w, h); }
    paint(it);
  }

  /* where the reader's scroll puts this piece, 0 to 1 */
  function scrollTarget(it) {
    var top = it.host.getBoundingClientRect().top;
    return clamp((it.from - top) / (it.from - it.to));
  }

  function finish(it) {
    it.p = 1; it.target = 1; paint(it); it.done = true;
    active = active.filter(function (x) { return x !== it; });
    if (!active.some(function (x) { return x.mode === 'scroll'; }) && listening) {
      window.removeEventListener('scroll', onScroll); listening = false;
    }
    if (it.piece.loop && !reduce) startLoop(it);
  }

  /* the genome loop: one rAF loop on one canvas, running only while the band is on screen
     and the tab is visible. The clock stops while it is paused, so it resumes mid-cycle. */
  function startLoop(it) {
    var L = it.piece.loop, T = L.hold + L.apart + L.together, t = 0, seen = true, lr = 0, lt = 0;
    function at(t) {
      if (t < L.hold) return 1;
      t -= L.hold; if (t < L.apart) return 1 - smooth(0, 1, t / L.apart);
      t -= L.apart; return smooth(0, 1, t / L.together);
    }
    function tick(now) {
      t = (t + Math.min(0.05, (now - lt) / 1000)) % T; lt = now;
      var q = at(t); if (q !== it.p) { it.p = q; paint(it); }   /* no redraw during the holds */
      lr = requestAnimationFrame(tick);
    }
    function update() {
      var go = seen && !document.hidden;
      if (go && !lr) { lt = performance.now(); lr = requestAnimationFrame(tick); }
      if (!go && lr) { cancelAnimationFrame(lr); lr = 0; }
    }
    new IntersectionObserver(function (es) { seen = es[0].isIntersecting; update(); }).observe(it.host);
    document.addEventListener('visibilitychange', update);
    update();
  }

  function frame(now) {
    raf = 0;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var more = false;
    active.slice().forEach(function (it) {
      if (it.mode === 'once') {
        if (!it.started) return;
        it.p = Math.min(1, it.p + dt / it.piece.duration);
      } else {
        it.target = Math.max(it.target, scrollTarget(it));
        /* follow the scroll with a short, critically damped lag, so a mouse wheel's
           100 px jumps still read as smooth motion */
        var gap = it.target - it.p;
        it.p = Math.abs(gap) < 0.002 ? it.target : it.p + gap * (1 - Math.exp(-dt / 0.14));
      }
      paint(it);
      if (it.p >= 1) finish(it);
      else if (it.mode === 'once' || it.p < it.target) more = true;
    });
    if (more) kick();
  }

  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function onScroll() { kick(); }

  function start() {
    var vh = window.innerHeight || document.documentElement.clientHeight;
    document.querySelectorAll('.motion[data-piece]').forEach(function (host) {
      var piece = PIECES[host.dataset.piece], c = host.querySelector('canvas');
      if (!piece || !c) return;
      var it = { host: host, c: c, g: c.getContext('2d'), piece: piece, p: 0, target: 0, W: 0, H: 0 };
      items.push(it);
      var rect = host.getBoundingClientRect();
      if (reduce || (rect.bottom < 0 && !piece.timed)) { it.p = 1; it.done = true; it.loopNow = !reduce && piece.loop; }
      else {
        it.from = Math.min(rect.top, vh * 0.92); it.to = vh * 0.3;
        it.mode = piece.timed || it.from - it.to < vh * 0.22 ? 'once' : 'scroll';
        if (it.mode === 'scroll') it.target = it.p = scrollTarget(it);
        active.push(it);
      }
      size(it);
      if (it.loopNow) startLoop(it);
      if ('ResizeObserver' in window) new ResizeObserver(function () { size(it); }).observe(host);
    });
    active.forEach(function (it) {
      if (it.mode !== 'once') return;
      /* start when it is first on screen (at load for the near-top pieces, whenever the
         reader reaches it for a timed piece). A timed piece also pauses while off screen
         during its first assembly, then hands over to the loop's own observer. */
      var io = new IntersectionObserver(function (es) {
        var on = es[0].isIntersecting;
        if (!it.piece.timed) { if (on) { io.disconnect(); it.started = true; kick(); } return; }
        if (it.done) { io.disconnect(); return; }
        it.started = on; if (on) kick();
      });
      io.observe(it.host);
    });
    if (active.some(function (x) { return x.mode === 'scroll'; })) {
      window.addEventListener('scroll', onScroll, { passive: true }); listening = true;
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { items.forEach(paint); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
