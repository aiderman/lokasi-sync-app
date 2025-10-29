const express = require('express');
const cors = require('cors');
require('dotenv').config();

const lokasiRoutes = require('./routes/lokasi');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/lokasi', lokasiRoutes);

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'OK', message: 'Server running' });
});

// app.listen(PORT, () => {
//     console.log(`🚀 Server berjalan di port ${PORT}`);
//     console.log(`📍 Sync endpoint: http://localhost:${PORT}/api/lokasi/sync/start`);
// });
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server berjalan di port ${PORT}`);
    console.log(`📍 Sync endpoint: http://localhost:${PORT}/api/lokasi/sync/start`);
});
