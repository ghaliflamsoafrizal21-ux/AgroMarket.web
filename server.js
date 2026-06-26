const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname));

// Koneksi Database
const db = new sqlite3.Database('./marketplace_v2.db', (err) => {
    if (err) console.error(err.message);
    console.log('Database Marketplace V2 Siap.');
});

// Inisialisasi Tabel Lengkap
db.serialize(() => {
    // 1. Tabel Produk
    db.run(`CREATE TABLE IF NOT EXISTS produk (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nama TEXT, harga INTEGER, deskripsi TEXT, gambar TEXT, kategori TEXT
    )`);

    // 2. Tabel Pesanan / Transaksi (Untuk Monitoring)
    db.run(`CREATE TABLE IF NOT EXISTS pesanan (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        produk_nama TEXT, harga INTEGER, jumlah INTEGER, 
        total INTEGER, metode_bayar TEXT, status TEXT, tanggal DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Isi data sampel produk jika kosong
    db.get("SELECT COUNT(*) as count FROM produk", [], (err, row) => {
        if (row.count === 0) {
            const ins = 'INSERT INTO produk (nama, harga, deskripsi, gambar, kategori) VALUES (?, ?, ?, ?, ?)';
            db.run(ins, ['Pupuk Organik Super', 45000, 'Pupuk berkualitas tinggi untuk menyuburkan tanaman.', 'https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?w=400', 'Pertanian']);
            db.run(ins, ['Bibit Padi Unggul', 85000, 'Bibit padi tahan hama dengan hasil panen melimpah.', 'https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?w=400', 'Benih']);
            db.run(ins, ['Alat Semprot Elektrik', 350000, 'Alat semprot otomatis dengan baterai tahan lama.', 'https://images.unsplash.com/photo-1589156280159-27698a70f29e?w=400', 'Alat']);
        }
    });
});

// API Produk
app.get('/api/produk', (req, res) => {
    db.all("SELECT * FROM produk", [], (err, rows) => res.json(rows));
});

app.post('/api/produk', (req, res) => {
    const { nama, harga, deskripsi, gambar, kategori } = req.body;
    db.run(`INSERT INTO produk (nama, harga, deskripsi, gambar, kategori) VALUES (?, ?, ?, ?, ?)`,
        [nama, harga, deskripsi, gambar || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=400', kategori],
        () => res.json({ success: true })
    );
});

// API Transaksi / Checkout
app.post('/api/checkout', (req, res) => {
    const { keranjang, metode_bayar } = req.body;
    const stmt = db.prepare(`INSERT INTO pesanan (produk_nama, harga, jumlah, total, metode_bayar, status) VALUES (?, ?, ?, ?, ?, 'Lunas')`);
    
    keranjang.forEach(item => {
        const total = item.harga * item.jumlah;
        stmt.run(item.nama, item.harga, item.jumlah, total, metode_bayar);
    });
    stmt.finalize();
    res.json({ success: true });
});

// API Monitoring untuk Penjual / Admin
app.get('/api/monitoring', (req, res) => {
    db.all("SELECT * FROM pesanan ORDER BY tanggal DESC", [], (err, rows) => {
        if (err) return res.status(500).json(err);
        res.json(rows);
    });
});

app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`));