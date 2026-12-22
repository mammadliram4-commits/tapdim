# Tapdım

Universitet üçün itirilmiş və tapılmış əşyalar saytı. Bir şey itirən və ya tapan tələbə elan yerləşdirir, sahibi onu tapır.

**Sayt:** https://tapdim.dpdns.org

## Nə edə bilir
- Elan əlavə etmək ("itirmişəm" və ya "tapmışam"), kateqoriya seçmək, şəkil qoymaq
- Elanlara baxmaq: axtarış, növ və kateqoriya filtri, sıralama, qaytarılanları gizlətmək
- Elanın ətraflı pəncərəsi və hər elanın öz linki (`/#elan-5`)
- Statistika: neçə elan itirilib, tapılıb, sahibinə qaytarılıb
- Öz elanını dəyişmək, "qaytarıldı" kimi qeyd etmək, silmək
- Admin paneli (`/admin.html`): parolla girib bütün elanları idarə etmək

## Nə ilə yazılıb
| Hissə | Texnologiya |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Web server | Nginx |
| Backend | Node.js + Express |
| Baza | PostgreSQL |
| Konteyner | Docker, Docker Compose |
| İnternetə çıxış | Cloudflare Tunnel |

## Arxitektura

![Arxitektura](docs/architecture.png)

- **VM1** (192.168.56.10): Docker-də 3 konteyner — `frontend` (Nginx), `backend` (Node.js), `cloudflared`
- **VM2** (192.168.56.20): PostgreSQL
- Nginx `/api/` sorğularını backend-ə ötürür, backend isə VM2-dəki bazaya qoşulur
- İstifadəçi saytı Cloudflare vasitəsilə HTTPS ilə açır

## API
| Metod | Yol | Nə edir |
|---|---|---|
| GET | `/api/items` | Elanlar. Filtrlər: `?kind=lost`, `?category=keys`, `?status=open`, `?search=açar`, `?sort=old` |
| GET | `/api/items/:id` | Bir elan |
| POST | `/api/items` | Yeni elan |
| PUT | `/api/items/:id` | Elanı dəyiş (sahibi və ya admin) |
| DELETE | `/api/items/:id` | Elanı sil (sahibi və ya admin) |
| POST | `/api/admin/login` | Admin parolunu yoxla |
| GET | `/api/stats` | İtirilib, tapılıb və qaytarılıb sayları |
| GET | `/api/health` | Server və baza işləyirmi |

Kateqoriyalar: `electronics`, `documents`, `keys`, `clothes`, `bags`, `books`, `other`.

## Kənar API: QR Server API
Elanın ətraflı pəncərəsində "QR kod" düyməsi var. QR kodu kənar xidmət — **QR Server API** (https://goqr.me/api/) yaradır. Açar və qeydiyyat tələb etmir.

```
GET https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=https://tapdim.dpdns.org/#elan-5
```
Cavab PNG şəklidir. Telefonla skan edəndə həmin elan açılır. Kod `frontend/app.js`-də, `showQr` funksiyasındadır.

Bütün sorğuları Postman-da yoxlamaq üçün `Tapdim API.postman_collection.json` faylını Import edin.

## Necə işə salınır

### VM2 — PostgreSQL
```bash
sudo apt install postgresql
sudo -u postgres psql
```
```sql
CREATE USER tapdim_app WITH PASSWORD 'şifrə';
CREATE DATABASE tapdim OWNER tapdim_app;
```
`/etc/postgresql/16/main/postgresql.conf`:
```
listen_addresses = 'localhost,192.168.56.20'
```
`/etc/postgresql/16/main/pg_hba.conf` (yalnız VM1-ə icazə):
```
host  tapdim  tapdim_app  192.168.56.10/32  scram-sha-256
```
```bash
sudo systemctl restart postgresql
sudo ufw allow OpenSSH
sudo ufw allow from 192.168.56.10 to any port 5432
sudo ufw enable
```

### VM1 — sayt
```bash
sudo apt install docker.io docker-compose-v2 git
git clone https://github.com/mammadliram4-commits/tapdim.git
cd tapdim
cp .env.example .env      # DB_PASSWORD, ADMIN_PASSWORD və TUNNEL_TOKEN-i yazın
docker compose up -d --build
```
Yeniləmək üçün: `git pull && docker compose up -d --build`

Yoxlamaq üçün (VM1-də):
```bash
docker compose ps                        # 3 konteyner işləməlidir
curl http://localhost:8080/api/health    # {"status":"ok"}
```
Nümunə elanlar əlavə etmək üçün: `docker compose exec backend node seed.js`

### Cloudflare və DNS
1. Domen Cloudflare-ə əlavə olunur, domenin nameserver-ləri Cloudflare-inkilərlə əvəz olunur.
2. Cloudflare Zero Trust → Networks → Tunnels → yeni tunnel yaradılır, token `.env`-ə yazılır.
3. Tunnel-ə public hostname əlavə olunur: `tapdim.dpdns.org → http://frontend:80`.
4. DNS-də `CNAME` qeydi tunnel-ə yönləndirir (`<tunnel-id>.cfargotunnel.com`). A qeydi istifadə etmirik, çünki VM-in public IP-si yoxdur.

## Qaydalar
- Şifrələr `.env` faylındadır, o Git-ə düşmür (`.gitignore`). Repoda yalnız `.env.example` var.
- Bazaya yalnız VM1 qoşula bilər.
- Elan yaradılanda server gizli açar verir, açar elanı yazan brauzerdə qalır. Elanı yalnız bu açarla və ya admin parolu ilə dəyişmək olur.
- Konteynerlər `restart: always` ilə işləyir — VM restart olanda özləri qalxır.

## Komanda
- Ramilə Məmmədli
- Əfsanə Qarayeva
- Nərgiz Hüseynli
