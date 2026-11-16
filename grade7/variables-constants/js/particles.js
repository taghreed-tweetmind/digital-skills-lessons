/* Living point-cloud background — plain WebGL, no libraries.
 *
 * Camera maths (so labels can be pinned to dots):
 *   model point p (units ~ radius 1)
 *   1. per-point morph: p = mix(A, B, k) with k = smoothstep of (m - delay)
 *      plus a swirl around the Y axis during flight
 *   2. rotate: yaw = (integral of spin over time) + rot, eased toward the nearest full turn by face (0..1); then pitch = tilt
 *   3. scale by s, push back: z' = z*s + D  (D = 3.4)
 *   4. project: q = (x*s, y*s) * F / z'  (F = 2.4)
 *   5. stage pixels: px = 960 + x + q.x * 430,  py = 540 + y - q.y * 430
 *      (x, y = state offsets in stage pixels; stage is 1920x1080)
 */
(function () {
  'use strict';
  var P = (window.Particles = {});
  var D = 3.4, F = 2.4, UNIT = 430;

  P.state = {
    from: 'helix', to: 'helix', m: 1,
    x: -440, y: 0, s: 1, tilt: 0.32, spin: 0.12, rot: 0, face: 0,
    o: 1, size: 1, noise: 1, wave: 0, burst: 0, swirl: 1, hue: 0
  };

  // palettes: [primary, secondary]  0 cyan (for), 1 amber (while), 2 coral (infinite), 3 mint (correct), 4 violet (neutral)
  var PAL = [
    [[0.37, 0.88, 1.0], [0.55, 0.62, 1.0]],
    [[1.0, 0.72, 0.30], [1.0, 0.50, 0.38]],
    [[1.0, 0.42, 0.45], [0.95, 0.35, 0.75]],
    [[0.45, 1.0, 0.72], [0.37, 0.88, 1.0]],
    [[0.70, 0.62, 1.0], [0.40, 0.75, 1.0]]
  ];

  function rnd(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  var R = rnd(7);
  function g() { return (R() + R() + R() - 1.5) / 1.5; } // ~gaussian -1..1

  /* ---------- shapes: N points each, dots spread proportional to area ---------- */
  var B = {};
  B.helix = function (n, o) { // double helix: repetition
    for (var i = 0; i < n; i++) {
      var r = R(), x, y, z;
      if (r < 0.82) {
        var t = R(), a = t * Math.PI * 2 * 3.2 + (r < 0.41 ? 0 : Math.PI);
        var tr = 0.06 * Math.sqrt(R()), ta = R() * 6.283;
        x = Math.cos(a) * (0.55 + tr * Math.cos(ta)); z = Math.sin(a) * (0.55 + tr * Math.cos(ta));
        y = (t - 0.5) * 2.5 + tr * Math.sin(ta);
      } else {
        var k = Math.floor(R() * 22), tt = (k + 0.5) / 22, aa = tt * Math.PI * 2 * 3.2, u = R() * 2 - 1;
        x = Math.cos(aa) * 0.55 * u; z = Math.sin(aa) * 0.55 * u; y = (tt - 0.5) * 2.5 + g() * 0.01;
      }
      o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z;
    }
  };
  B.feet = function (n, o) { // four footprints walking forward: "4 steps"
    for (var i = 0; i < n; i++) {
      var k = Math.floor(R() * 4), side = k % 2 ? 1 : -1, cx = side * 0.22, cz = -1.05 + k * 0.7;
      var r = R(), x, z;
      if (r < 0.7) { var a = R() * 6.283, d = Math.sqrt(R()); x = Math.cos(a) * d * 0.15; z = Math.sin(a) * d * 0.28; if (z < 0) x *= 0.8 + 0.2 * (1 + z / 0.28); }
      else { var t = Math.floor(R() * 5), ang = -0.6 + t * 0.3, rr = 0.045 * Math.sqrt(R()), aa = R() * 6.283; x = Math.sin(ang) * 0.17 + rr * Math.cos(aa); z = 0.33 + Math.cos(ang) * 0.06 + rr * Math.sin(aa); }
      if (side < 0) x = -x;
      o[i * 3] = cx + x; o[i * 3 + 1] = -0.25 + g() * 0.012; o[i * 3 + 2] = cz + z;
    }
  };
  function capsule(o, i, ax, ay, bx, by, rad) {
    var t = R(), a = R() * 6.283, d = Math.sqrt(R()) * rad;
    o[i * 3] = ax + (bx - ax) * t + Math.cos(a) * d; o[i * 3 + 1] = ay + (by - ay) * t + Math.sin(a) * d * 0.4; o[i * 3 + 2] = Math.sin(a) * d;
  }
  B.hand = function (n, o) { // raised open hand: "while my hand is up"
    var fingers = [[-0.27, 0.32, -0.31, 0.88], [-0.09, 0.36, -0.10, 1.02], [0.09, 0.36, 0.10, 0.98], [0.26, 0.32, 0.30, 0.82], [0.36, -0.05, 0.62, 0.35]];
    for (var i = 0; i < n; i++) {
      var r = R();
      if (r < 0.42) { var x = (R() - 0.5) * 0.74, y = -0.38 + R() * 0.74, c = Math.abs(x) / 0.37; if (y < -0.2) x *= 0.85; o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = g() * 0.07 * (1 - c * 0.5); }
      else if (r < 0.88) { var f = fingers[Math.floor(R() * 5)]; capsule(o, i, f[0], f[1], f[2], f[3], 0.075); }
      else { capsule(o, i, 0, -0.38, 0, -1.15, 0.19); }
    }
  };
  B.inf = function (n, o) { // lemniscate tube: infinite loop
    for (var i = 0; i < n; i++) {
      var t = R() * 6.283, s = Math.sin(t), c = Math.cos(t), d = 1 + s * s, a = 1.05;
      var x = a * c / d, y = a * s * c / d, rr = 0.11 * Math.sqrt(R()), aa = R() * 6.283;
      o[i * 3] = x + rr * Math.cos(aa) * 0.3; o[i * 3 + 1] = y + rr * Math.sin(aa); o[i * 3 + 2] = rr * Math.cos(aa) + Math.sin(t * 2) * 0.12;
    }
  };
  B.cube = function (n, o) { // 10x10x10 = 1000 points: "1000 times"
    for (var i = 0; i < n; i++) {
      var k = Math.floor(R() * 1000), a = k % 10, b = Math.floor(k / 10) % 10, c = Math.floor(k / 100);
      o[i * 3] = (a - 4.5) * 0.17 + g() * 0.012; o[i * 3 + 1] = (b - 4.5) * 0.17 + g() * 0.012; o[i * 3 + 2] = (c - 4.5) * 0.17 + g() * 0.012;
    }
  };
  B.target = function (n, o) { // concentric rings: goals
    var rings = [0.18, 0.45, 0.72, 1.0], lens = [0.18, 0.45, 0.72, 1.0], tot = 0.5 + 2.35;
    for (var i = 0; i < n; i++) {
      var r = R() * tot, x, y;
      if (r < 0.5) { var a = R() * 6.283, d = Math.sqrt(R()) * 0.08; x = Math.cos(a) * d; y = Math.sin(a) * d; }
      else { r -= 0.5; var k = 0; while (k < 3 && r > lens[k]) { r -= lens[k]; k++; } var a2 = R() * 6.283, w = g() * 0.02; x = Math.cos(a2) * (rings[k] + w); y = Math.sin(a2) * (rings[k] + w); }
      o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = g() * 0.03;
    }
  };
  B.track = function (n, o) { // loop track with 5 stations: 5 iterations
    for (var i = 0; i < n; i++) {
      var x, y, z;
      if (R() < 0.6) { var a = R() * 6.283, tr = 0.05 * Math.sqrt(R()), ta = R() * 6.283; x = Math.cos(a) * (0.9 + tr * Math.cos(ta)); z = Math.sin(a) * (0.9 + tr * Math.cos(ta)); y = tr * Math.sin(ta); }
      else { var k = Math.floor(R() * 5), ak = k / 5 * 6.283 - Math.PI / 2, rr = 0.13 * Math.cbrt(R()), u = R() * 6.283, v = Math.acos(2 * R() - 1); x = Math.cos(ak) * 0.9 + rr * Math.sin(v) * Math.cos(u); z = Math.sin(ak) * 0.9 + rr * Math.sin(v) * Math.sin(u); y = rr * Math.cos(v); }
      o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z;
    }
  };
  B.quad = function (n, o) { // four answer cards A B C D
    for (var i = 0; i < n; i++) {
      var k = Math.floor(R() * 4), cx = (k % 2 ? 0.5 : -0.5), cy = (k < 2 ? 0.5 : -0.5), x, y;
      if (R() < 0.45) { var e = R() * 4, t = (R() - 0.5) * 0.76; if (e < 1) { x = t; y = 0.38; } else if (e < 2) { x = t; y = -0.38; } else if (e < 3) { x = 0.38; y = t; } else { x = -0.38; y = t; } }
      else { x = (R() - 0.5) * 0.76; y = (R() - 0.5) * 0.76; if (Math.abs(x) < 0.13 && Math.abs(y) < 0.13 && R() < 0.8) { x *= 3; } }
      o[i * 3] = cx + x; o[i * 3 + 1] = cy + y; o[i * 3 + 2] = g() * 0.02;
    }
  };
  B.gate = function (n, o) { // gate arch with a stream of visitors passing
    for (var i = 0; i < n; i++) {
      var r = R(), x, y, z;
      if (r < 0.35) { var a = R() * Math.PI, tr = 0.07 * Math.sqrt(R()), ta = R() * 6.283; x = Math.cos(a) * (0.6 + tr * Math.cos(ta)); y = 0.35 + Math.sin(a) * (0.6 + tr * Math.cos(ta)); z = tr * Math.sin(ta); }
      else if (r < 0.75) { var s = R() < 0.5 ? -0.6 : 0.6, tr2 = 0.07 * Math.sqrt(R()), ta2 = R() * 6.283; x = s + tr2 * Math.cos(ta2); y = -1.0 + R() * 1.35; z = tr2 * Math.sin(ta2); }
      else { var k = Math.floor(R() * 7), rr = 0.07 * Math.cbrt(R()), u = R() * 6.283, v = Math.acos(2 * R() - 1); x = rr * Math.sin(v) * Math.cos(u); y = -0.8 + rr * Math.cos(v) + 0.07; z = -1.6 + k * 0.5 + rr * Math.sin(v) * Math.sin(u); }
      o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z;
    }
  };
  B.net = function (n, o) { // four groups linked to a centre
    var nodes = [[0, 0, 0], [0.8, 0.5, 0.2], [-0.8, 0.5, -0.2], [0.75, -0.55, -0.25], [-0.75, -0.55, 0.25]];
    for (var i = 0; i < n; i++) {
      var x, y, z;
      if (R() < 0.62) { var k = Math.floor(R() * 5), nd = nodes[k], rr = (k ? 0.17 : 0.12) * Math.cbrt(R()), u = R() * 6.283, v = Math.acos(2 * R() - 1); x = nd[0] + rr * Math.sin(v) * Math.cos(u); y = nd[1] + rr * Math.cos(v); z = nd[2] + rr * Math.sin(v) * Math.sin(u); }
      else { var e = nodes[1 + Math.floor(R() * 4)], t = R(); x = e[0] * t + g() * 0.01; y = e[1] * t + g() * 0.01; z = e[2] * t + g() * 0.01; }
      o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z;
    }
  };

  function seg(o, i, ax, ay, az, bx, by, bz, rad) { var t = R(), j = rad * g(); o[i * 3] = ax + (bx - ax) * t + j; o[i * 3 + 1] = ay + (by - ay) * t + rad * g(); o[i * 3 + 2] = az + (bz - az) * t + rad * g(); }
  B.hotel = function (n, o) { // hotel tower: 6 floors x 5 rooms, each window a lit room (variables = rooms)
    var W = 0.62, H = 1.05, Dp = 0.32;
    for (var i = 0; i < n; i++) {
      var r = R(), x, y, z;
      if (r < 0.55) { // lit windows on the front face
        var c = Math.floor(R() * 5), f = Math.floor(R() * 6);
        x = -W + (c + 0.5) * (2 * W / 5) + (R() - 0.5) * 0.13; y = -H + 0.18 + (f + 0.5) * ((2 * H - 0.18) / 6) + (R() - 0.5) * 0.16; z = Dp + g() * 0.01;
      } else if (r < 0.85) { // edges of the box
        var e = Math.floor(R() * 12), t = R() * 2 - 1, sx = (e & 1) ? 1 : -1, sy = (e & 2) ? 1 : -1;
        if (e < 4) { x = sx * W; z = sy * Dp; y = t * H; } else if (e < 8) { x = t * W; y = sx * H; z = sy * Dp; } else { y = sx * H; x = sy * W; z = t * Dp; }
        x += g() * 0.008; y += g() * 0.008; z += g() * 0.008;
      } else if (r < 0.93) { x = (R() - 0.5) * 0.2; y = -H + R() * 0.2; z = Dp + 0.01; } // door
      else { x = (R() - 0.5) * 0.9; y = H + 0.12 + (R() - 0.5) * 0.12; z = Dp * 0.5 + g() * 0.01; } // roof sign
      o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z;
    }
  };
  B.chip = function (n, o) { // RAM stick: board, 8 memory chips, gold pins
    for (var i = 0; i < n; i++) {
      var r = R(), x, y, z;
      if (r < 0.3) { x = (R() - 0.5) * 2.2; y = (R() - 0.5) * 0.62; z = g() * 0.006; if (R() < 0.5) { var e = R() < 0.5 ? -1 : 1; if (R() < 0.5) x = e * 1.1; else y = e * 0.31; } }
      else if (r < 0.8) { var k = Math.floor(R() * 8); x = -0.96 + k * 0.275 + (R() - 0.5) * 0.2; y = 0.05 + (R() - 0.5) * 0.34; z = 0.04 + R() * 0.03; }
      else { var p = Math.floor(R() * 40); x = -1.05 + p * 0.054 + (R() - 0.5) * 0.02; y = -0.31 + R() * 0.09; z = 0.005; }
      o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z;
    }
  };
  B.wheels = function (n, o) { // bicycle: two wheels, spokes and frame (triathlon)
    for (var i = 0; i < n; i++) {
      var r = R(), cx = R() < 0.5 ? -0.62 : 0.62, x, y, z = g() * 0.02;
      if (r < 0.5) { var a = R() * 6.283, rr = 0.48 + g() * 0.02; x = cx + Math.cos(a) * rr; y = -0.2 + Math.sin(a) * rr; }
      else if (r < 0.7) { var a2 = Math.floor(R() * 12) / 12 * 6.283, t = R() * 0.48; x = cx + Math.cos(a2) * t; y = -0.2 + Math.sin(a2) * t; }
      else { var L = [[-0.62, -0.2, -0.1, 0.32], [-0.1, 0.32, 0.45, 0.32], [0.45, 0.32, 0.62, -0.2], [-0.1, 0.32, 0.05, -0.2], [0.05, -0.2, 0.45, 0.32], [-0.62, -0.2, 0.05, -0.2], [0.45, 0.32, 0.38, 0.55], [-0.1, 0.32, -0.16, 0.45]][Math.floor(R() * 8)], t2 = R();
        x = L[0] + (L[2] - L[0]) * t2 + g() * 0.01; y = L[1] + (L[3] - L[1]) * t2 + g() * 0.01; }
      o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z;
    }
  };
  B.disc = function (n, o) { // circle with radius: pi
    for (var i = 0; i < n; i++) {
      var r = R(), x, y;
      if (r < 0.5) { var a = R() * 6.283, rr = 0.95 + g() * 0.015; x = Math.cos(a) * rr; y = Math.sin(a) * rr; }
      else if (r < 0.62) { var t = R() * 0.95; x = t + g() * 0.006; y = g() * 0.006; }
      else { var a3 = R() * 6.283, d = Math.sqrt(R()) * 0.93; x = Math.cos(a3) * d; y = Math.sin(a3) * d; if ((Math.round((x + y) * 9) % 2) !== 0 && R() < 0.85) { x *= 0.3; y *= 0.3; } }
      o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = g() * 0.02;
    }
  };
  B.tags = function (n, o) { // three hotel key tags hanging from a rail
    for (var i = 0; i < n; i++) {
      var r = R(), k = Math.floor(R() * 3), cx = (k - 1) * 0.62, x, y;
      if (r < 0.12) { x = (R() - 0.5) * 2; y = 0.72 + g() * 0.01; }
      else if (r < 0.22) { x = cx + g() * 0.008; y = 0.42 + R() * 0.3; }
      else if (r < 0.55) { var e = R() * 4, t = R() - 0.5; if (e < 1) { x = cx + t * 0.42; y = 0.42; } else if (e < 2) { x = cx + t * 0.42; y = -0.62; } else if (e < 3) { x = cx + 0.21; y = -0.1 + t * 1.04; } else { x = cx - 0.21; y = -0.1 + t * 1.04; } }
      else { x = cx + (R() - 0.5) * 0.38; y = -0.1 + (R() - 0.5) * 0.98; if (y > 0.25 && Math.abs(x - cx) < 0.06) x += 0.12; }
      o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = g() * 0.015;
    }
  };
  B.ide = function (n, o) { // editor window with lines of code
    var lens = [0.9, 1.3, 0.7, 1.1, 0.5, 1.2, 0.8];
    for (var i = 0; i < n; i++) {
      var r = R(), x, y;
      if (r < 0.35) { var e = R() * 4, t = R() - 0.5; if (e < 1.4) { x = t * 2; y = 0.7; } else if (e < 2.8) { x = t * 2; y = -0.7; } else if (e < 3.4) { x = 1; y = t * 1.4; } else { x = -1; y = t * 1.4; } }
      else if (r < 0.45) { x = (R() - 0.5) * 2; y = 0.58 + (R() - 0.5) * 0.04; }
      else { var l = Math.floor(R() * 7), L = lens[l]; x = -0.85 + R() * L; y = 0.42 - l * 0.17 + (R() - 0.5) * 0.05; }
      o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = g() * 0.012;
    }
  };

  var gl, prog, N, bufA, bufB, canvas, U = {}, shapes = {}, loaded = { a: null, b: null }, t0 = performance.now(), yawAcc = 0, lastT = null;

  var VS = [
    'attribute vec3 aA; attribute vec3 aB; attribute vec4 aR;',
    'uniform float uM,uT,uYaw,uTilt,uS,uNoise,uWave,uBurst,uSwirl,uSize,uPx;',
    'uniform vec2 uOff;',
    'varying float vA; varying float vMix;',
    'void main(){',
    ' float k = clamp((uM - aR.x*0.55)/0.45, 0.0, 1.0); k = k*k*(3.0-2.0*k);',
    ' vec3 p = mix(aA, aB, k);',
    ' float fl = sin(k*3.14159);',
    ' float sw = fl*uSwirl*(1.6+aR.w*1.8);',
    ' float cs=cos(sw), sn=sin(sw); p = vec3(cs*p.x - sn*p.z, p.y + fl*0.25*(aR.z-0.5), sn*p.x + cs*p.z);',
    ' p *= 1.0 + fl*0.35*uSwirl*aR.y;',
    ' float ph = aR.z*6.2831;',
    ' p += uNoise*0.022*vec3(sin(uT*0.7+ph+p.y*2.3), cos(uT*0.63+ph*1.3+p.x*2.1), sin(uT*0.51+ph*0.7+p.z*2.7));',
    ' p.y += uWave*0.09*sin(p.x*4.0 + uT*3.0) + uWave*0.05*sin(p.z*5.0 - uT*2.2);',
    ' p *= 1.0 + uBurst*(0.6+aR.y*1.4);',
    ' float cy=cos(uYaw), sy=sin(uYaw); p = vec3(cy*p.x + sy*p.z, p.y, -sy*p.x + cy*p.z);',
    ' float ct=cos(uTilt), st=sin(uTilt); p = vec3(p.x, ct*p.y - st*p.z, st*p.y + ct*p.z);',
    ' float z = p.z*uS + ' + D.toFixed(2) + ';',
    ' vec2 q = p.xy*uS*' + F.toFixed(2) + '/z;',
    ' vec2 px = vec2(960.0 + uOff.x + q.x*' + UNIT.toFixed(1) + ', 540.0 + uOff.y - q.y*' + UNIT.toFixed(1) + ');',
    ' gl_Position = vec4(px.x/960.0 - 1.0, 1.0 - px.y/540.0, 0.0, 1.0);',
    ' gl_PointSize = uSize*(1.6 + aR.y*2.6)*(' + F.toFixed(2) + '/z)*1.25*uPx;',
    ' vA = clamp(1.25 - (z-' + D.toFixed(2) + ')*0.55, 0.25, 1.0);',
    ' vMix = aR.y;',
    '}'
  ].join('\n');
  var FS = [
    'precision mediump float;',
    'uniform vec3 uC1,uC2; uniform float uO;',
    'varying float vA; varying float vMix;',
    'void main(){',
    ' float d = length(gl_PointCoord-0.5);',
    ' float a = smoothstep(0.5, 0.0, d); a = a*a;',
    ' vec3 c = mix(uC1, uC2, vMix);',
    ' vec3 c3 = c*a*vA*uO*0.85; gl_FragColor = vec4(c3, max(c3.r, max(c3.g, c3.b)));',
    '}'
  ].join('\n');

  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; }

  function shape(name) {
    if (!shapes[name]) { var a = new Float32Array(N * 3); R = rnd(name.length * 977 + name.charCodeAt(0) * 31); (B[name] || B.helix)(N, a); shapes[name] = a; }
    return shapes[name];
  }
  P.shapes = Object.keys(B);

  P.init = function (cv, count) {
    canvas = cv; N = count;
    gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
    if (!gl) { console.warn('WebGL unavailable'); return false; }
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog); gl.useProgram(prog);
    ['uM', 'uT', 'uYaw', 'uTilt', 'uS', 'uNoise', 'uWave', 'uBurst', 'uSwirl', 'uSize', 'uPx', 'uOff', 'uC1', 'uC2', 'uO'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    var rr = new Float32Array(N * 4); R = rnd(99);
    for (var i = 0; i < N; i++) { rr[i * 4] = R(); rr[i * 4 + 1] = R(); rr[i * 4 + 2] = R(); rr[i * 4 + 3] = R(); }
    var bR = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bR); gl.bufferData(gl.ARRAY_BUFFER, rr, gl.STATIC_DRAW);
    var lR = gl.getAttribLocation(prog, 'aR'); gl.enableVertexAttribArray(lR); gl.vertexAttribPointer(lR, 4, gl.FLOAT, false, 0, 0);
    bufA = gl.createBuffer(); bufB = gl.createBuffer();
    var lA = gl.getAttribLocation(prog, 'aA'), lB = gl.getAttribLocation(prog, 'aB');
    gl.bindBuffer(gl.ARRAY_BUFFER, bufA); gl.bufferData(gl.ARRAY_BUFFER, shape('helix'), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(lA); gl.vertexAttribPointer(lA, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufB); gl.bufferData(gl.ARRAY_BUFFER, shape('helix'), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(lB); gl.vertexAttribPointer(lB, 3, gl.FLOAT, false, 0, 0);
    loaded.a = loaded.b = 'helix';
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    // warm the shape cache so morphs never stall
    P.shapes.forEach(shape);
    return true;
  };

  function pal(h) {
    var i = Math.max(0, Math.min(PAL.length - 1, Math.floor(h))), j = Math.min(PAL.length - 1, i + 1), f = Math.max(0, Math.min(1, h - i));
    function mx(a, b) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
    return [mx(PAL[i][0], PAL[j][0]), mx(PAL[i][1], PAL[j][1])];
  }

  P.render = function (now) {
    if (!gl) return;
    var s = P.state;
    if (s.from !== loaded.a) { gl.bindBuffer(gl.ARRAY_BUFFER, bufA); gl.bufferSubData(gl.ARRAY_BUFFER, 0, shape(s.from)); loaded.a = s.from; }
    if (s.to !== loaded.b) { gl.bindBuffer(gl.ARRAY_BUFFER, bufB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, shape(s.to)); loaded.b = s.to; }
    var t = (now - t0) / 1000;
    if (lastT !== null) yawAcc += Math.min(0.1, t - lastT) * s.spin;
    lastT = t;
    var full = Math.round(yawAcc / 6.2832) * 6.2832, yaw = yawAcc + (full - yawAcc) * s.face + s.rot;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (s.o <= 0.001) return;
    var c = pal(s.hue);
    gl.uniform1f(U.uM, s.m); gl.uniform1f(U.uT, t);
    gl.uniform1f(U.uYaw, yaw); gl.uniform1f(U.uTilt, s.tilt);
    gl.uniform1f(U.uS, s.s); gl.uniform1f(U.uNoise, s.noise); gl.uniform1f(U.uWave, s.wave);
    gl.uniform1f(U.uBurst, s.burst); gl.uniform1f(U.uSwirl, s.swirl); gl.uniform1f(U.uSize, s.size * (P.boost || 1));
    gl.uniform1f(U.uPx, canvas.width / 1920); gl.uniform2f(U.uOff, s.x, s.y);
    gl.uniform3fv(U.uC1, c[0]); gl.uniform3fv(U.uC2, c[1]); gl.uniform1f(U.uO, s.o);
    gl.drawArrays(gl.POINTS, 0, N);
  };
})();
