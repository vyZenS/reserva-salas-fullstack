require('dotenv').config();
const express = require('express');
const cors = require('cors');
const recordatoriosReservas = require('./utils/recordatoriosReservas');

const app = express();
const port = process.env.PORT || 3000;

//Middlewares
app.use(cors());
app.use(express.json());

// --- IMPORTAR RUTAS ---
const authRoutes = require('./routes/auth');
const salasRoutes = require('./routes/salas');
const reservasRoutes = require('./routes/reservas');

// --- USAR RUTAS ---
app.use('/api', authRoutes);
app.use('/api/salas', salasRoutes);
app.use('/api/reservas', reservasRoutes);
app.use('/api/favoritos', require('./routes/favoritos'));
app.use('/api/reportes', require('./routes/reportes'));

// Ruta base
app.get('/', (req, res) => {
    res.send('API funcionando correctamente');
});

app.listen(port, () => {
    console.log(`API corriendo en http://localhost:${port}`);
    recordatoriosReservas();
});