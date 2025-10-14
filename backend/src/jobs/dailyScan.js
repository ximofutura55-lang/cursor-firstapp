const cron = require('node-cron');
const logger = require('../utils/logger');

function startCronJobs() {
  // Ejecuta todos los días a las 02:00 AM (zona del servidor)
  cron.schedule('0 2 * * *', async () => {
    try {
      logger.info('[CRON] Ejecutando escaneo diario de suscripciones en riesgo');
      // TODO: Agregar lógica para consultar Whop/Stripe y detectar riesgo
    } catch (error) {
      logger.error('[CRON] Error en escaneo diario', error);
    }
  });
}

module.exports = { startCronJobs };
