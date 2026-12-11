// Neo-industrial v3: intro foto jatuh, kartu 3D, galeri yang bisa dimainkan, latar generatif.
// Tanpa library luar. Semua animasi memakai requestAnimationFrame dan WAAPI.
const diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
const halus = matchMedia('(pointer: fine)').matches;
const tetik = { x: -999, y: -999 };
const acak = (a, b) => a + Math.random() * (b - a);
const jepit = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- Latar: kontur melentur, grid teknis, serpihan geometris, kubus kawat ----------
document.body.insertAdjacentHTML('afterbegin', '<canvas id="latar" aria-hidden="true"></canvas>');
const cv = $('#latar'), c = cv.getContext('2d');
let L, T, ledak = 0, pusat = { x: 0, y: 0 };
const ukur = () => { L = cv.width = innerWidth; T = cv.height = innerHeight; };
const gambar = (ms = 0) => {
  const t = ms / 1000, gelap = akar.dataset.tema === 'gelap';
  const aksen = getComputedStyle(akar).getPropertyValue('--aksen').trim();
  c.clearRect(0, 0, L, T);
  c.lineWidth = 1;
  for (let i = 0, y = 40; y < T + 60; y += innerWidth < 760 ? 60 : 38, i++) {
    c.strokeStyle = i % 5 === 0 ? aksen : gelap ? '#EAE7DE' : '#111';
    c.globalAlpha = i % 5 === 0 ? .35 : .09;
    c.beginPath();
    for (let x = 0; x <= L + 24; x += 24) {
      const dx = x - tetik.x, dy = y - tetik.y, d = Math.exp(-(dx * dx + dy * dy) / 22000);
      const yy = y + Math.sin(x * .006 + t * .6 + i * .5 + scrollY * .004) * 18 + Math.sin(x * .017 - t + i) * 6 + d * (dy < 0 ? -55 : 55);
      x ? c.lineTo(x, yy) : c.moveTo(x, yy);
    }
    c.stroke();
  }
  c.strokeStyle = aksen; c.fillStyle = '#FF633D'; c.globalAlpha = .12;
  for (let x = (t * 12) % 120; x < L; x += 120) for (let y = 60; y < T; y += 120) { c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + 5, y); c.moveTo(x, y - 5); c.lineTo(x, y + 5); c.stroke(); }
  c.globalAlpha = .5;
  for (let i = 0; i < 9; i++) {
    const y = (i * 173 + 80) % T, x = (t * (60 + i * 14) + i * 397) % (L + 200) - 100;
    for (let k = 0; k < 5; k++) c.fillRect(x - k * 14, y, 8 - k, 2);
  }
  c.globalAlpha = .45;
  for (let i = 0; i < 12; i++) {
    const sudut = i * 2.4, jarak = ledak * (120 + i * 22);
    const x = (i * 211 + 90) % L, y = (i * 137 + 120) % T, s = 10 + i % 4 * 7;
    const arah = Math.atan2(y - pusat.y, x - pusat.x);
    c.save();
    c.translate(x + Math.cos(arah) * jarak, y + Math.sin(arah) * jarak);
    c.rotate(sudut + t * .2 + ledak * 4);
    c.strokeStyle = i % 3 ? aksen : '#FF633D';
    if (i % 2) c.strokeRect(-s, -s, s * 2, s * 2);
    else { c.beginPath(); c.moveTo(0, -s); c.lineTo(s, s); c.lineTo(-s, s); c.closePath(); c.stroke(); }
    c.restore();
  }
  // Kubus kawat: berputar mengikuti kursor dan gulir
  const kx = L * .86, ky = T * .3 + Math.sin(t) * 10, ks = Math.min(L, T) * .09;
  const ax = t * .4 + scrollY * .003 + (tetik.y / T - .5), ay = t * .55 + (tetik.x / L - .5) * 2;
  const P = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => {
    const a = y * Math.cos(ax) - z * Math.sin(ax), b = y * Math.sin(ax) + z * Math.cos(ax);
    const d = x * Math.cos(ay) + b * Math.sin(ay), e = -x * Math.sin(ay) + b * Math.cos(ay), f = 3 / (3 + e);
    return [kx + d * ks * f, ky + a * ks * f];
  })));
  c.strokeStyle = '#FF633D'; c.globalAlpha = .5; c.beginPath();
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if ([1, 2, 4].includes(i ^ j)) { c.moveTo(...P[i]); c.lineTo(...P[j]); }
  c.stroke();
  c.globalAlpha = 1;
  ledak *= .94;
};
let lalu = 0;
const putar = ms => { if (ms - lalu > 30) { gambar(ms); lalu = ms; } requestAnimationFrame(putar); };
ukur(); gambar();
addEventListener('resize', () => { ukur(); gambar(); });
if (!diam) requestAnimationFrame(putar);
addEventListener('pointerdown', e => { if (!diam) { ledak = 1; pusat = { x: e.clientX, y: e.clientY }; } });

// ---------- Satu putaran animasi bersama (hanya jalan saat ada yang bergerak) ----------
const tugas = new Set();
let jalan = 0, tLalu = 0;
const tik = ms => {
  const dt = Math.min(.033, (ms - tLalu) / 1000 || .016);
  tLalu = ms;
  for (const f of tugas) if (f(dt) === false) tugas.delete(f);
  jalan = tugas.size ? requestAnimationFrame(tik) : 0;
};
const hidupkan = f => { tugas.add(f); if (!jalan) { tLalu = performance.now(); jalan = requestAnimationFrame(tik); } };

// ---------- Benda 3D: tarik, putar 360, balik, lempar dengan inersia, kembali dengan pegas ----------
function Benda(el, o = {}) {
  const b = { x: 0, y: 0, s: 1, h: 1, rx: 0, ry: 0, rz: 0, vx: 0, vy: 0, vs: 0, vh: 0, vrx: 0, vry: 0, vrz: 0,
    ts: 1, tz: 0, ht: 1, hrx: 0, hry: 0, detent: 180, paksa: null, pegang: false, hover: false,
    pulang: !!o.pulang, kembali: false, manual: false };
  const ev = o.sasaran;
  b.render = () => {
    el.style.transform = `perspective(1100px) translate3d(${b.x}px,${b.y}px,0) rotateX(${b.rx}deg) rotateY(${b.ry}deg) rotateZ(${b.rz}deg) scale(${b.s * b.h})`;
    const r = b.ry * Math.PI / 180;
    el.style.setProperty('--gl', (50 + Math.sin(r) * 60 + b.rz * .3) + '%');
    el.style.setProperty('--sd', ((1 - Math.abs(Math.cos(r))) * .55).toFixed(3));
    o.render?.(b, r);
  };
  b.langkah = dt => {
    if (b.pegang) return false;
    if (!b.manual) {
      if (b.pulang || b.kembali) { b.vx += (-b.x * 110 - b.vx * 13) * dt; b.vy += (-b.y * 110 - b.vy * 13) * dt; }
      else { const k = Math.pow(.015, dt); b.vx *= k; b.vy *= k; }
      b.x += b.vx * dt; b.y += b.vy * dt;
    }
    b.vs += ((b.ts - b.s) * 140 - b.vs * 15) * dt;
    b.vh += ((b.ht - b.h) * 160 - b.vh * 16) * dt;
    b.vrz += ((b.tz - b.rz) * 90 - b.vrz * 11) * dt;
    b.vrx += ((b.hrx - b.rx) * 120 - b.vrx * 14) * dt;
    if (b.paksa == null && Math.abs(b.vry) > 260) b.vry *= Math.pow(.25, dt); // meluncur bebas
    else b.vry += (((b.paksa ?? Math.round(b.ry / b.detent) * b.detent) + b.hry - b.ry) * 80 - b.vry * 10) * dt;
    b.s = jepit(b.s + b.vs * dt, .4, 2.8); b.h += b.vh * dt;
    b.rx += b.vrx * dt; b.ry += b.vry * dt; b.rz += b.vrz * dt;
    b.render();
    const tg = b.paksa ?? Math.round(b.ry / b.detent) * b.detent;
    const sisa = Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vs) * 20 + Math.abs(b.vh) * 20 + Math.abs(b.vrx) + Math.abs(b.vry) + Math.abs(b.vrz)
      + (b.pulang || b.kembali ? Math.abs(b.x) + Math.abs(b.y) : 0) + Math.abs(b.s - b.ts) * 50 + Math.abs(b.h - b.ht) * 50
      + Math.abs(b.rz - b.tz) + Math.abs(b.rx - b.hrx) + Math.abs(b.ry - tg - b.hry);
    if (!b.manual && sisa < 1.2) { b.paksa = null; b.kembali = false; return false; }
  };
  const bangun = () => hidupkan(b.langkah);
  b.bangun = bangun;
  b.balik = () => { b.paksa = Math.round(b.ry / 180) * 180 + 180; bangun(); };
  b.reset = () => { b.kembali = true; b.ts = 1; b.tz = 0; b.paksa = Math.round(b.ry / 360) * 360; bangun(); };

  let g = null, sudahTarik = false;
  const hover = e => {
    if (e.pointerType !== 'mouse' || diam || g || (o.siap && !o.siap())) return;
    const r = ev.getBoundingClientRect(), px = jepit((e.clientX - r.x) / r.width - .5, -.5, .5), py = jepit((e.clientY - r.y) / r.height - .5, -.5, .5);
    b.hover = true; b.hrx = -py * 16; b.hry = px * 20; b.ht = 1.05;
    el.style.setProperty('--mx', px * 12 + 'px'); el.style.setProperty('--my', py * 12 + 'px');
    bangun();
  };
  ev.addEventListener('pointerleave', () => {
    b.hover = false; b.hrx = b.hry = 0; b.ht = 1;
    el.style.setProperty('--mx', '0px'); el.style.setProperty('--my', '0px');
    bangun();
  });
  ev.addEventListener('pointerdown', e => {
    if ((o.siap && !o.siap()) || e.button > 0 || e.target.closest('.kg-alat, .balik-kartu, .kg-belakang > button')) return;
    const r = el.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    const mode = e.target.closest('.kg-putar') ? 'putar' : e.target.closest('.kg-ukur') ? 'ukur' : (e.shiftKey && o.rotasi) ? 'putar' : 'geser';
    g = { mode, id: e.pointerId, px: e.clientX, py: e.clientY, lx: e.clientX, ly: e.clientY, lt: e.timeStamp, x0: b.x, y0: b.y, jauh: 0, cap: false,
      cx, cy, al: Math.atan2(e.clientY - cy, e.clientX - cx), acc: 0, rz0: b.rz, d0: Math.hypot(e.clientX - cx, e.clientY - cy) || 1, s0: b.s, vx: 0, vy: 0 };
    sudahTarik = false;
    o.angkat?.();
  });
  ev.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return hover(e);
    const dx = e.clientX - g.px, dy = e.clientY - g.py, dtm = Math.max(1, e.timeStamp - g.lt);
    g.jauh = Math.max(g.jauh, Math.hypot(dx, dy));
    if (g.jauh > 6 && !g.cap) { ev.setPointerCapture(e.pointerId); g.cap = sudahTarik = b.pegang = true; b.paksa = null; b.hover = false; b.ht = 1; b.h = 1; }
    if (!g.cap) return;
    const fx = e.clientX - g.lx, fy = e.clientY - g.ly;
    g.vx = g.vx * .6 + fx / dtm * 400; g.vy = g.vy * .6 + fy / dtm * 400;
    g.lx = e.clientX; g.ly = e.clientY; g.lt = e.timeStamp;
    if (g.mode === 'geser') {
      const f = b.pulang ? .7 : 1;
      b.x = g.x0 + dx * f; b.y = g.y0 + dy * f;
      if (o.putarSaatTarik) { b.ry += fx * .45; b.rx = jepit(b.rx - fy * .3, -55, 55); b.vry = fx / dtm * 450; }
    } else if (g.mode === 'putar') {
      const a = Math.atan2(e.clientY - g.cy, e.clientX - g.cx);
      let d = a - g.al; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      g.acc += d; g.al = a;
      b.rz = b.tz = g.rz0 + g.acc * 180 / Math.PI;
    } else b.s = b.ts = jepit(g.s0 * Math.hypot(e.clientX - g.cx, e.clientY - g.cy) / g.d0, .5, 2.6);
    b.render();
  });
  const lepas = e => {
    if (!g || e.pointerId !== g.id) return;
    const s = g; g = null; b.pegang = false;
    if (s.cap) {
      if (s.mode === 'geser') {
        b.vx = jepit(s.vx, -2500, 2500) * (b.pulang ? .5 : .8); b.vy = jepit(s.vy, -2500, 2500) * (b.pulang ? .5 : .8);
        if (o.putarSaatTarik || o.lempar) b.vry = jepit(s.vx * (o.putarSaatTarik ? 1.1 : .5), -1400, 1400);
      }
      bangun();
    } else if (e.type === 'pointerup') o.ketuk?.(e);
  };
  ev.addEventListener('pointerup', lepas);
  ev.addEventListener('pointercancel', lepas);
  ev.addEventListener('click', e => { if (sudahTarik) { e.stopImmediatePropagation(); e.preventDefault(); sudahTarik = false; } }, true);
  ev.addEventListener('dragstart', e => e.preventDefault());
  return b;
}

// Seret sederhana dengan pegas (dipakai foto di halaman About)
function seret(el, putar3d) {
  let x = 0, y = 0, vx = 0, vy = 0, awal = null, jauh = 0, id;
  const pasang = () => el.style.transform = `translate(${x}px,${y}px)` + (putar3d ? ` perspective(900px) rotateY(${x / 12}deg) rotateX(${-y / 14}deg) rotate(${x / 40}deg)` : ` rotate(${x / 30}deg)`);
  const pegas = () => {
    vx = (vx - x * .08) * .84; vy = (vy - y * .08) * .84; x += vx; y += vy; pasang();
    if (Math.abs(x) + Math.abs(y) + Math.abs(vx) + Math.abs(vy) > .5) id = requestAnimationFrame(pegas);
    else el.style.transform = '';
  };
  el.classList.add('seret');
  el.addEventListener('dragstart', e => e.preventDefault());
  el.addEventListener('pointerdown', e => { cancelAnimationFrame(id); awal = { x: e.clientX - x, y: e.clientY - y }; jauh = 0; });
  el.addEventListener('pointermove', e => {
    if (!awal) return;
    x = e.clientX - awal.x; y = e.clientY - awal.y;
    jauh = Math.max(jauh, Math.hypot(x, y));
    if (jauh > 6 && !el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
    pasang();
  });
  const lepas = () => { if (!awal) return; awal = null; if (diam) { x = y = 0; el.style.transform = ''; } else pegas(); };
  el.addEventListener('pointerup', lepas);
  el.addEventListener('pointercancel', lepas);
  el.addEventListener('click', e => { if (jauh > 6) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}

// ---------- Huruf kinetik ----------
const pecah = el => {
  const t = el.textContent.trim();
  el.setAttribute('aria-label', t);
  el.innerHTML = t.split(' ').map(k => `<span class="kt" aria-hidden="true">${[...k].map(a => `<i>${esc(a)}</i>`).join('')}</span>`).join(' ');
  return [...el.querySelectorAll('i')];
};
const huruf = (daftar, awal = 0) => !diam && daftar.forEach((a, k) => a.animate(
  [{ translate: '0 115%', rotate: '12deg', opacity: 0 }, { translate: '0 0', rotate: '0deg', opacity: 1 }],
  { duration: 800, delay: awal + k * 28, easing: 'cubic-bezier(.2,1.3,.3,1)', fill: 'backwards' }));
const munculNama = () => huruf($$('.hero h1 i'), 0);

// ---------- Beranda: nama raksasa, kartu foto 3D, intro foto jatuh ----------
let kb = null, kartuSiap = false;
if ($('.hero')) {
  const h = $('.hero h1');
  h.setAttribute('aria-label', DATA.nama);
  h.innerHTML = DATA.nama.split(' ').map(k => `<span aria-hidden="true">${[...k].map(a => `<i>${a}</i>`).join('')}</span>`).join('');
  const img = $('.hero .foto'), p = document.createElement('div');
  p.className = 'potret-gerak';
  p.setAttribute('role', 'group');
  p.setAttribute('aria-label', 'Kartu foto profil. Tarik, putar, atau ketuk untuk membalik kartu.');
  img.before(p);
  const tag = DATA.tagline || 'Belajar hal baru, terus jadi lebih baik.';
  const bar = [...DATA.nama.replace(/ /g, '')].map((a, i) => `<i style="height:${35 + (a.charCodeAt(0) * (i + 3)) % 65}%"></i>`).join('');
  p.innerHTML = `<div class="badan"><div class="sisi depan"><div class="kilap"></div></div>
    <div class="sisi belakang-id"><div class="id-atas"><span>Kartu digital</span><span>@${esc(DATA.instagram)}</span></div>
    <p class="id-nama">${DATA.nama.split(' ').map(k => `<span>${esc(k)}</span>`).join('')}</p>
    <ul>${DATA.profesi.slice(0, 3).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <p class="id-tag">${esc(tag)}</p><div class="id-bar" aria-hidden="true">${bar}</div><div class="kilap"></div></div></div>
    <div class="bayang"></div><small>Tarik, putar, balik</small><button class="balik-kartu" type="button" aria-label="Balik kartu foto">Balik</button>`;
  p.querySelector('.depan').prepend(img);
  kb = Benda(p.querySelector('.badan'), {
    sasaran: p, pulang: true, putarSaatTarik: true, siap: () => kartuSiap,
    ketuk: e => { if (!e.target.closest('button')) kb.balik(); },
    render: (b, r) => {
      if (b.manual) return;
      p.style.setProperty('--bx', (-Math.sin(r) * 26 - b.x * .08) + 'px');
      p.style.setProperty('--by', (18 - b.y * .05) + 'px');
    }
  });
  p.querySelector('.balik-kartu').onclick = () => kb.balik();
  const pita = `<b>${[...DATA.profesi, 'HTML', 'CSS', 'JavaScript'].join(' / ')} / </b>`;
  $('.hero').insertAdjacentHTML('afterend', `<div class="pita" aria-hidden="true"><div>${pita}${pita}</div></div>`);

  const selesai = () => {
    akar.classList.remove('intro'); p.classList.add('melayang'); kartuSiap = true; kb.detent = 180;
    try { sessionStorage.setItem('intro', '1'); } catch {}
    munculNama();
  };
  let sudah = false;
  try { sudah = sessionStorage.getItem('intro') === '1'; } catch {}
  if (diam || sudah) { selesai(); } else mainkanIntro(p, kb, selesai);
}
if ($('.potret')) seret($('.profil figure'), true);

// Intro: foto jatuh dari atas layar dengan gravitasi, berputar 3D, memantul, squash and stretch
function mainkanIntro(p, b, selesai) {
  akar.classList.add('intro');
  scrollTo(0, 0);
  const r0 = p.getBoundingClientRect();
  const kv = document.createElement('canvas'), tombol = document.createElement('button');
  kv.id = 'jejak'; kv.setAttribute('aria-hidden', 'true'); kv.width = innerWidth; kv.height = innerHeight;
  tombol.id = 'lewati'; tombol.type = 'button'; tombol.textContent = 'Lewati intro';
  document.body.append(kv, tombol);
  const cx = kv.getContext('2d'), arah = () => Math.random() < .5 ? -1 : 1;
  const wx = acak(240, 420) * arah(), wy = acak(560, 860) * arah(), wz = acak(150, 280) * arah();
  let vy = 0, sq = 0, vsq = 0, mendarat = 0, lompat = false, tamat = false, serpih = [];
  b.manual = true;
  b.x = acak(-70, 70); b.y = -(r0.bottom + 200);
  b.rx = acak(-35, 35); b.ry = acak(-60, 60); b.rz = acak(-30, 30);
  let vx = -b.x;
  b.render();
  p.style.visibility = 'visible';
  tombol.onclick = () => lompat = true;
  addEventListener('keydown', e => { if (e.key === 'Escape') lompat = true; });
  const ledakan = (x, y, n) => { for (let i = 0; i < n; i++) { const a = acak(-3, -.15), v = acak(260, 760); serpih.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 0, vr: acak(-9, 9), s: acak(5, 14), t: 1, bentuk: i % 3, w: ['#C5FF38', '#FF633D', '#EAE7DE'][i % 3] }); } };
  const akhir = () => {
    tamat = true; b.manual = false; p.style.scale = ''; tombol.remove();
    ['--mb', '--sb', '--ob', '--by', '--bl'].forEach(k => p.style.removeProperty(k));
    selesai(); hidupkan(b.langkah);
  };
  hidupkan(dt => {
    if (!tamat && lompat) {
      b.x = b.y = b.vx = b.vy = 0; b.rx = b.rz = 0; b.ry = Math.round(b.ry / 360) * 360; b.vrx = b.vry = b.vrz = 0; b.detent = 360;
      serpih.length = 0; akhir();
    } else if (!tamat) {
      vy += 2600 * dt; b.y += vy * dt; b.x += vx * dt; vx *= Math.pow(.35, dt);
      if (!mendarat) { b.rx += wx * dt; b.ry += wy * dt; b.rz += wz * dt; } // berputar bebas sebelum benturan pertama
      if (b.y >= 0) {
        const hantam = vy; b.y = 0;
        if (hantam > 260) {
          vy = -hantam * .42; sq = Math.min(.3, hantam / 5200); vsq = 0;
          const r = p.getBoundingClientRect(); ledakan(r.x + r.width / 2, r.bottom, 18);
          if (!mendarat++) { b.detent = 360; b.vrx = wx * .5; b.vry = wy * .6; b.vrz = wz * .5; hidupkan(b.langkah); }
        } else { vy = 0; akhir(); }
      }
      if (!tamat && !mendarat) b.render();
      if (!tamat) {
        vsq += (-sq * 380 - vsq * 13) * dt; sq += vsq * dt;
        const ulur = jepit(Math.abs(vy) / 9000, 0, .16), tinggi = -b.y;
        p.style.scale = `${1 + sq * .6 - ulur * .4} ${1 - sq + ulur}`;
        p.style.setProperty('--mb', jepit(Math.abs(vy) / 450, 0, 6).toFixed(1) + 'px');
        p.style.setProperty('--sb', 1 / (1 + tinggi / 520));
        p.style.setProperty('--ob', .85 / (1 + tinggi / 260));
        p.style.setProperty('--by', Math.min(70, 18 + tinggi * .06) + 'px');
        p.style.setProperty('--bl', Math.min(50, 18 + tinggi * .04) + 'px');
      }
    }
    // garis gerak dan serpihan geometris
    cx.clearRect(0, 0, kv.width, kv.height);
    if (!tamat && vy > 520) {
      const r = p.getBoundingClientRect();
      cx.strokeStyle = '#C5FF38'; cx.lineWidth = 2; cx.globalAlpha = .55;
      for (let k = 0; k < 8; k++) { const x = r.x + r.width * (k + .5) / 8, len = vy * (.06 + (k * 5 % 4) * .02); cx.beginPath(); cx.moveTo(x, r.top - len); cx.lineTo(x, r.top - 6); cx.stroke(); }
    }
    serpih = serpih.filter(s => (s.t -= dt * 1.2) > 0);
    for (const s of serpih) {
      s.vy += 1800 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.r += s.vr * dt;
      cx.save(); cx.translate(s.x, s.y); cx.rotate(s.r); cx.globalAlpha = s.t; cx.strokeStyle = s.w; cx.lineWidth = 2; cx.beginPath();
      if (s.bentuk === 0) cx.rect(-s.s / 2, -s.s / 2, s.s, s.s);
      else if (s.bentuk === 1) { cx.moveTo(0, -s.s); cx.lineTo(s.s, s.s); cx.lineTo(-s.s, s.s); cx.closePath(); }
      else { cx.moveTo(-s.s, 0); cx.lineTo(s.s, 0); }
      cx.stroke(); cx.restore();
    }
    if (tamat && !serpih.length) { kv.remove(); return false; }
  });
}

// ---------- Galeri: kolase objek yang bisa ditarik, diputar, diperbesar, dibalik ----------
if ($('#galeri')) {
  const G = $('#galeri');
  let aktifKg = null;
  const angkatKg = k => { aktifKg?.classList.remove('angkat'); aktifKg = k; k.classList.add('angkat'); };
  const alat = '<div class="kg-alat" role="group" aria-label="Kontrol kartu"><button type="button" data-a="balik" aria-label="Balik kartu">Balik</button><button type="button" data-a="kiri" aria-label="Putar kiri">Kiri</button><button type="button" data-a="kanan" aria-label="Putar kanan">Kanan</button><button type="button" data-a="plus" aria-label="Perbesar">+</button><button type="button" data-a="minus" aria-label="Perkecil">-</button><button type="button" data-a="reset" aria-label="Kembalikan posisi">Reset</button></div>';
  const pegangan = '<i class="kg-geser" title="Geser bebas" aria-hidden="true"></i><i class="kg-putar" title="Putar" aria-hidden="true"></i><i class="kg-ukur" title="Ubah ukuran" aria-hidden="true"></i>';
  const bungkus = (item, n) => {
    const j = item.querySelector('b').textContent, kat = item.className.replace('item', '').trim();
    const ket = [...item.querySelector('span').childNodes].filter(x => x.nodeType === 3).map(x => x.textContent).join('').trim();
    const k = document.createElement('div');
    k.className = 'kg';
    k.style.setProperty('--d', (.5 + (n * 7 % 10) / 10).toFixed(2));
    k.style.setProperty('--dur', (6 + n * 3 % 5) + 's');
    k.style.setProperty('--amp', (6 + n * 5 % 9) + 'px');
    k.style.setProperty('--dl', (-n * .8) + 's');
    item.replaceWith(k);
    k.innerHTML = `<div class="kg-badan"><div class="kg-sisi kg-depan"><div class="kilap"></div>${pegangan}${alat}</div>
      <div class="kg-sisi kg-belakang"><h3>${esc(j)}</h3><p class="kat">${esc(kat)}</p><p>${esc(ket || 'Ketuk foto untuk melihat ukuran penuh.')}</p>
      <button type="button" class="btn alt" data-a="buka">Lihat foto</button><div class="kilap"></div>${pegangan}${alat}</div></div>`;
    k.querySelector('.kg-depan').prepend(item);
    const bd = Benda(k.querySelector('.kg-badan'), {
      sasaran: k, pulang: false, lempar: true, rotasi: true, angkat: () => angkatKg(k),
      render: (b, r) => { k.style.setProperty('--bx', (-Math.sin(r) * 14 - b.x * .03) + 'px'); k.style.setProperty('--by', (12 - b.y * .03) + 'px'); }
    });
    k.addEventListener('focusin', () => angkatKg(k));
    k.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      if (a === 'balik') bd.balik();
      else if (a === 'kiri') { bd.tz -= 15; bd.bangun(); }
      else if (a === 'kanan') { bd.tz += 15; bd.bangun(); }
      else if (a === 'plus') { bd.ts = jepit(bd.ts * 1.2, .5, 2.6); bd.bangun(); }
      else if (a === 'minus') { bd.ts = jepit(bd.ts / 1.2, .5, 2.6); bd.bangun(); }
      else if (a === 'reset') bd.reset();
      else if (a === 'buka') item.click();
    });
    k.addEventListener('wheel', e => {
      if (!k.classList.contains('angkat')) return;
      e.preventDefault(); bd.ts = jepit(bd.ts * (e.deltaY < 0 ? 1.1 : .9), .5, 2.6); bd.bangun();
    }, { passive: false });
    if (!diam) k.animate([{ opacity: 0, scale: .8 }, { opacity: 1, scale: 1 }], { duration: 600, delay: n * 70, easing: 'cubic-bezier(.2,1.2,.3,1)', fill: 'backwards' });
  };
  const pasang = () => $$('#galeri > .item').forEach(bungkus);
  pasang();
  new MutationObserver(pasang).observe(G, { childList: true });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.kg')) { aktifKg?.classList.remove('angkat'); aktifKg = null; } });
  if (halus && !diam) addEventListener('pointermove', e => {
    G.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3));
    G.style.setProperty('--py', (e.clientY / innerHeight - .5).toFixed(3));
  }, { passive: true });

  // Zoom sinematik dari kartu ke penampil foto
  let asal = null;
  document.addEventListener('click', e => { const it = e.target.closest('.kg .item'); if (it) asal = it.getBoundingClientRect(); }, true);
  const kotak = $('#lightbox');
  if (kotak) new MutationObserver(() => {
    if (!kotak.open || !asal || diam) { asal = null; return; }
    const r = kotak.getBoundingClientRect();
    const dx = asal.x + asal.width / 2 - (r.x + r.width / 2), dy = asal.y + asal.height / 2 - (r.y + r.height / 2);
    kotak.animate([
      { transform: `translate(${dx}px,${dy}px) scale(${asal.width / r.width},${asal.height / r.height}) rotate(-5deg)`, opacity: .2, filter: 'blur(6px)' },
      { transform: 'none', opacity: 1, filter: 'blur(0)' }
    ], { duration: 650, easing: 'cubic-bezier(.2,.9,.2,1)' });
    asal = null;
  }).observe(kotak, { attributes: true, attributeFilter: ['open'] });
}

// ---------- Keahlian: blok modular, objek mengambang, peta teknologi ----------
const INFO = {
  'Mari Novel': { tek: ['HTML', 'CSS', 'JavaScript'], demo: '', kode: '' },
  'Aplikasi QRku': { tek: [], demo: '', kode: '' },
  'Desain Spanduk Porseni': { tek: ['CorelDRAW'], demo: '', kode: '' }
};
if ($('#keahlian')) {
  isi('keahlian', Object.entries(DATA.keahlian).map(([k, v]) =>
    `<article class="ahli"><b>${v}<sup>%</sup></b><h3>${k}</h3><div role="img" aria-label="${v} persen">${Array.from({ length: 10 }, (_, i) => `<i class="${i < v / 10 ? 'isi' : ''}"></i>`).join('')}</div></article>`).join(''));
  const bentuk = ['bulat', 'segienam', 'kotak'];
  $('#keahlian').insertAdjacentHTML('beforebegin', `<div class="medan" id="medan" role="group" aria-label="Keahlian dalam bentuk objek mengambang yang bisa ditarik">${
    Object.entries(DATA.keahlian).map(([k, v], i) => `<div class="gel ${bentuk[i % 3]}" tabindex="0" role="img" aria-label="${esc(k)} ${v} persen" data-v="${v}"><i></i><b>${esc(k)}</b><span>${v}%</span></div>`).join('')
  }${Array.from({ length: 7 }, (_, i) => `<u class="hias h${i % 4}" aria-hidden="true"></u>`).join('')}</div>`);
  $('#keahlian').insertAdjacentHTML('afterend', `<h3>Peta teknologi</h3><div class="peta">${['HTML', 'CSS', 'JavaScript', 'Flutter', 'Dart', 'Firebase'].map(t => `<button type="button">${t}</button>`).join('')}</div><p id="peta-hasil" role="status">Pilih teknologi untuk melihat proyek terkait.</p>`);
  $$('.peta button').forEach(b => b.onclick = () => {
    const ada = Object.keys(INFO).filter(n => INFO[n].tek.includes(b.textContent));
    $$('.peta button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('#peta-hasil').innerHTML = ada.length ? `${b.textContent} dipakai di <a href="projects.html">${ada.join(', ')}</a>.` : `Belum ada proyek ${b.textContent} di portofolio ini.`;
  });

  const M = $('#medan');
  if (diam) M.classList.add('statis');
  else {
    const objs = [...M.children].map(el => ({ el, gel: el.classList.contains('gel'), v: +el.dataset.v || 0, x: 0, y: 0, r: 20, vx: acak(-45, 45), vy: acak(-45, 45), rot: acak(0, 360), vr: acak(-25, 25), seret: false, kecepatan: 0 }));
    const kursor = { x: -999, y: -999 };
    let W = 0, H = 0, tampak = false;
    const atur = () => {
      W = M.clientWidth; H = M.clientHeight;
      const sk = Math.min(1, W / 720), n = objs.filter(o => o.gel).length;
      let g = 0;
      objs.forEach(o => {
        if (o.gel) { const d = (110 + o.v * 1.5) * sk; o.el.style.width = o.el.style.height = d + 'px'; o.r = d / 2; o.x = W * (++g - .5) / n; o.y = H * .5 + acak(-30, 30); }
        else { o.r = o.el.offsetWidth / 2; o.x = acak(o.r, W - o.r); o.y = acak(o.r, H - o.r); }
      });
    };
    const langkah = dt => {
      if (!tampak) return false;
      for (const o of objs) {
        if (!o.seret) {
          const dx = o.x - kursor.x, dy = o.y - kursor.y, d = Math.hypot(dx, dy) || 1, zona = 170 + o.r;
          if (d < zona) { const f = (1 - d / zona) * 900; o.vx += dx / d * f * dt; o.vy += dy / d * f * dt; }
          const sp = Math.hypot(o.vx, o.vy) || 1, tujuan = o.gel ? 42 : 70;
          o.vx += (o.vx / sp * tujuan - o.vx) * dt * .8; o.vy += (o.vy / sp * tujuan - o.vy) * dt * .8;
          o.x += o.vx * dt; o.y += o.vy * dt;
          if (o.x < o.r) { o.x = o.r; o.vx = Math.abs(o.vx); } if (o.x > W - o.r) { o.x = W - o.r; o.vx = -Math.abs(o.vx); }
          if (o.y < o.r) { o.y = o.r; o.vy = Math.abs(o.vy); } if (o.y > H - o.r) { o.y = H - o.r; o.vy = -Math.abs(o.vy); }
        }
        o.rot += o.vr * dt; o.vr *= Math.pow(.8, dt); if (Math.abs(o.vr) < 12) o.vr += (o.vr < 0 ? -1 : 1) * 20 * dt;
      }
      for (let i = 0; i < objs.length; i++) for (let j = i + 1; j < objs.length; j++) {
        const a = objs[i], b = objs[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, min = a.r + b.r;
        if (d >= min) continue;
        const nx = dx / d, ny = dy / d, dorong = min - d;
        if (a.seret) { b.x += nx * dorong; b.y += ny * dorong; } else if (b.seret) { a.x -= nx * dorong; a.y -= ny * dorong; }
        else { a.x -= nx * dorong / 2; a.y -= ny * dorong / 2; b.x += nx * dorong / 2; b.y += ny * dorong / 2; }
        const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (vn > 0) { a.vx -= vn * nx; a.vy -= vn * ny; b.vx += vn * nx; b.vy += vn * ny; a.vr += acak(-60, 60); b.vr += acak(-60, 60); }
      }
      for (const o of objs) {
        o.el.style.transform = `translate(${o.x - o.r}px,${o.y - o.r}px)`;
        (o.gel ? o.el.firstElementChild : o.el).style.rotate = o.rot + 'deg';
        if (o.gel) { const v = jepit(Math.hypot(o.vx, o.vy) / 160, 0, 1); o.el.querySelector('b').style.fontVariationSettings = `"wdth" ${70 + v * 70}`; }
      }
    };
    atur();
    addEventListener('resize', atur);
    new IntersectionObserver(es => { tampak = es[0].isIntersecting; if (tampak) hidupkan(langkah); }).observe(M);
    M.addEventListener('pointermove', e => { const r = M.getBoundingClientRect(); kursor.x = e.clientX - r.x; kursor.y = e.clientY - r.y; });
    M.addEventListener('pointerleave', () => kursor.x = kursor.y = -999);
    objs.filter(o => o.gel).forEach(o => {
      let ofs = null, lt = 0, lx = 0, ly = 0;
      o.el.addEventListener('pointerdown', e => { const r = M.getBoundingClientRect(); ofs = { x: e.clientX - r.x - o.x, y: e.clientY - r.y - o.y }; o.seret = true; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; o.el.setPointerCapture(e.pointerId); });
      o.el.addEventListener('pointermove', e => {
        if (!ofs) return;
        const r = M.getBoundingClientRect(), dtm = Math.max(1, e.timeStamp - lt);
        o.x = jepit(e.clientX - r.x - ofs.x, o.r, W - o.r); o.y = jepit(e.clientY - r.y - ofs.y, o.r, H - o.r);
        o.vx = o.vx * .5 + (e.clientX - lx) / dtm * 500; o.vy = o.vy * .5 + (e.clientY - ly) / dtm * 500; o.vr = o.vx * .15;
        lx = e.clientX; ly = e.clientY; lt = e.timeStamp;
      });
      const lepas = () => { if (ofs) { ofs = null; o.seret = false; o.vx = jepit(o.vx, -700, 700); o.vy = jepit(o.vy, -700, 700); hidupkan(langkah); } };
      o.el.addEventListener('pointerup', lepas); o.el.addEventListener('pointercancel', lepas);
    });
  }
}

// ---------- Proyek: kartu berbeda ukuran, miring 3D, detail muncul, geser horizontal ----------
if ($('#proyek')) {
  $$('.proyek').forEach(a => {
    const p = INFO[a.querySelector('h2').textContent];
    if (!p) return;
    a.querySelector('h2 + p').insertAdjacentHTML('afterend', `<div class="peta">${p.tek.map(t => `<span>${t}</span>`).join('')}</div>` +
      [['demo', 'Live Demo'], ['kode', 'Source Code']].filter(([k]) => p[k]).map(([k, n]) => `<a class="btn" target="_blank" rel="noopener" href="${p[k]}">${n}</a> `).join(''));
  });
  $('#proyek').insertAdjacentHTML('afterend', '<div class="panah"><button type="button" class="btn alt" data-p="-1">Geser kiri</button><button type="button" class="btn alt" data-p="1">Geser kanan</button></div>');
  $$('[data-p]').forEach(b => b.onclick = () => $('#proyek').scrollBy({ left: b.dataset.p * $('#proyek').clientWidth * .85, behavior: diam ? 'auto' : 'smooth' }));
  if (halus && !diam) $$('.proyek > a').forEach(a => {
    a.addEventListener('pointermove', e => {
      const r = a.getBoundingClientRect(), x = (e.clientX - r.x) / r.width - .5, y = (e.clientY - r.y) / r.height - .5;
      a.style.transform = `perspective(900px) rotateY(${x * 12}deg) rotateX(${-y * 10}deg) scale(1.02)`;
      a.style.filter = `drop-shadow(${-x * 24}px ${-y * 24 + 14}px 18px rgb(0 0 0/.4))`;
    });
    a.addEventListener('pointerleave', () => { a.style.transform = ''; a.style.filter = ''; });
  });
  $('#proyek').addEventListener('wheel', e => {
    const el = e.currentTarget, maks = el.scrollWidth - el.clientWidth;
    if ((e.deltaY > 0 && el.scrollLeft < maks - 2) || (e.deltaY < 0 && el.scrollLeft > 2)) { e.preventDefault(); el.scrollLeft += e.deltaY; }
  }, { passive: false });
}

// ---------- Judul terpecah per huruf + animasi masuk saat gulir ----------
const judul = $$('main h1:not(.hero h1), main > h2').map(h => [h, pecah(h)]);
{
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    if (diam) return;
    const j = judul.find(([h]) => h === e.target);
    if (j) huruf(j[1]);
    else e.target.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], { duration: 800, easing: 'cubic-bezier(.16,1,.3,1)' });
  }), { threshold: .15 });
  judul.forEach(([h]) => io.observe(h));
  $$('.timeline li, .ahli, .angka a, .proyek, .sorot a, .grid article').forEach(el => io.observe(el));
}

// ---------- Gulir: garis waktu, nama bergeser, parallax, pita miring ----------
let yLalu = 0, redam = 0;
const gulir = () => {
  $$('.timeline').forEach(t => { const r = t.getBoundingClientRect(); t.style.setProperty('--p', diam ? 1 : Math.max(0, Math.min(1, (innerHeight * .8 - r.top) / r.height))); });
  if (diam) return;
  $$('.hero h1 span').forEach((s, i) => s.style.translate = `${scrollY * (i ? -.12 : .12)}px`);
  $$('.sorot img').forEach(m => m.style.objectPosition = `50% ${50 + m.getBoundingClientRect().top / 20}%`);
  const p = $('.pita div');
  if (p) { p.style.setProperty('--miring', jepit(-(scrollY - yLalu) * .5, -14, 14) + 'deg'); clearTimeout(redam); redam = setTimeout(() => p.style.setProperty('--miring', '0deg'), 120); }
  yLalu = scrollY;
};
addEventListener('scroll', gulir, { passive: true }); gulir();

// ---------- Kursor, huruf yang bereaksi, magnet, pengikut kursor ----------
const reaksi = (daftar, e, jari = 260) => daftar.forEach(h => {
  const r = h.getBoundingClientRect(), d = Math.max(0, 1 - Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) / jari);
  h.style.fontVariationSettings = `"wdth" ${75 + d * 60}, "wght" ${900 - d * 500}`;
  h.style.translate = `0 ${-d * 14}px`;
});
let judulAktif = null;
addEventListener('pointermove', e => {
  tetik.x = e.clientX; tetik.y = e.clientY;
  if (diam) return;
  reaksi($$('.hero h1 i'), e);
  const j = e.target.closest?.('main h1:not(.hero h1), main > h2');
  if (judulAktif && judulAktif !== j) judulAktif.querySelectorAll('i').forEach(h => { h.style.fontVariationSettings = ''; h.style.translate = ''; });
  judulAktif = j;
  if (j) reaksi([...j.querySelectorAll('i')], e, 160);
  // kartu foto mengikuti arah kursor di seluruh layar
  if (kb && kartuSiap && halus && !kb.hover && !kb.pegang) { kb.hrx = -(e.clientY / innerHeight - .5) * 10; kb.hry = (e.clientX / innerWidth - .5) * 14; kb.bangun(); }
});
if (halus && !diam) {
  document.body.insertAdjacentHTML('beforeend', '<div id="kursor"></div><div id="titik"></div>');
  const k = $('#kursor'), tt = $('#titik'), ikut = { x: -99, y: -99 }, tgt = { x: -99, y: -99 };
  const geser = () => { ikut.x += (tgt.x - ikut.x) * .16; ikut.y += (tgt.y - ikut.y) * .16; tt.style.translate = `${ikut.x}px ${ikut.y}px`; if (Math.abs(tgt.x - ikut.x) + Math.abs(tgt.y - ikut.y) < .3) return false; };
  addEventListener('pointermove', e => {
    k.style.translate = `${e.clientX}px ${e.clientY}px`;
    tgt.x = e.clientX; tgt.y = e.clientY; hidupkan(geser);
    k.classList.toggle('aktif', !!e.target.closest('a,button,.seret,.potret-gerak,.kg,.gel'));
  });
  $$('nav a, .btn').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.x - r.width / 2) * .25}px,${(e.clientY - r.y - r.height / 2) * .35}px)`; });
    el.addEventListener('pointerleave', () => el.style.transform = '');
  });
}

// Tautan sosial di halaman kontak
if ($('#kontak')) $('#form').insertAdjacentHTML('beforeend', `<p class="sosial">${[['WhatsApp', 'https://wa.me/' + DATA.whatsapp], ['Instagram', 'https://instagram.com/' + DATA.instagram], ['GitHub', DATA.github]]
  .map(([n, u]) => `<a class="btn alt" href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</p>`);

// Distorsi cair pada foto galeri dan proyek
if (!diam && halus && ($('#galeri') || $('#proyek'))) {
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" aria-hidden="true"><filter id="cair"><feTurbulence type="fractalNoise" baseFrequency=".012 .05" numOctaves="1"/><feDisplacementMap in="SourceGraphic" scale="0"/></filter></svg>');
  const peta = $('#cair feDisplacementMap');
  let id;
  document.addEventListener('pointerover', e => {
    const m = e.target.closest('.item, .proyek > a')?.querySelector('img');
    if (!m || m.style.filter) return;
    cancelAnimationFrame(id);
    $$('img[style*="cair"]').forEach(i => i.style.filter = '');
    m.style.filter = 'url(#cair)';
    let kuat = 40;
    (function reda() { peta.setAttribute('scale', kuat *= .9); if (kuat > 1) id = requestAnimationFrame(reda); else m.style.filter = ''; })();
  });
}

// ---------- Penanda bagian aktif ----------
{
  const daftar = [...new Set([$('main > h1'), ...$$('main > section'), ...$$('main > h2')])].filter(Boolean)
    .sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
  if (daftar.length > 1) {
    const w = document.createElement('div');
    w.id = 'penanda'; w.setAttribute('role', 'navigation'); w.setAttribute('aria-label', 'Penanda bagian halaman');
    daftar.forEach(el => {
      const t = el.matches('.hero') ? 'Beranda' : (el.querySelector('h1,h2')?.textContent || el.textContent).trim().slice(0, 28);
      const b = document.createElement('button');
      b.type = 'button'; b.title = t; b.setAttribute('aria-label', 'Ke bagian ' + t);
      b.onclick = () => el.scrollIntoView({ behavior: diam ? 'auto' : 'smooth', block: 'start' });
      w.append(b);
    });
    document.body.append(w);
    w.firstElementChild.classList.add('aktif');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) [...w.children].forEach((b, i) => b.classList.toggle('aktif', daftar[i] === e.target));
    }), { rootMargin: '-35% 0px -60% 0px' });
    daftar.forEach(el => io.observe(el));
  }
}

// ---------- Transisi antarhalaman ----------
if (!diam) {
  const tirai = document.createElement('div');
  tirai.id = 'tirai'; tirai.setAttribute('aria-hidden', 'true'); tirai.innerHTML = '<b></b>';
  document.body.append(tirai);
  if (!akar.classList.contains('intro')) tirai.animate([{ clipPath: 'inset(0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 650, easing: 'cubic-bezier(.7,0,.2,1)' });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target || a.hasAttribute('download')) return;
    if (a.protocol !== location.protocol || a.host !== location.host || a.href.split('#')[0] === location.href.split('#')[0]) return;
    e.preventDefault();
    tirai.firstElementChild.textContent = a.textContent.trim().slice(0, 18) || 'Portofolio';
    tirai.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0)' }], { duration: 480, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).onfinish = () => location.href = a.href;
  });
  addEventListener('pageshow', e => { if (e.persisted) tirai.getAnimations().forEach(x => x.cancel()); });
}
