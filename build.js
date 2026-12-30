// Unpacks the shop and lays out its geometry beside the page, so the opening never stutters.
// say() gets {k} download progress, {H} the index, {q} one finished bucket at a time.
async function build(say) {
  const r = await fetch('a.bin'); if (!r.ok) throw Error('a.bin ' + r.status);
  const total = +r.headers.get('content-length') || 4.4e6; let got = 0, len = 0, raw = new Uint8Array(17e6), n = 0, H;
  const add = c => {
    if (len + c.length > raw.length) { const b = new Uint8Array(Math.max(len + c.length, raw.length * 2)); b.set(raw); raw = b; } raw.set(c, len); len += c.length;
    if (!n && len > 4) n = new DataView(raw.buffer).getUint32(0, true); if (n && !H && len >= 4 + n) say({ H: H = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))) });
  };
  const all = async s => { const rd = s.getReader(); for (; ;) { const { done, value } = await rd.read(); if (done) return; add(value); } };
  const file = r.body.pipeThrough(new TransformStream({ transform(c, q) { say({ k: Math.min(1, (got += c.length) / total) }); q.enqueue(c); } }));
  if (typeof DecompressionStream === 'function') await all(file.pipeThrough(new DecompressionStream('gzip')));
  else add((await import('https://cdn.jsdelivr.net/npm/fflate@0.8.2/+esm')).gunzipSync(new Uint8Array(await new Response(file).arrayBuffer())));

  // every column is stored as byte planes, often as steps from the value before
  const read = k => {
    const [t, c, m, off, d] = H.s[k], w = +t[1], T = { u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array, f4: Float32Array }[t], out = new T(m * c), o = w === 4 ? new Uint32Array(out.buffer) : out; let p = 4 + n + off;
    for (let i = 0; i < c; i++, p += w * m) {
      let s = 0, q = i;
      if (w === 1) for (let e = 0; e < m; e++, q += c) o[q] = s = d ? s + raw[p + e] & 255 : raw[p + e];
      else if (w === 2) for (let e = 0; e < m; e++, q += c) { const v = raw[p + e] | raw[p + m + e] << 8; o[q] = s = d ? s + v & 65535 : v; }
      else for (let e = 0; e < m; e++, q += c) { const v = raw[p + e] | raw[p + m + e] << 8 | raw[p + 2 * m + e] << 16 | raw[p + 3 * m + e] << 24; o[q] = s = d ? s + v | 0 : v; }
    } return out;
  };
  const P = read('P'), PB = read('PB'), I = read('I'), MT = read('MT'), pos = read('pos'), nor = read('nor'), uv = read('uv'), idx = read('idx'), lit = read('lit'), kro = read('kro'), uv2 = read('uv2'), np = P.length / 3, vo = new Uint32Array(np + 1), to = new Uint32Array(np + 1); raw = null;
  for (let i = 0; i < np; i++) { vo[i + 1] = vo[i] + P[i * 3]; to[i + 1] = to[i] + P[i * 3 + 1]; let h = 0; for (let j = to[i] * 3, e = to[i + 1] * 3; j < e; j++) { const v = h - idx[j]; if (v === h) h++; idx[j] = v; } }

  // sort every copy into one bucket per finish, part of the shop and kind
  const B = new Map(), F = H.fin, LO = H.box[0], SZ = H.box[1];
  for (let i = 0, lo = 0, mo = 0; i < I.length / 5; i++) {
    const p = I[i * 5], z = I[i * 5 + 3], fin = P[p * 3 + 2], name = F[fin], kind = z >> 4, plain = !H.use[name] && kind !== 3, leaf = name === 'leaf' || name === 'grass', baked = name === 'crust' || name === 'almond' || name === 'cinnamon', key = [kind, z & 15, plain && kind !== 2 ? (leaf ? 'leaf' : baked ? 'baked' : 'plain') : name].join();
    if (!B.has(key)) B.set(key, { kind, zone: z & 15, plain, leaf, baked, fin, c: [], nv: 0, nt: 0 });
    const q = B.get(key); q.c.push(i, kind === 1 ? mo : lo); q.nv += P[p * 3]; q.nt += P[p * 3 + 1]; if (kind === 1) mo += P[p * 3]; else if (kind === 0) lo += P[p * 3];
  }
  for (const q of B.values()) {
    const ap = new Uint16Array(q.nv * 4), an = new Int8Array(q.nv * 2), ak = new Uint8Array(q.kind === 1 ? 0 : q.nv * 2), au = new Float32Array(q.nv * 2), al = q.kind === 1 ? new Uint16Array(q.nv * 2) : new Uint8Array(q.nv * 4), ai = new (q.nv > 65535 ? Uint32Array : Uint16Array)(q.nt * 3), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; let v = 0, t = 0;
    for (let e = 0; e < q.c.length; e += 2) {
      const i = q.c[e], lo = q.c[e + 1], p = I[i * 5], m = I[i * 5 + 1], node = I[i * 5 + 2], flip = I[i * 5 + 4], fin = P[p * 3 + 2], cnt = P[p * 3], v0 = vo[p], b = p * 6, M = m === 65535 ? null : MT.subarray(m * 12, m * 12 + 12), C = new Float64Array(9);
      if (M) { const a = M[0], b_ = M[1], c = M[2], d = M[4], e_ = M[5], f = M[6], g = M[8], h = M[9], l = M[10], s = flip ? -1 : 1; C.set([e_ * l - f * h, f * g - d * l, d * h - e_ * g, c * h - b_ * l, a * l - c * g, b_ * g - a * h, b_ * f - c * e_, c * d - a * f, a * e_ - b_ * d].map(x => x * s)); }
      for (let j = 0; j < cnt; j++) {
        const s = (v0 + j) * 3, w = v + j; let x = PB[b] + pos[s] / 65535 * PB[b + 3], y = PB[b + 1] + pos[s + 1] / 65535 * PB[b + 4], z = PB[b + 2] + pos[s + 2] / 65535 * PB[b + 5], nx = nor[(v0 + j) * 2] / 127, ny = nor[(v0 + j) * 2 + 1] / 127;
        if (M) {
          const x0 = x, y0 = y, z0 = z; x = M[0] * x0 + M[1] * y0 + M[2] * z0 + M[3]; y = M[4] * x0 + M[5] * y0 + M[6] * z0 + M[7]; z = M[8] * x0 + M[9] * y0 + M[10] * z0 + M[11];
          const nz = 1 - Math.abs(nx) - Math.abs(ny); if (nz < 0) { const a = nx; nx = (1 - Math.abs(ny)) * (a >= 0 ? 1 : -1); ny = (1 - Math.abs(a)) * (ny >= 0 ? 1 : -1); }
          let X = C[0] * nx + C[1] * ny + C[2] * nz, Y = C[3] * nx + C[4] * ny + C[5] * nz, Z = C[6] * nx + C[7] * ny + C[8] * nz; const l = 1 / (Math.abs(X) + Math.abs(Y) + Math.abs(Z) + 1e-9); X *= l; Y *= l; Z *= l; if (Z < 0) { const a = X; X = (1 - Math.abs(Y)) * (a >= 0 ? 1 : -1); Y = (1 - Math.abs(a)) * (Y >= 0 ? 1 : -1); } nx = X; ny = Y;
        }
        const w4 = w * 4, w2 = w * 2; ap[w4] = (x - LO[0]) / SZ[0] * 65535 + .5; ap[w4 + 1] = (y - LO[1]) / SZ[1] * 65535 + .5; ap[w4 + 2] = (z - LO[2]) / SZ[2] * 65535 + .5; ap[w4 + 3] = node; an[w2] = Math.round(nx * 127); an[w2 + 1] = Math.round(ny * 127);
        if (x < mn[0]) mn[0] = x; if (y < mn[1]) mn[1] = y; if (z < mn[2]) mn[2] = z; if (x > mx[0]) mx[0] = x; if (y > mx[1]) mx[1] = y; if (z > mx[2]) mx[2] = z;
        if (q.plain) au[w2] = fin; else { au[w2] = uv[(v0 + j) * 2] / 1024; au[w2 + 1] = uv[(v0 + j) * 2 + 1] / 1024; }
        if (q.kind === 1) { al[w2] = uv2[(lo + j) * 2]; al[w2 + 1] = uv2[(lo + j) * 2 + 1]; }
        else if (q.kind === 0) { const o = (lo + j) * 4; al[w4] = lit[o]; al[w4 + 1] = lit[o + 1]; al[w4 + 2] = lit[o + 2]; al[w4 + 3] = lit[o + 3]; ak[w2] = kro[(lo + j) * 2]; ak[w2 + 1] = kro[(lo + j) * 2 + 1]; }
        else { al[w4] = al[w4 + 1] = 60; ak[w2] = ak[w2 + 1] = 48; }
      }
      const f1 = flip ? 2 : 1, f2 = 3 - f1; for (let j = to[p] * 3, e1 = to[p + 1] * 3; j < e1; j += 3) { ai[t++] = v + idx[j]; ai[t++] = v + idx[j + f1]; ai[t++] = v + idx[j + f2]; } v += cnt;
    }
    q.c = null; say({ q: Object.assign(q, { ap, an, ak, au, al, ai, mn, mx }) }, [ap, an, ak, au, al, ai].map(a => a.buffer));
  }
  say({ done: true });
}
if (typeof importScripts === 'function') build((m, own) => postMessage(m, own || [])).catch(e => postMessage({ bad: String(e) })).then(() => close());
