const API = '/api/items';

let items = [];
let currentFilter = '';
let editId = null;

// Parol yalnız bu tab açıq olanda saxlanılır, tab bağlananda silinir
let password = sessionStorage.getItem('tapdim_admin') || '';

const $ = (id) => document.getElementById(id);
const editDialog = $('editDialog');

const CATEGORIES = {
  electronics: 'Elektronika',
  documents: 'Sənəd və kart',
  keys: 'Açar',
  clothes: 'Geyim və aksesuar',
  bags: 'Çanta',
  books: 'Kitab və dəftər',
  other: 'Digər',
};
for (const [value, name] of Object.entries(CATEGORIES)) $('category').add(new Option(name, value));

// Dəyişmək pəncərəsindəki sahələr
const FIELDS = ['category', 'title', 'location', 'description', 'contact'];

// Bütün admin sorğuları parolla gedir
function request(url, method, body) {
  return fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Admin-Password': encodeURIComponent(password) },
    body: body ? JSON.stringify(body) : undefined,
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text || '';
  return div.innerHTML;
}

// ---------- Giriş və çıxış ----------
async function login() {
  const res = await request('/api/admin/login', 'POST');
  if (!res.ok) {
    logout();
    $('loginError').textContent = res.status === 401 ? 'Parol səhvdir' : 'Server cavab vermir';
    return;
  }
  sessionStorage.setItem('tapdim_admin', password);
  $('loginForm').classList.add('hidden');
  $('panel').classList.remove('hidden');
  $('logoutBtn').classList.remove('hidden');
  loadItems();
}

function logout() {
  password = '';
  sessionStorage.removeItem('tapdim_admin');
  $('password').value = '';
  $('loginError').textContent = '';
  $('loginForm').classList.remove('hidden');
  $('panel').classList.add('hidden');
  $('logoutBtn').classList.add('hidden');
}

$('loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  password = $('password').value;
  login();
});

// ---------- Siyahı ----------
async function loadItems() {
  const res = await fetch(API);
  if (!res.ok) return alert('Elanlar yüklənmədi');
  items = await res.json();
  showItems();
}

// Qaytarılan elan "itirilib/tapılıb" sayına daxil deyil
function stateOf(item) {
  return item.status === 'returned' ? 'returned' : item.kind;
}

function showItems() {
  const count = (state) => items.filter((i) => stateOf(i) === state).length;
  $('countAll').textContent = items.length;
  $('countLost').textContent = count('lost');
  $('countFound').textContent = count('found');
  $('countReturned').textContent = count('returned');

  const search = $('search').value.toLowerCase();
  const filtered = items.filter((item) => {
    if (currentFilter && stateOf(item) !== currentFilter) return false;
    return `${item.title} ${item.location || ''} ${item.contact}`.toLowerCase().includes(search);
  });

  if (filtered.length === 0) {
    $('rows').innerHTML = '<tr><td colspan="7" class="empty">Elan yoxdur</td></tr>';
    return;
  }

  const names = { lost: 'İtirilib', found: 'Tapılıb', returned: 'Qaytarılıb' };
  $('rows').innerHTML = filtered.map((item) => {
    const state = stateOf(item);
    const picture = item.image ? `<img src="${item.image}" alt="">` : (item.kind === 'lost' ? '🔎' : '📦');
    return `
      <tr>
        <td><div class="thumb">${picture}</div></td>
        <td><b>${escapeHtml(item.title)}</b><small>${CATEGORIES[item.category] || 'Digər'}</small><small>${escapeHtml(item.description)}</small></td>
        <td>${escapeHtml(item.location)}</td>
        <td>${escapeHtml(item.contact)}</td>
        <td>${new Date(item.created_at).toLocaleDateString('ru-RU')}</td>
        <td><span class="status ${state}">${names[state]}</span></td>
        <td>
          <div class="actions">
            <button onclick="toggleReturned(${item.id})">${state === 'returned' ? 'Geri al' : 'Qaytarıldı'}</button>
            <button onclick="openEdit(${item.id})">Dəyiş</button>
            <button onclick="deleteItem(${item.id})" class="del">Sil</button>
          </div>
        </td>
      </tr>`;
  }).join('');
}

// ---------- Əməliyyatlar ----------
async function finish(res) {
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    alert(error.error || 'Əməliyyat alınmadı');
  }
  loadItems();
  return res.ok;
}

async function toggleReturned(id) {
  const item = items.find((i) => i.id === id);
  const status = item.status === 'returned' ? 'open' : 'returned';
  finish(await request(`${API}/${id}`, 'PUT', { ...item, status }));
}

async function deleteItem(id) {
  const item = items.find((i) => i.id === id);
  if (!confirm(`"${item.title}" elanı silinsin?`)) return;
  finish(await request(`${API}/${id}`, 'DELETE'));
}

function openEdit(id) {
  const item = items.find((i) => i.id === id);
  editId = id;
  for (const field of FIELDS) $(field).value = item[field] || '';
  editDialog.showModal();
}

$('editForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const item = { ...items.find((i) => i.id === editId) };
  for (const field of FIELDS) item[field] = $(field).value;
  if (await finish(await request(`${API}/${editId}`, 'PUT', item))) editDialog.close();
});

$('search').addEventListener('input', showItems);

document.querySelectorAll('.filter').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    showItems();
  });
});

// Səhifə yenilənəndə yenidən parol soruşmuruq
if (password) login();
