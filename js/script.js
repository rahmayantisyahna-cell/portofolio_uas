const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const isi = (id, html) => { const el = $('#' + id); if (el) el.innerHTML = html; };
const simpan = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const baca = k => { try { return localStorage.getItem(k); } catch { return null; } };

// Isi teks dari data.js
$$('[data-t]').forEach(el => el.textContent = DATA[el.dataset.t]);
$('#tahun').textContent = new Date().getFullYear();
isi('biodata', Object.entries(DATA.biodata).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join(''));
for (const id of ['pendidikan', 'pengalaman', 'sertifikat'])
  isi(id, DATA[id].map(([t, j, k]) => `<li><small>${t}</small><h3>${j}</h3><p>${k}</p></li>`).join(''));
isi('keahlian', Object.entries(DATA.keahlian).map(([k, v]) =>
  `<label class="skill"><span>${k}</span><span>${v}%</span><progress max="100" value="${v}"></progress></label>`).join(''));
isi('layanan', DATA.layanan.map(([j, k]) => `<article><h3>${j}</h3><p>${k}</p>
  <a target="_blank" rel="noopener" href="https://wa.me/${DATA.whatsapp}?text=${encodeURIComponent('Halo, saya tertarik dengan layanan ' + j + '.')}">Tanya lewat WhatsApp</a></article>`).join(''));
isi('kontak', `<dt>Email</dt><dd><a href="mailto:${DATA.email}">${DATA.email}</a><br><button type="button" id="salin">Salin email</button></dd>
  <dt>WhatsApp</dt><dd><a href="https://wa.me/${DATA.whatsapp}">+${DATA.whatsapp}</a></dd>
  <dt>GitHub</dt><dd><a href="${DATA.github}" target="_blank" rel="noopener">${DATA.github}</a></dd>
  <dt>Instagram</dt><dd><a href="https://instagram.com/${DATA.instagram}" target="_blank" rel="noopener">@${DATA.instagram}</a></dd>
  <dt>Alamat</dt><dd>${DATA.alamat}</dd>`);
if ($('#salin')) $('#salin').onclick = async e => {
  try { await navigator.clipboard.writeText(DATA.email); e.target.textContent = 'Email tersalin'; }
  catch { e.target.textContent = 'Gagal menyalin, salin manual'; }
};

// Menu HP
const menu = open => { $('nav').classList.toggle('buka', open); $('#menu').setAttribute('aria-expanded', open); };
$('#menu').onclick = () => menu(!$('nav').classList.contains('buka'));
addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

// Mode gelap (mengikuti perangkat, pilihan disimpan)
const akar = document.documentElement;
const setTema = t => { akar.dataset.tema = t; $('#tema').textContent = t === 'gelap' ? 'Mode terang' : 'Mode gelap'; };
setTema(baca('tema') || 'gelap');
$('#tema').onclick = () => { setTema(akar.dataset.tema === 'gelap' ? 'terang' : 'gelap'); simpan('tema', akar.dataset.tema); };

// Efek mengetik
if ($('#typing')) {
  let i = 0, n = 0, hapus = false;
  (function ketik() {
    const kata = DATA.profesi[i];
    n += hapus ? -1 : 1;
    $('#typing').textContent = kata.slice(0, n);
    let jeda = hapus ? 40 : 90;
    if (n === kata.length) { hapus = true; jeda = 1500; }
    else if (n === 0) { hapus = false; i = (i + 1) % DATA.profesi.length; }
    setTimeout(ketik, jeda);
  })();
}

// Foto profil
$$('.foto').forEach(img => img.src = 'img/foto.jpeg');

// Beranda: cuplikan galeri
if ($('.hero')) {
  const pilih = ['img/tari.jpeg', 'img/webnovel.jpeg', 'img/paskibra.jpeg'];
  $('main').insertAdjacentHTML('beforeend', `<section><h2>Cuplikan kegiatan dan karya</h2><div class="sorot">${
    DATA.galeri.filter(g => pilih.includes(g[0])).map(([f, j]) =>
      `<a href="gallery.html"><img src="${f}" alt="" loading="lazy"><span>${j}</span></a>`).join('')}</div></section>`);
}

// Galeri: filter, pencarian, dan penampil foto
if ($('#galeri')) {
  let kategori = 'Semua', daftar = [], posisi = 0;
  const box = $('#lightbox');
  $('#filter').insertAdjacentHTML('afterend', '<input id="cari" type="search" placeholder="Cari judul foto" aria-label="Cari judul foto">');
  box.insertAdjacentHTML('beforeend', '<div class="geser"><button type="button" data-g="-1">Sebelumnya</button><span></span><button type="button" data-g="1">Berikutnya</button></div>');

  const lihat = i => {
    posisi = (i + daftar.length) % daftar.length;
    const [f, j, , k] = daftar[posisi];
    box.querySelector('img').src = f;
    box.querySelector('img').alt = j;
    box.querySelector('p').textContent = k ? j + '. ' + k : j;
    box.querySelector('.geser span').textContent = `${posisi + 1} dari ${daftar.length}`;
  };
  const tampil = () => {
    const q = $('#cari').value.trim().toLowerCase();
    daftar = DATA.galeri.filter(g => (kategori === 'Semua' || g[2] === kategori) && g[1].toLowerCase().includes(q));
    isi('galeri', daftar.map(([f, j, kat, k], i) =>
      `<button class="item ${kat}" data-i="${i}"><img src="${f}" alt="${j}" loading="lazy"><span><b>${j}</b>${k}</span></button>`).join('')
      || '<p>Tidak ada foto yang cocok. Coba kata lain atau pilih Semua.</p>');
    $$('.item').forEach(b => b.onclick = () => { lihat(+b.dataset.i); box.showModal(); });
    $$('#filter button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === kategori));
  };
  ['Semua', ...new Set(DATA.galeri.map(g => g[2]))].forEach(k => {
    const b = document.createElement('button');
    b.dataset.k = k;
    b.textContent = `${k} (${DATA.galeri.filter(g => k === 'Semua' || g[2] === k).length})`;
    b.onclick = () => { kategori = k; tampil(); };
    $('#filter').append(b);
  });
  $('#cari').oninput = tampil;
  $$('[data-g]').forEach(b => b.onclick = () => lihat(posisi + +b.dataset.g));
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') lihat(posisi - 1);
    if (e.key === 'ArrowRight') lihat(posisi + 1);
  });
  let x = 0;
  box.addEventListener('touchstart', e => x = e.touches[0].clientX, { passive: true });
  box.addEventListener('touchend', e => {
    const d = e.changedTouches[0].clientX - x;
    if (Math.abs(d) > 50) lihat(posisi + (d < 0 ? 1 : -1));
  });
  box.onclick = e => { if (e.target === box) box.close(); };
  tampil();
}

// Tombol kembali ke atas
const naik = document.createElement('button');
naik.id = 'naik'; naik.textContent = 'Ke atas'; naik.hidden = true;
naik.onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
document.body.append(naik);
addEventListener('scroll', () => naik.hidden = scrollY < 400, { passive: true });

// Validasi formulir lalu kirim ke WhatsApp
if ($('#form')) $('#form').onsubmit = e => {
  e.preventDefault();
  const { nama, email, pesan } = Object.fromEntries(new FormData(e.target));
  const salah = !nama.trim() ? 'Isi nama kamu.'
    : !/^\S+@\S+\.\S+$/.test(email) ? 'Tulis email yang benar, contoh nama@email.com.'
    : pesan.trim().length < 10 ? 'Pesan minimal 10 karakter.' : '';
  $('#status').textContent = salah || 'Membuka WhatsApp...';
  if (!salah) location.href = `https://wa.me/${DATA.whatsapp}?text=` +
    encodeURIComponent(`Halo, saya ${nama} (${email}). ${pesan}`);
};
