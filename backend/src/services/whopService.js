const axios = require('axios');
const logger = require('../utils/logger');

const WHOP_API_BASE = 'https://api.whop.com/v1';

class WhopService {
  constructor() {
    this.apiKey = process.env.WHOP_API_KEY;
    this.client = axios.create({
      baseURL: WHOP_API_BASE,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });
  }

  /**
   * Obtener todas las suscripciones activas de una compañía
   * @param {string} companyId - ID de la compañía en Whop
   * @returns {Promise<Array>} Array de suscripciones
   */
  async getActiveSubscriptions(companyId) {
    try {
      const response = await this.client.get(`/companies/${companyId}/subscriptions`, {
        params: {
          status: 'active',
          limit: 100 // Ajustar según necesidad
        }
      });
      
      const items = Array.isArray(response?.data?.data) ? response.data.data : [];
      logger.info(`Retrieved ${items.length} active subscriptions from Whop`);
      return items;
    } catch (error) {
      const message = error?.response?.data?.message || error.message;
      logger.error('Error fetching Whop subscriptions:', message);
      throw new Error(`Whop API error: ${message}`);
    }
  }

  /**
   * Obtener detalles de un usuario específico
   * @param {string} userId - ID del usuario en Whop
   * @returns {Promise<Object>} Datos del usuario
   */
  async getUserDetails(userId) {
    try {
      const response = await this.client.get(`/users/${userId}`);
      return response.data;
    } catch (error) {
      const message = error?.response?.data?.message || error.message;
      logger.error(`Error fetching user ${userId} from Whop:`, message);
      throw new Error(`Whop API error: ${message}`);
    }
  }

  /**
   * Verificar el estado de una suscripción específica
   * @param {string} subscriptionId - ID de la suscripción
   * @returns {Promise<Object>} Estado de la suscripción
   */
  async getSubscriptionStatus(subscriptionId) {
    try {
      const response = await this.client.get(`/subscriptions/${subscriptionId}`);
      return response.data;
    } catch (error) {
      const message = error?.response?.data?.message || error.message;
      logger.error(`Error fetching subscription ${subscriptionId}:`, message);
      throw new Error(`Whop API error: ${message}`);
    }
  }
}

module.exports = new WhopService();