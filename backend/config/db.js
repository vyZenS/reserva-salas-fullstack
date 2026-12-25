const mysql = require('mysql2/promise')
require('dotenv').config(); // Cargar variables del .env

// Validación simple de la contraseña en el .env
if (!process.env.DB_PASS) {
    console.warn('No se ha definido DB_PASS en el .env');
}

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Probar la conexión
(async () => {
    try {
        const connection = await db.getConnection();
        console.log('✅ Conectado exitosamente a la base de datos MySQL');
        connection.release();
    } catch (error) {
        console.error('❌ Error conectando a MySQL:', error);
    }
})();



module.exports = db;