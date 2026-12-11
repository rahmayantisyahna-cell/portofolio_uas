// Pencarian seluruh website (tombol Cari atau Ctrl+K)
const indeks = [
  ...DATA.galeri.map(g => [g[1], g[2], 'gallery.html']),
  ...DATA.layanan.map(l => [l[0], 'Layanan', 'services.html']),
  ...Object.keys(DATA.keahlian).map(k => [k, 'Keahlian', 'services.html']),
  ...DATA.pengalaman.map(p => [p[1], 'Pengalaman', 'services.html']),
  ...DATA.pendidikan.map(p => [p[1], 'Pendidikan', 'about.html'])
];
document.body.insertAdjacentHTML('beforeend', `<div id="bilah"></div><dialog id="pencari" aria-label="Cari di website"><input type="search" placeholder="Cari proyek, layanan, keahlian"><ul></ul><form method="dialog"><button class="btn alt">Tutup</button></form></dialog>`);
const pencari = $('#pencari');
const cariSitus = () => {
  const q = pencari.querySelector('input').value.trim().toLowerCase();
  pencari.querySelector('ul').innerHTML = indeks.filter(i => i[0].toLowerCase().includes(q)).slice(0, 8)
    .map(([j, k, u]) => `<li><a href="${u}"><b>${j}</b><small>${k}</small></a></li>`).join('') || '<li>Tidak ditemukan. Coba kata lain.</li>';
};
const bukaCari = () => { if (!document.querySelector('dialog[open]')) { cariSitus(); pencari.showModal(); } };
pencari.querySelector('input').oninput = cariSitus;
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); bukaCari(); } });
const tombolCari = document.createElement('button');
tombolCari.textContent = 'Cari';
tombolCari.onclick = bukaCari;
$('#tema').before(tombolCari);

// Pilihan warna aksen
const warna = { Lime: '#C5FF38', Orange: '#FF633D' };
const pakaiWarna = w => { if (!warna[w]) w = 'Lime'; akar.style.setProperty('--aksen', warna[w]); simpan('warna', w);
  $$('.warna button').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === w)); };
$('footer').insertAdjacentHTML('afterbegin', `<div class="warna">Warna tema ${Object.keys(warna).map(w =>
  `<button type="button" data-w="${w}" style="background:${warna[w]}" aria-label="${w.replace('_', ' ')}"></button>`).join('')}</div>`);
$$('.warna button').forEach(b => b.onclick = () => pakaiWarna(b.dataset.w));
pakaiWarna(baca('warna'));

// Garis kemajuan membaca
const kemajuan = () => { const h = akar.scrollHeight - innerHeight; $('#bilah').style.width = (h > 0 ? scrollY / h * 100 : 0) + '%'; };
addEventListener('scroll', kemajuan, { passive: true });

// Galeri: putar otomatis dan unduh foto
if ($('#lightbox')) {
  const box = $('#lightbox');
  box.querySelector('.geser').insertAdjacentHTML('afterend', '<div class="alat"><button type="button" id="putar">Putar otomatis</button><a id="unduh" download>Unduh foto</a></div>');
  let jam = null;
  const henti = () => { clearInterval(jam); jam = null; $('#putar').textContent = 'Putar otomatis'; };
  $('#putar').onclick = () => {
    if (jam) return henti();
    jam = setInterval(() => $('[data-g="1"]').click(), 2500);
    $('#putar').textContent = 'Jeda';
  };
  box.addEventListener('close', henti);
  const img = box.querySelector('img');
  new MutationObserver(() => $('#unduh').href = img.getAttribute('src')).observe(img, { attributeFilter: ['src'] });
}

// Kontak: topik cepat, hitung karakter, draf tersimpan
if ($('#form')) {
  const f = $('#form'), pesan = f.elements.pesan;
  pesan.closest('label').insertAdjacentHTML('beforebegin', `<div class="topik">${['Website sederhana', 'Aplikasi sederhana', 'Desain poster', 'Pengetikan']
    .map(t => `<button type="button">${t}</button>`).join('')}</div>`);
  pesan.closest('label').insertAdjacentHTML('afterend', '<small id="hitung"></small>');
  const catat = () => { $('#hitung').textContent = pesan.value.length + ' karakter (draf tersimpan di perangkat ini)'; simpan('draf', pesan.value); };
  pesan.value = baca('draf') || '';
  pesan.oninput = catat;
  $$('.topik button').forEach(b => b.onclick = () => { pesan.value = `Halo, saya tertarik dengan layanan ${b.textContent}. `; catat(); pesan.focus(); });
  catat();
}

// Beranda: layanan dan ajakan menghubungi
if ($('.hero')) $('main').insertAdjacentHTML('beforeend', `<section><h2>Yang bisa saya bantu</h2><div class="grid">${
  DATA.layanan.map(([j, k]) => `<article><h3>${j}</h3><p>${k}</p></article>`).join('')}</div></section>
  <section class="ajakan"><h2>Punya ide yang ingin dibuat?</h2><a class="btn" href="contact.html">Kirim pesan</a></section>`);

kemajuan();
