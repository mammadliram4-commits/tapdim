// Sayta nümunə elanlar əlavə edir. İşə salmaq: docker compose exec backend node seed.js
// Təkrar işə salanda eyni elanı ikinci dəfə yazmır, yalnız çatışmayan şəkli əlavə edir
const { Pool } = require('pg');
const IMAGES = require('./images');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// növ, başlıq, təsvir, yer, əlaqə, vəziyyət, neçə gün əvvəl
const ITEMS = [
  ['lost', 'Qara qulaqlıq', 'Simsiz, ağ qutusu ilə birlikdə', 'Kitabxana, 2-ci mərtəbə', 'Kitabxana, növbətçi masası', 'open', 0],
  ['found', 'Göy çətir', 'Avtomatik açılan, sapı taxta', '1-ci korpus, giriş', 'Mühafizə postu, 1-ci korpus', 'open', 1],
  ['lost', 'Riyaziyyat dəftəri', '96 vərəq, göy üzlüklü', '305-ci auditoriya', 'Dekanlıq, 1-ci mərtəbə', 'open', 1],
  ['found', 'USB yaddaş kartı', '32 GB, qara, üstündə ip var', 'Kompüter otağı, 210', 'Laborant otağı, 209', 'open', 2],
  ['lost', 'Gümüşü qol saatı', 'Metal qayışlı, şüşəsində cızıq var', 'İdman zalı', 'İdman zalı, müəllim otağı', 'open', 3],
  ['found', 'Eynək', 'Qara çərçivəli, qabı yoxdur', 'Yeməkxana, pəncərə yanı', 'Yeməkxana, kassa', 'open', 3],
  ['found', 'Boz şərf', 'Yun, uzun', 'Akt zalı, 5-ci sıra', 'Mühafizə postu, 2-ci korpus', 'returned', 4],
  ['lost', 'Laptop adapteri', '65 W, ucu dairəvi', '2-ci korpus, 118', 'Laborant otağı, 209', 'open', 5],
  ['found', 'Qırmızı su qabı', 'Metal, 500 ml', 'Həyət, oturacaqların yanı', 'Mühafizə postu, 1-ci korpus', 'open', 6],
  ['lost', 'Qəhvəyi pul qabı', 'Dəri, içində tələbə bileti var', 'Dayanacaq, əsas giriş', 'Dekanlıq, 1-ci mərtəbə', 'returned', 7],
  ['found', 'Kalkulyator', 'Mühəndis kalkulyatoru, qapağı var', '412-ci auditoriya', 'Dekanlıq, 1-ci mərtəbə', 'open', 8],
  ['lost', 'Qara idman çantası', 'İçində forma və ayaqqabı var', 'İdman zalı, soyunma otağı', 'İdman zalı, müəllim otağı', 'open', 9],
];

async function seed() {
  let added = 0;
  let pictures = 0;
  for (const [kind, title, description, location, contact, status, days] of ITEMS) {
    const exists = await pool.query('SELECT 1 FROM items WHERE title = $1 AND contact = $2', [title, contact]);
    if (exists.rows.length > 0) {
      const updated = await pool.query(
        'UPDATE items SET image = $1 WHERE title = $2 AND contact = $3 AND image IS NULL',
        [IMAGES[title], title, contact],
      );
      pictures += updated.rowCount;
      continue;
    }
    await pool.query(
      `INSERT INTO items (kind, title, description, location, contact, status, image, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW() - $8 * INTERVAL '1 day')`,
      [kind, title, description, location, contact, status, IMAGES[title], days],
    );
    added++;
  }
  console.log(`${added} elan, ${pictures} şəkil əlavə olundu`);
  await pool.end();
}

seed().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
