import express, { Request, Response } from 'express';
import cors from 'cors';
import winston from 'winston';

// Configuración de logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/errors.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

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
let failureTimes: number[] = [];
let repairTimes: number[] = [];
let bugLog: { type: string, severity: string, solution: string, status: string }[] = [];

// Simulación de fallo aleatorio (10% de probabilidad)
const simulateFailure = () => Math.random() < 0.1;

// Endpoints con simulación de fallos
app.get('/api/sensor/latest', (req: Request, res: Response) => {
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
  } catch (error) {
    bugLog.push({ type: 'API Error', severity: 'Critical', solution: 'Retry request', status: 'Pending' });
    res.status(500).json({ error: 'Internal Server Error' });
    const repairTime = Date.now() - startTime;
    repairTimes.push(repairTime);
    logger.info('Repair completed', { repairTime });
  }
});

app.get('/api/sensor/ultrasonic/latest', (req: Request, res: Response) => {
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
  } catch (error) {
    bugLog.push({ type: 'API Error', severity: 'Critical', solution: 'Retry request', status: 'Pending' });
    res.status(500).json({ error: 'Internal Server Error' });
    const repairTime = Date.now() - startTime;
    repairTimes.push(repairTime);
    logger.info('Repair completed', { repairTime });
  }
});

// Endpoint para obtener métricas (MTBF, MTTR, bugs)
app.get('/api/metrics', (req: Request, res: Response) => {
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