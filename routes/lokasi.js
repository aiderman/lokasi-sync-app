const express = require('express');
const router = express.Router();
const lokasiController = require('../controllers/lokasiController');

// Existing endpoints
router.post('/', lokasiController.addLokasi);
router.get('/levels/desa', lokasiController.getDesa);

// New hierarchical endpoints
router.get('/levels/provinsi', lokasiController.getProvinsi);
router.get('/levels/kota', lokasiController.getKota);
router.get('/levels/kecamatan', lokasiController.getKecamatan);

// Sync endpoints
router.post('/sync/start', lokasiController.startSync);
router.post('/sync/province/:provinceId', lokasiController.syncByProvince);
router.delete('/sync/clear', lokasiController.clearData);
router.get('/sync/status', lokasiController.getSyncStatus);

module.exports = router;
