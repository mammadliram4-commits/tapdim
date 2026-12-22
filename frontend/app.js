const API = '/api/items';
const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek'];

// Kateqoriyalar: bazada solda yazılan saxlanılır, saytda sağdakı görünür
const CATEGORIES = {
  electronics: '📱 Elektronika',
  documents: '🪪 Sənəd və kart',
  keys: '🔑 Açar',
  clothes: '🧣 Geyim və aksesuar',
  bags: '🎒 Çanta',
  books: '📚 Kitab və dəftər',
  other: '📦 Digər',
};

let items = [];
let currentKind = '';
let currentImage = null; // seçilmiş şəkil (base64)
let openedId = null;     // ətraflı pəncərədə açıq olan elan

const $ = (id) => document.getElementById(id);
const list = $('list');
const dialog = $('formDialog');
const form = $('itemForm');

// Bu brauzerdə yazılan elanların gizli açarları: { elanın id-si: açar }
const myKeys = JSON.parse(localStorage.getItem('tapdim_keys') || '{}');

function saveKeys() {
  localStorage.setItem('tapdim_keys', JSON.stringify(myKeys));
}

// Kateqoriya siyahılarını doldururuq (filtr və forma)
for (const [value, name] of Object.entries(CATEGORIES)) {
  $('category').add(new Option(name, value));
  $('formCategory').add(new Option(name, value));
}

// Elanları backend-dən yüklə. Filtrlər ünvana yazılır: /api/items?kind=lost&category=keys
async function loadItems() {
  const params = new URLSearchParams();
  if (currentKind) params.set('kind', currentKind);
  if ($('category').value) params.set('category', $('category').value);
  if ($('hideReturned').checked) params.set('status', 'open');
  if ($('search').value.trim()) params.set('search', $('search').value.trim());
  params.set('sort', $('sort').value);

  const res = await fetch(`${API}?${params}`);
  if (!res.ok) {
    list.innerHTML = '<p class="empty">Elanlar yüklənmədi, bir az sonra yenidən yoxla</p>';
    return;
  }
  items = await res.json();
  showItems();
}

// Yuxarıdakı rəqəmlər
async function loadStats() {
  const res = await fetch('/api/stats');
  if (!res.ok) return;
  const stats = await res.json();
  $('statLost').textContent = stats.lost;
  $('statFound').textContent = stats.found;
  $('statReturned').textContent = stats.returned;
}

function formatDate(value) {
  const date = new Date(value);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

// Elanları kart şəklində göstər
function showItems() {
  $('count').textContent = items.length > 0 ? `${items.length} elan tapıldı` : '';

  if (items.length === 0) {
    list.innerHTML = '<p class="empty">Heç nə tapılmadı 🤷</p>';
    return;
  }

  list.innerHTML = items.map((item) => {
    const returned = item.status === 'returned';
    let badge = item.kind === 'lost' ? 'İtirilib' : 'Tapılıb';
    if (returned) badge = '✓ Qaytarılıb';

    const picture = item.image
      ? `<img src="${item.image}" alt="">`
      : (item.kind === 'lost' ? '🔎' : '📦');

    return `
      <div class="item ${item.kind} ${returned ? 'returned' : ''}" onclick="openDetails(${item.id})">
        <div class="item-img">
          ${picture}
          <span class="badge">${badge}</span>
        </div>
        <div class="item-body">
          <span class="tag">${CATEGORIES[item.category] || CATEGORIES.other}</span>
          <h3>${escapeHtml(item.title)}</h3>
          ${item.description ? `<p class="desc">${escapeHtml(item.description)}</p>` : ''}
          ${item.location ? `<p>📍 ${escapeHtml(item.location)}</p>` : ''}
          <p>📞 ${escapeHtml(item.contact)}</p>
          <p>🗓 ${formatDate(item.created_at)}</p>
          ${myKeys[item.id] ? `
          <div class="actions" onclick="event.stopPropagation()">
            <button onclick="toggleReturned(${item.id})">${returned ? '↩ Geri al' : '✓ Qaytarıldı'}</button>
            <button onclick="openForm(${item.id})">✏️ Dəyiş</button>
            <button onclick="deleteItem(${item.id})" class="del">🗑</button>
          </div>` : ''}
        </div>
      </div>`;
  }).join('');
}

// İstifadəçinin yazdığı mətn HTML kimi işləməsin deyə
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ---------- Ətraflı pəncərə ----------
// Bir elanı backend-dən ayrıca alırıq: GET /api/items/5
async function openDetails(id) {
  const res = await fetch(`${API}/${id}`);
  if (!res.ok) {
    alert('Bu elan tapılmadı, bəlkə silinib');
    history.replaceState(null, '', location.pathname);
    return;
  }
  const item = await res.json();
  openedId = item.id;

  const returned = item.status === 'returned';
  let state = item.kind === 'lost' ? 'İtirilib' : 'Tapılıb';
  if (returned) state = 'Sahibinə qaytarılıb';

  $('detailImg').innerHTML = item.image
    ? `<img src="${item.image}" alt="">`
    : (item.kind === 'lost' ? '🔎' : '📦');
  $('detailTag').textContent = `${state} · ${CATEGORIES[item.category] || CATEGORIES.other}`;
  $('detailTitle').textContent = item.title;
  $('detailDesc').textContent = item.description || '';
  $('detailLocation').textContent = item.location ? `📍 ${item.location}` : '';
  $('detailContact').textContent = `📞 ${item.contact}`;
  const date = new Date(item.created_at);
  $('detailDate').textContent = `🗓 ${formatDate(item.created_at)}, ${date.toTimeString().slice(0, 5)}`;
  $('copyBtn').textContent = '🔗 Linki kopyala';
  $('qrBox').classList.add('hidden');

  // Ünvanın sonuna #elan-5 yazırıq ki, bu link birbaşa həmin elanı açsın
  history.replaceState(null, '', `#elan-${item.id}`);
  if (!$('detailDialog').open) $('detailDialog').showModal();
}

function closeDetails() {
  $('detailDialog').close();
}

// Pəncərə hansı yolla bağlansa da (düymə, Esc), ünvandan #elan-5 silinir
$('detailDialog').addEventListener('close', () => {
  openedId = null;
  history.replaceState(null, '', location.pathname);
});

async function copyLink() {
  const link = `${location.origin}/#elan-${openedId}`;
  try {
    await navigator.clipboard.writeText(link);
    $('copyBtn').textContent = '✓ Kopyalandı';
  } catch {
    prompt('Linki kopyala:', link);
  }
}

// ---------- QR kod (kənar API) ----------
// QR kodu özümüz çəkmirik: kənar xidmətə, QR Server API-yə GET sorğusu göndəririk.
// Ünvan belədir: https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=<link>
// O, linki QR kod şəklinə çevirib qaytarır, biz də şəkli <img>-də göstəririk
const QR_API = 'https://api.qrserver.com/v1/create-qr-code/';

function showQr() {
  const link = `${location.origin}/#elan-${openedId}`;
  const params = new URLSearchParams({ size: '180x180', data: link });
  $('qrText').textContent = 'Telefonun kamerası ilə skan et, elan açılacaq';
  $('qrImg').src = `${QR_API}?${params}`;
  $('qrBox').classList.remove('hidden');
}

// Kənar xidmət cavab verməsə, səhifə xarab olmur, sadəcə yazı çıxır
$('qrImg').addEventListener('error', () => {
  $('qrText').textContent = 'QR kod yüklənmədi, internetə qoşulmanı yoxla';
});

// ---------- Forma ----------
// Formu aç: id varsa — dəyişmək, yoxdursa — yeni elan
function openForm(id) {
  form.reset();
  setImage(null);
  $('itemId').value = '';
  $('formCategory').value = 'other';
  $('formTitle').textContent = 'Yeni elan';
  $('saveBtn').textContent = 'Yerləşdir';

  if (id) {
    const item = items.find((i) => i.id === id);
    $('itemId').value = item.id;
    form.kind.value = item.kind;
    $('formCategory').value = item.category || 'other';
    $('title').value = item.title;
    $('location').value = item.location || '';
    $('description').value = item.description || '';
    $('contact').value = item.contact;
    setImage(item.image);
    $('formTitle').textContent = 'Elanı dəyiş';
    $('saveBtn').textContent = 'Yadda saxla';
  }
  dialog.showModal();
}

function closeForm() {
  dialog.close();
}

function setImage(src) {
  currentImage = src;
  const preview = $('preview');
  preview.src = src || '';
  preview.classList.toggle('hidden', !src);
  $('photoText').classList.toggle('hidden', !!src);
}

// Şəkil seçiləndə onu kiçildirik (max 800px), sonra base64 kimi saxlayırıq
$('photo').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, 800 / img.width);
    const canvas = document.createElement('canvas');
    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    setImage(canvas.toDataURL('image/jpeg', 0.8));
  };
  img.src = URL.createObjectURL(file);
});

// Yadda saxla (əlavə et və ya dəyiş)
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = $('itemId').value;

  const data = {
    kind: form.kind.value,
    category: $('formCategory').value,
    title: $('title').value,
    location: $('location').value,
    description: $('description').value,
    contact: $('contact').value,
    image: currentImage,
  };

  let res;
  if (id) {
    data.status = items.find((i) => i.id == id).status;
    res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-Edit-Key': myKeys[id] },
      body: JSON.stringify(data),
    });
  } else {
    res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  }

  // Xəta olsa forma bağlanmır, yazılanlar itmir
  if (!res.ok) {
    alert('Elan yadda saxlanmadı, yenidən yoxla');
    return;
  }

  // Yeni elanın açarını yadda saxlayırıq ki, sahibi sonra dəyişə bilsin
  if (!id) {
    const created = await res.json();
    myKeys[created.id] = created.edit_key;
    saveKeys();
  }

  closeForm();
  refresh();
});

async function toggleReturned(id) {
  const item = items.find((i) => i.id === id);
  const status = item.status === 'returned' ? 'open' : 'returned';
  const res = await fetch(`${API}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Edit-Key': myKeys[id] },
    body: JSON.stringify({ ...item, status }),
  });
  if (!res.ok) alert('Dəyişiklik yadda saxlanmadı');
  refresh();
}

async function deleteItem(id) {
  if (!confirm('Elanı silmək istəyirsən?')) return;
  const res = await fetch(`${API}/${id}`, { method: 'DELETE', headers: { 'X-Edit-Key': myKeys[id] } });
  if (res.ok) {
    delete myKeys[id];
    saveKeys();
  } else {
    alert('Elan silinmədi');
  }
  refresh();
}

// Elan dəyişəndə həm siyahını, həm rəqəmləri yeniləyirik
function refresh() {
  loadItems();
  loadStats();
}

// ---------- Filtrlər ----------
// Axtarışda hər hərfə sorğu getməsin deyə, yazmağı bitirəndən 0,3 saniyə sonra göndəririk
let searchTimer;
$('search').addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadItems, 300);
});

$('category').addEventListener('change', loadItems);
$('sort').addEventListener('change', loadItems);
$('hideReturned').addEventListener('change', loadItems);

document.querySelectorAll('.filter').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentKind = btn.dataset.kind;
    loadItems();
  });
});

refresh();

// Link #elan-5 ilə açılıbsa, həmin elanı göstəririk
function openFromLink() {
  const linked = location.hash.match(/^#elan-(\d+)$/);
  if (linked) openDetails(Number(linked[1]));
}
window.addEventListener('hashchange', openFromLink); // sayt açıq ikən link yapışdırılanda
openFromLink();
