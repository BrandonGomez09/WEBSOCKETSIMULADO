"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const winston_1 = __importDefault(require("winston"));
// Configuración de logger
const logger = winston_1.default.createLogger({
    level: 'info',
    format: winston_1.default.format.combine(winston_1.default.format.timestamp(), winston_1.default.format.json()),
    transports: [
        new winston_1.default.transports.File({ filename: 'logs/errors.log', level: 'error' }),
        new winston_1.default.transports.File({ filename: 'logs/combined.log' })
    ]
});
const app = (0, express_1.default)();
app.use((0, cors_1.default)({ origin: 'http://localhost:5173' }));
app.use(express_1.default.json());
// Simulación de datos de sensores
const generateSensorData = () => ({
    temperature: Math.floor(Math.random() * (30 - 20 + 1)) + 20, // 20-30°C
    humidity: Math.floor(Math.random() * (80 - 40 + 1)) + 40 // 40-80%
});
const generateUltrasonicData = () => ({
    distance: Math.floor(Math.random() * (200 - 50 + 1)) + 50, // 50-200 cm
    motionDetected: Math.random() > 0.5 // true/false
});
// Registro de fallos para MTBF/MTTR
let failureTimes = [];
let repairTimes = [];
let bugLog = [];
// Simulación de fallo aleatorio (10% de probabilidad)
const simulateFailure = () => Math.random() < 0.1;
// Endpoints con simulación de fallos
app.get('/api/sensor/latest', (req, res) => {
    const startTime = Date.now();
    try {
        if (simulateFailure()) {
            logger.error('Simulated API failure for /api/sensor/latest');
            failureTimes.push(startTime);
            throw new Error('Simulated server error');
        }
        const data = generateSensorData();
        logger.info('Sensor data retrieved', { data });
        res.json(data);
    }
    catch (error) {
        bugLog.push({ type: 'API Error', severity: 'Critical', solution: 'Retry request', status: 'Pending' });
        res.status(500).json({ error: 'Internal Server Error' });
        const repairTime = Date.now() - startTime;
        repairTimes.push(repairTime);
        logger.info('Repair completed', { repairTime });
    }
});
app.get('/api/sensor/ultrasonic/latest', (req, res) => {
    const startTime = Date.now();
    try {
        if (simulateFailure()) {
            logger.error('Simulated API failure for /api/sensor/ultrasonic/latest');
            failureTimes.push(startTime);
            throw new Error('Simulated server error');
        }
        const data = generateUltrasonicData();
        logger.info('Ultrasonic data retrieved', { data });
        res.json(data);
    }
    catch (error) {
        bugLog.push({ type: 'API Error', severity: 'Critical', solution: 'Retry request', status: 'Pending' });
        res.status(500).json({ error: 'Internal Server Error' });
        const repairTime = Date.now() - startTime;
        repairTimes.push(repairTime);
        logger.info('Repair completed', { repairTime });
    }
});
// Endpoint para obtener métricas (MTBF, MTTR, bugs)
app.get('/api/metrics', (req, res) => {
    const mtbf = failureTimes.length > 0 ? failureTimes.reduce((a, b) => a + b, 0) / failureTimes.length / 1000 : 0; // en segundos
    const mttr = repairTimes.length > 0 ? repairTimes.reduce((a, b) => a + b, 0) / repairTimes.length / 1000 : 0; // en segundos
    res.json({
        mtbf,
        mttr,
        bugLog
    });
});
app.listen(5000, () => {
    logger.info('Server running on port 5000');
});
// Simulación de ataque controlado (prueba de carga)
setInterval(() => {
    if (Math.random() < 0.05) { // 5% de probabilidad de simular ataque
        logger.warn('Simulating high load attack');
        for (let i = 0; i < 100; i++) {
            // Simular múltiples solicitudes
            generateSensorData();
            generateUltrasonicData();
        }
        bugLog.push({ type: 'High Load', severity: 'Medium', solution: 'Increase server capacity', status: 'Pending' });
    }
}, 10000); // Cada 10 segundos
