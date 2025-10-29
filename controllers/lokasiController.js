const db = require('../models/database');
const { v4: uuidv4 } = require('uuid');
const syncService = require('../services/syncService');

class LokasiController {
    // Existing methods...
    async addLokasi(req, res) {
        try {
            const { provinsi, kota, kecamatan, desa, kodePos } = req.body;
            const id = uuidv4();

            const query = `
        INSERT INTO lokasi (id, provinsi, kota, kecamatan, desa, kodePos) 
        VALUES (?, ?, ?, ?, ?, ?)
      `;

            await db.execute(query, [id, provinsi, kota, kecamatan, desa, kodePos]);

            res.json({
                sukses: true,
                message: 'Lokasi berhasil ditambahkan',
                data: { id, provinsi, kota, kecamatan, desa, kodePos }
            });
        } catch (error) {
            res.status(500).json({
                sukses: false,
                message: 'Error menambahkan lokasi',
                error: error.message
            });
        }
    }

    async getDesa(req, res) {
        try {
            const { provinsi, kota, kecamatan } = req.query;

            const query = `
        SELECT desa, kodePos, id 
        FROM lokasi 
        WHERE provinsi = ? AND kota = ? AND kecamatan = ?
      `;

            const [rows] = await db.execute(query, [provinsi, kota, kecamatan]);

            res.json({
                sukses: true,
                data: rows
            });
        } catch (error) {
            res.status(500).json({
                sukses: false,
                message: 'Error mengambil data desa',
                error: error.message
            });
        }
    }

    // Sync all data
    async startSync(req, res) {
        try {
            // Set timeout lebih lama karena proses bisa memakan waktu
            req.setTimeout(3600000); // 1 hour

            const result = await syncService.syncAllData();
            res.json(result);
        } catch (error) {
            res.status(500).json({
                success: false,
                message: 'Error sinkronisasi',
                error: error.message
            });
        }
    }

    // Sync by province
    async syncByProvince(req, res) {
        try {
            const { provinceId } = req.params;

            req.setTimeout(600000); // 10 minutes

            const result = await syncService.syncByProvince(provinceId);
            res.json(result);
        } catch (error) {
            res.status(500).json({
                success: false,
                message: 'Error sinkronisasi provinsi',
                error: error.message
            });
        }
    }

    async clearData(req, res) {
        try {
            const result = await syncService.clearAllData();
            res.json(result);
        } catch (error) {
            res.status(500).json({
                success: false,
                message: 'Error menghapus data',
                error: error.message
            });
        }
    }

    async getSyncStatus(req, res) {
        try {
            const [total] = await db.execute('SELECT COUNT(*) as total FROM lokasi');
            const [provinces] = await db.execute('SELECT COUNT(DISTINCT provinsi) as total FROM lokasi');
            const [cities] = await db.execute('SELECT COUNT(DISTINCT CONCAT(provinsi, kota)) as total FROM lokasi');
            const [districts] = await db.execute('SELECT COUNT(DISTINCT CONCAT(provinsi, kota, kecamatan)) as total FROM lokasi');

            res.json({
                success: true,
                data: {
                    totalRecords: total[0].total,
                    totalProvinsi: provinces[0].total,
                    totalKota: cities[0].total,
                    totalKecamatan: districts[0].total,
                    totalDesa: total[0].total
                },
                message: `Database memiliki ${total[0].total} record lokasi`
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: 'Error cek status',
                error: error.message
            });
        }
    }

    // Get list provinsi
    async getProvinsi(req, res) {
        try {
            const query = 'SELECT DISTINCT provinsi FROM lokasi ORDER BY provinsi';
            const [rows] = await db.execute(query);

            res.json({
                sukses: true,
                data: rows
            });
        } catch (error) {
            res.status(500).json({
                sukses: false,
                message: 'Error mengambil data provinsi',
                error: error.message
            });
        }
    }

    // Get kota by provinsi
    async getKota(req, res) {
        try {
            const { provinsi } = req.query;

            const query = 'SELECT DISTINCT kota FROM lokasi WHERE provinsi = ? ORDER BY kota';
            const [rows] = await db.execute(query, [provinsi]);

            res.json({
                sukses: true,
                data: rows
            });
        } catch (error) {
            res.status(500).json({
                sukses: false,
                message: 'Error mengambil data kota',
                error: error.message
            });
        }
    }

    // Get kecamatan by provinsi & kota
    async getKecamatan(req, res) {
        try {
            const { provinsi, kota } = req.query;

            const query = 'SELECT DISTINCT kecamatan FROM lokasi WHERE provinsi = ? AND kota = ? ORDER BY kecamatan';
            const [rows] = await db.execute(query, [provinsi, kota]);

            res.json({
                sukses: true,
                data: rows
            });
        } catch (error) {
            res.status(500).json({
                sukses: false,
                message: 'Error mengambil data kecamatan',
                error: error.message
            });
        }
    }
}

module.exports = new LokasiController();
