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
}

function checkItem(body) {
  if (body.kind !== 'lost' && body.kind !== 'found') return 'Növ seçilməyib';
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

// Hamısına bax
app.get('/api/items', async (req, res) => {
  const result = await pool.query('SELECT * FROM items ORDER BY id DESC');
  res.json(result.rows);
});

// Birinə bax
app.get('/api/items/:id', async (req, res) => {
  const result = await pool.query('SELECT * FROM items WHERE id = $1', [req.params.id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Tapılmadı' });
  res.json(result.rows[0]);
});

// Əlavə et
app.post('/api/items', async (req, res) => {
  const error = checkItem(req.body);
  if (error) return res.status(400).json({ error });

  const { kind, title, description, location, contact, image } = req.body;
  const result = await pool.query(
    `INSERT INTO items (kind, title, description, location, contact, image)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [kind, title, description, location, contact, image],
  );
  res.status(201).json(result.rows[0]);
});

// Dəyiş
app.put('/api/items/:id', async (req, res) => {
  const error = checkItem(req.body);
  if (error) return res.status(400).json({ error });

  const { kind, title, description, location, contact, status, image } = req.body;
  const result = await pool.query(
    `UPDATE items SET kind = $1, title = $2, description = $3, location = $4, contact = $5, status = $6, image = $7
     WHERE id = $8 RETURNING *`,
    [kind, title, description, location, contact, status || 'open', image, req.params.id],
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Tapılmadı' });
  res.json(result.rows[0]);
});

// Sil
app.delete('/api/items/:id', async (req, res) => {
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
