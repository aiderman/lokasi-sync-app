const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/database');

class SyncService {
    constructor() {
        this.baseUrl = 'https://api-regional-indonesia.vercel.app/api';
        this.batchSize = 100;
        this.totalInserted = 0;
    }

    async syncAllData() {
        console.log('🚀 Memulai sinkronisasi data lokasi Indonesia...');
        this.totalInserted = 0;

        try {
            const provinces = await this.fetchProvinces();
            console.log(`📍 Ditemukan ${provinces.length} provinsi`);

            for (const province of provinces) {
                await this.syncProvinceData(province);
            }

            console.log(`✅ Sinkronisasi selesai! Total ${this.totalInserted} record berhasil dimasukkan`);
            return {
                success: true,
                message: 'Sinkronisasi berhasil',
                totalRecords: this.totalInserted
            };
        } catch (error) {
            console.error('❌ Error sinkronisasi:', error.message);
            console.error('Stack:', error.stack);
            throw error;
        }
    }

    async fetchProvinces() {
        try {
            const response = await axios.get(`${this.baseUrl}/provinces`);
            console.log('Response provinces:', response.data);

            // Handle jika response adalah object dengan property data
            if (response.data && Array.isArray(response.data.data)) {
                return response.data.data;
            }

            // Handle jika response langsung array
            if (Array.isArray(response.data)) {
                return response.data;
            }

            throw new Error('Format response provinces tidak valid');
        } catch (error) {
            console.error('Error fetch provinces:', error.message);
            throw error;
        }
    }

    async fetchCities(provinceId) {
        try {
            const response = await axios.get(`${this.baseUrl}/cities/${provinceId}`);

            // Handle jika response adalah object dengan property data
            if (response.data && Array.isArray(response.data.data)) {
                return response.data.data;
            }

            // Handle jika response langsung array
            if (Array.isArray(response.data)) {
                return response.data;
            }

            return [];
        } catch (error) {
            console.error(`Error fetch cities for province ${provinceId}:`, error.message);
            return [];
        }
    }

    async fetchDistricts(cityId) {
        try {
            const response = await axios.get(`${this.baseUrl}/districts/${cityId}`);

            // Handle jika response adalah object dengan property data
            if (response.data && Array.isArray(response.data.data)) {
                return response.data.data;
            }

            // Handle jika response langsung array
            if (Array.isArray(response.data)) {
                return response.data;
            }

            return [];
        } catch (error) {
            console.error(`Error fetch districts for city ${cityId}:`, error.message);
            return [];
        }
    }

    async fetchVillages(districtId) {
        try {
            const response = await axios.get(`${this.baseUrl}/villages/${districtId}`);

            // Handle jika response adalah object dengan property data
            if (response.data && Array.isArray(response.data.data)) {
                return response.data.data;
            }

            // Handle jika response langsung array
            if (Array.isArray(response.data)) {
                return response.data;
            }

            return [];
        } catch (error) {
            console.error(`Error fetch villages for district ${districtId}:`, error.message);
            return [];
        }
    }

    async syncProvinceData(province) {
        console.log(`\n🏙️  Sinkronisasi provinsi: ${province.name} (ID: ${province.id})`);

        const cities = await this.fetchCities(province.id);
        console.log(`   └─ Ditemukan ${cities.length} kota/kabupaten`);

        for (const city of cities) {
            await this.syncCityData(province, city);
        }
    }

    async syncCityData(province, city) {
        console.log(`   🏘️  Sinkronisasi ${city.name}`);

        const districts = await this.fetchDistricts(city.id);
        console.log(`      └─ Ditemukan ${districts.length} kecamatan`);

        for (const district of districts) {
            await this.syncDistrictData(province, city, district);
        }
    }

    async syncDistrictData(province, city, district) {
        const villages = await this.fetchVillages(district.id);
        console.log(`         └─ ${district.name}: ${villages.length} desa/kelurahan`);

        // Batch insert villages
        if (villages.length > 0) {
            await this.batchInsertVillages(province, city, district, villages);
        }
    }

    async batchInsertVillages(province, city, district, villages) {
        const batches = this.chunkArray(villages, this.batchSize);

        for (const batch of batches) {
            const lokasiData = batch.map(village => [
                uuidv4(),
                province.name,
                city.name,
                district.name,
                village.name,
                this.generateKodePos(province.id, city.id, district.id)
            ]);

            await this.insertBatch(lokasiData);
        }
    }

    generateKodePos(provinceId, cityId, districtId) {
        // Generate kode pos sederhana dari kombinasi ID
        const kodePos = `${String(provinceId).padStart(2, '0')}${String(cityId).slice(-2)}${String(districtId).slice(-1)}`;
        return kodePos.slice(0, 5);
    }

    async insertBatch(data) {
        const query = `
      INSERT IGNORE INTO lokasi (id, provinsi, kota, kecamatan, desa, kode_pos)
      VALUES ?
    `;

        try {
            const [result] = await db.query(query, [data]);
            this.totalInserted += result.affectedRows;
            console.log(`            ✅ Insert ${result.affectedRows} record`);
        } catch (error) {
            console.error('            ❌ Error insert batch:', error.message);
        }
    }

    chunkArray(array, chunkSize) {
        const chunks = [];
        for (let i = 0; i < array.length; i += chunkSize) {
            chunks.push(array.slice(i, i + chunkSize));
        }
        return chunks;
    }

    async clearAllData() {
        try {
            await db.execute('DELETE FROM lokasi');
            console.log('🗑️  Data lokasi berhasil dihapus');
            return { success: true, message: 'Data berhasil dihapus' };
        } catch (error) {
            console.error('❌ Error clear data:', error.message);
            throw error;
        }
    }

    async syncByProvince(provinceId) {
        console.log(`🚀 Memulai sinkronisasi provinsi ID: ${provinceId}`);
        this.totalInserted = 0;

        try {
            const provinces = await this.fetchProvinces();
            const province = provinces.find(p => p.id == provinceId);

            if (!province) {
                throw new Error(`Provinsi dengan ID ${provinceId} tidak ditemukan`);
            }

            await this.syncProvinceData(province);

            console.log(`✅ Sinkronisasi provinsi ${province.name} selesai! Total ${this.totalInserted} record`);
            return {
                success: true,
                message: `Sinkronisasi provinsi ${province.name} berhasil`,
                totalRecords: this.totalInserted
            };
        } catch (error) {
            console.error('❌ Error sinkronisasi:', error.message);
            throw error;
        }
    }
}

module.exports = new SyncService();
