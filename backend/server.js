const crypto = require('crypto');
const express = require('express');
const { Pool } = require('pg');

const app = express();
app.use(express.json({ limit: '5mb' })); // şəkil də JSON ilə gəlir

// Baza VM2-dədir. Bağlantı məlumatları .env faylından gəlir
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// edit_key burada yoxdur ki, elanın gizli açarı heç kimə göndərilməsin
const COLUMNS = 'id, kind, category, title, description, location, contact, status, image, created_at';

// Elan kateqoriyaları (adları frontend-də yazılıb)
const CATEGORIES = ['electronics', 'documents', 'keys', 'clothes', 'bags', 'books', 'other'];

async function createTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS items (
      id          SERIAL PRIMARY KEY,
      kind        VARCHAR(10)  NOT NULL,              -- 'lost' (itirilib) və ya 'found' (tapılıb)
      title       VARCHAR(100) NOT NULL,
      description TEXT,
      location    VARCHAR(100),
      contact     VARCHAR(100) NOT NULL,
      status      VARCHAR(10)  NOT NULL DEFAULT 'open', -- 'open' və ya 'returned'
      image       TEXT,                               -- şəkil (base64 formatında)
      created_at  TIMESTAMP DEFAULT NOW()
    )
  `);
  // Elanın sahibini tanımaq üçün gizli açar. Köhnə elanlarda boş qalır, onları yalnız admin dəyişir
  await pool.query('ALTER TABLE items ADD COLUMN IF NOT EXISTS edit_key VARCHAR(64)');
  // Kateqoriya sonradan əlavə olundu. Köhnə elanlar "Digər" olur
  await pool.query("ALTER TABLE items ADD COLUMN IF NOT EXISTS category VARCHAR(20) NOT NULL DEFAULT 'other'");
}

// Admin parolu .env faylındadır. Parol qoyulmayıbsa, admin girişi bağlıdır
function isAdmin(req) {
  const password = process.env.ADMIN_PASSWORD;
  return Boolean(password) && req.get('X-Admin-Password') === encodeURIComponent(password);
}

// Elanı yalnız sahibi (gizli açarla) və ya admin dəyişə bilər
async function canChange(req, res, next) {
  if (isAdmin(req)) return next();

  const result = await pool.query('SELECT edit_key FROM items WHERE id = $1', [req.params.id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Tapılmadı' });

  const key = req.get('X-Edit-Key');
  if (!key || key !== result.rows[0].edit_key) {
    return res.status(403).json({ error: 'Bu elanı yalnız sahibi və ya admin dəyişə bilər' });
  }
  next();
}

function checkItem(body) {
  if (body.kind !== 'lost' && body.kind !== 'found') return 'Növ seçilməyib';
  if (body.category && !CATEGORIES.includes(body.category)) return 'Kateqoriya düzgün deyil';
  if (!body.title || !body.title.trim()) return 'Başlıq boşdur';
  if (!body.contact || !body.contact.trim()) return 'Əlaqə boşdur';
  // Yalnız base64 şəkil qəbul edirik ki, şəkil yerinə HTML/JS kodu göndərilməsin
  if (body.image && !/^data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+$/.test(body.image)) return 'Şəkil düzgün deyil';
  return null;
}

// id rəqəm deyilsə, bazaya sorğu göndərmədən 404 qaytarırıq
app.param('id', (req, res, next, id) => {
  if (!/^\d{1,9}$/.test(id)) return res.status(404).json({ error: 'Tapılmadı' });
  next();
});

// Admin girişi: parol səhvdirsə, cavabı 1 saniyə gecikdiririk
app.post('/api/admin/login', async (req, res) => {
  if (isAdmin(req)) return res.status(204).end();
  await new Promise((resolve) => setTimeout(resolve, 1000));
  res.status(401).json({ error: 'Parol səhvdir' });
});

// Hamısına bax. Filtrlər ünvanda gəlir, məsələn: /api/items?kind=lost&category=keys&search=açar
app.get('/api/items', async (req, res) => {
  const { kind, category, status, search, sort } = req.query;
  const conditions = [];
  const values = [];

  if (kind === 'lost' || kind === 'found') {
    values.push(kind);
    conditions.push(`kind = $${values.length}`);
  }
  if (CATEGORIES.includes(category)) {
    values.push(category);
    conditions.push(`category = $${values.length}`);
  }
  if (status === 'open' || status === 'returned') {
    values.push(status);
    conditions.push(`status = $${values.length}`);
  }
  if (search && search.trim()) {
    values.push(`%${search.trim()}%`);
    conditions.push(`(title ILIKE $${values.length} OR description ILIKE $${values.length} OR location ILIKE $${values.length})`);
  }

  const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
  const order = sort === 'old' ? 'ASC' : 'DESC'; // ?sort=old — əvvəl köhnələr
  const result = await pool.query(
    `SELECT ${COLUMNS} FROM items ${where} ORDER BY created_at ${order}, id ${order}`,
    values,
  );
  res.json(result.rows);
});

// Saytın yuxarısındakı rəqəmlər
app.get('/api/stats', async (req, res) => {
  const result = await pool.query(`
    SELECT
      COUNT(*) FILTER (WHERE status = 'open' AND kind = 'lost')::int  AS lost,
      COUNT(*) FILTER (WHERE status = 'open' AND kind = 'found')::int AS found,
      COUNT(*) FILTER (WHERE status = 'returned')::int                AS returned
    FROM items
  `);
  res.json(result.rows[0]);
});

// Birinə bax
app.get('/api/items/:id', async (req, res) => {
  const result = await pool.query(`SELECT ${COLUMNS} FROM items WHERE id = $1`, [req.params.id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Tapılmadı' });
  res.json(result.rows[0]);
});

// Əlavə et
app.post('/api/items', async (req, res) => {
  const error = checkItem(req.body);
  if (error) return res.status(400).json({ error });

  const { kind, category, title, description, location, contact, image } = req.body;
  const editKey = crypto.randomBytes(16).toString('hex');
  const result = await pool.query(
    `INSERT INTO items (kind, category, title, description, location, contact, image, edit_key)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING ${COLUMNS}`,
    [kind, category || 'other', title, description, location, contact, image, editKey],
  );
  // Açarı yalnız elanı yaradan brauzer bir dəfə görür
  res.status(201).json({ ...result.rows[0], edit_key: editKey });
});

// Dəyiş
app.put('/api/items/:id', canChange, async (req, res) => {
  const error = checkItem(req.body);
  if (error) return res.status(400).json({ error });

  const { kind, category, title, description, location, contact, status, image } = req.body;
  const result = await pool.query(
    `UPDATE items SET kind = $1, category = $2, title = $3, description = $4, location = $5, contact = $6,
       status = $7, image = $8
     WHERE id = $9 RETURNING ${COLUMNS}`,
    [kind, category || 'other', title, description, location, contact, status || 'open', image, req.params.id],
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Tapılmadı' });
  res.json(result.rows[0]);
});

// Sil
app.delete('/api/items/:id', canChange, async (req, res) => {
  const result = await pool.query('DELETE FROM items WHERE id = $1', [req.params.id]);
  if (result.rowCount === 0) return res.status(404).json({ error: 'Tapılmadı' });
  res.status(204).end();
});

// Bazanın işlədiyini yoxlamaq üçün
app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
});

// Xəta olanda server dayanmasın, sadəcə 500 qaytarsın
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ error: 'Serverdə xəta' });
});

// VM2 gec açılarsa, bazanı bir neçə dəfə gözləyirik
async function start() {
  for (let i = 1; i <= 10; i++) {
    try {
      await createTable();
      console.log('Bazaya qoşuldu');
      app.listen(3000, () => console.log('Backend 3000 portunda işləyir'));
      return;
    } catch (err) {
      console.log(`Baza hazır deyil (${i}/10): ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
  process.exit(1); // Docker konteyneri yenidən başladacaq
}

start();
