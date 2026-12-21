const API = '/api/items';
const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek'];

let items = [];
let currentKind = '';
let currentImage = null; // seçilmiş şəkil (base64)

const list = document.getElementById('list');
const dialog = document.getElementById('formDialog');
const form = document.getElementById('itemForm');

// Bu brauzerdə yazılan elanların gizli açarları: { elanın id-si: açar }
const myKeys = JSON.parse(localStorage.getItem('tapdim_keys') || '{}');

function saveKeys() {
  localStorage.setItem('tapdim_keys', JSON.stringify(myKeys));
}

// Elanları backend-dən yüklə
async function loadItems() {
  const res = await fetch(API);
  if (!res.ok) {
    list.innerHTML = '<p class="empty">Elanlar yüklənmədi, bir az sonra yenidən yoxla</p>';
    return;
  }
  items = await res.json();
  showItems();
}

// Elanları kart şəklində göstər (filtr + axtarış)
function showItems() {
  const search = document.getElementById('search').value.toLowerCase();

  const filtered = items.filter((item) => {
    if (currentKind && item.kind !== currentKind) return false;
    const text = (item.title + ' ' + (item.description || '') + ' ' + (item.location || '')).toLowerCase();
    return text.includes(search);
  });

  if (filtered.length === 0) {
    list.innerHTML = '<p class="empty">Heç nə tapılmadı 🤷</p>';
    return;
  }

  list.innerHTML = filtered.map((item) => {
    const returned = item.status === 'returned';
    let badge = item.kind === 'lost' ? 'İtirilib' : 'Tapılıb';
    if (returned) badge = '✓ Qaytarılıb';

    const picture = item.image
      ? `<img src="${item.image}" alt="">`
      : (item.kind === 'lost' ? '🔎' : '📦');

    const date = new Date(item.created_at);

    return `
      <div class="item ${item.kind} ${returned ? 'returned' : ''}">
        <div class="item-img">
          ${picture}
          <span class="badge">${badge}</span>
        </div>
        <div class="item-body">
          <h3>${escapeHtml(item.title)}</h3>
          ${item.description ? `<p class="desc">${escapeHtml(item.description)}</p>` : ''}
          ${item.location ? `<p>📍 ${escapeHtml(item.location)}</p>` : ''}
          <p>📞 ${escapeHtml(item.contact)}</p>
          <p>🗓 ${date.getDate()} ${MONTHS[date.getMonth()]}</p>
          ${myKeys[item.id] ? `
          <div class="actions">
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

// Formu aç: id varsa — dəyişmək, yoxdursa — yeni elan
function openForm(id) {
  form.reset();
  setImage(null);
  document.getElementById('itemId').value = '';
  document.getElementById('formTitle').textContent = 'Yeni elan';
  document.getElementById('saveBtn').textContent = 'Yerləşdir';

  if (id) {
    const item = items.find((i) => i.id === id);
    document.getElementById('itemId').value = item.id;
    form.kind.value = item.kind;
    document.getElementById('title').value = item.title;
    document.getElementById('location').value = item.location || '';
    document.getElementById('description').value = item.description || '';
    document.getElementById('contact').value = item.contact;
    setImage(item.image);
    document.getElementById('formTitle').textContent = 'Elanı dəyiş';
    document.getElementById('saveBtn').textContent = 'Yadda saxla';
  }
  dialog.showModal();
}

function closeForm() {
  dialog.close();
}

function setImage(src) {
  currentImage = src;
  const preview = document.getElementById('preview');
  preview.src = src || '';
  preview.classList.toggle('hidden', !src);
  document.getElementById('photoText').classList.toggle('hidden', !!src);
}

// Şəkil seçiləndə onu kiçildirik (max 800px), sonra base64 kimi saxlayırıq
document.getElementById('photo').addEventListener('change', (e) => {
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
  const id = document.getElementById('itemId').value;

  const data = {
    kind: form.kind.value,
    title: document.getElementById('title').value,
    location: document.getElementById('location').value,
    description: document.getElementById('description').value,
    contact: document.getElementById('contact').value,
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
  loadItems();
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
  loadItems();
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
  loadItems();
}

document.getElementById('search').addEventListener('input', showItems);

document.querySelectorAll('.filter').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentKind = btn.dataset.kind;
    showItems();
  });
});

loadItems();
