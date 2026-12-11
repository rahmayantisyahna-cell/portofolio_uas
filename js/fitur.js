// Fitur tambahan. Memakai data dari data.js dan fungsi dari script.js
const foto = k => DATA.galeri.filter(g => g[2] === k);

// Beranda: ringkasan angka dan pintasan
if ($('.hero')) $('.hero').insertAdjacentHTML('afterend', `<div class="angka">${
  [['Proyek', 'projects.html'], ['Sertifikat', 'gallery.html'], ['Kegiatan', 'gallery.html']].map(([k, u]) =>
    `<a href="${u}"><b>${foto(k).length}</b>${k}</a>`).join('')}</div>`);

// Halaman Projects
isi('proyek', foto('Proyek').map(([f, j, , k]) =>
  `<article class="proyek"><a href="${f}" target="_blank"><img src="${f}" alt="${j}"></a><div><h2>${j}</h2><p>${k}</p>
  <a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/${DATA.whatsapp}?text=${encodeURIComponent('Halo, saya ingin bertanya tentang proyek ' + j + '.')}">Tanya proyek ini</a></div></article>`).join(''));

// Halaman CV
if ($('#cv')) {
  const daftar = (judul, d) => `<h2>${judul}</h2>` + d.map(([t, j, k]) => `<p><b>${j}</b> (${t})<br>${k}</p>`).join('');
  isi('cv', `<header class="cv-kepala"><img src="img/foto.jpeg" alt="${DATA.nama}"><div><h2>${DATA.nama}</h2>
    <p>${DATA.email}<br>+${DATA.whatsapp}<br>${DATA.alamat}</p></div></header><p>${DATA.ringkas}</p>`
    + daftar('Pendidikan', DATA.pendidikan) + daftar('Pengalaman', DATA.pengalaman) + daftar('Sertifikat dan prestasi', DATA.sertifikat)
    + `<h2>Keahlian</h2><p>${Object.entries(DATA.keahlian).map(([k, v]) => `${k} ${v}%`).join(', ')}</p>`);
  $('#cetak').onclick = () => print();
}

// Footer: tautan cepat
$('footer').insertAdjacentHTML('afterbegin', `<p><a href="https://wa.me/${DATA.whatsapp}">WhatsApp</a><a href="https://instagram.com/${DATA.instagram}">Instagram</a><a href="${DATA.github}">GitHub</a><a href="mailto:${DATA.email}">Email</a></p>`);
