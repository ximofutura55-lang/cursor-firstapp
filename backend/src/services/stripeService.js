const Stripe = require('stripe');
const logger = require('../utils/logger');

class StripeService {
  constructor() {
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }

  /**
   * Obtener método de pago de una suscripción
   * @param {string} subscriptionId - ID de suscripción en Stripe
   * @returns {Promise<Object>} Información del método de pago
   */
  async getPaymentMethod(subscriptionId) {
    try {
      const subscription = await this.stripe.subscriptions.retrieve(subscriptionId);
      const paymentMethodId = subscription.default_payment_method;
      
      if (!paymentMethodId) {
        return null;
      }

      const paymentMethod = await this.stripe.paymentMethods.retrieve(paymentMethodId);
      
      return {
        id: paymentMethod.id,
        type: paymentMethod.type,
        card: paymentMethod.card ? {
          lastFour: paymentMethod.card.last4,
          expMonth: paymentMethod.card.exp_month,
          expYear: paymentMethod.card.exp_year,
          brand: paymentMethod.card.brand
        } : null
      };
    } catch (error) {
      logger.error(`Error fetching payment method for subscription ${subscriptionId}:`, error.message);
      return null;
    }
  }

  /**
   * Verificar si una tarjeta está por vencer
   * @param {number} expMonth - Mes de expiración
   * @param {number} expYear - Año de expiración
   * @returns {Object} { isExpiring: boolean, daysUntilExpiry: number }
   */
  isCardExpiring(expMonth, expYear) {
    const now = new Date();
    const expiryDate = new Date(expYear, expMonth, 0); // Último día del mes
    const msInDay = 1000 * 60 * 60 * 24;
    const daysUntilExpiry = Math.ceil((expiryDate - now) / msInDay);

    const isExpiring = daysUntilExpiry <= 30 && daysUntilExpiry > 0;

    return {
      isExpiring,
      daysUntilExpiry: daysUntilExpiry > 0 ? daysUntilExpiry : 0,
      isExpired: daysUntilExpiry <= 0
    };
  }

  /**
   * Obtener historial de pagos fallidos recientes
   * @param {string} customerId - ID del cliente en Stripe
   * @param {number} days - Días hacia atrás para buscar (default: 7)
   * @returns {Promise<Array>} Pagos fallidos
   */
  async getFailedPayments(customerId, days = 7) {
    try {
      const startDate = Math.floor(Date.now() / 1000) - (days * 24 * 60 * 60);
      
      const charges = await this.stripe.charges.list({
        customer: customerId,
        created: { gte: startDate },
        limit: 100
      });

      const failedPayments = charges.data.filter(charge => 
        charge.status === 'failed' || charge.paid === false
      );

      return failedPayments;
    } catch (error) {
      logger.error(`Error fetching failed payments for customer ${customerId}:`, error.message);
      return [];
    }
  }

  /**
   * Obtener la próxima fecha de cobro de una suscripción
   * @param {string} subscriptionId - ID de suscripción
   * @returns {Promise<Date|null>} Fecha del próximo cobro
   */
  async getNextBillingDate(subscriptionId) {
    try {
      const subscription = await this.stripe.subscriptions.retrieve(subscriptionId);
      return new Date(subscription.current_period_end * 1000);
    } catch (error) {
      logger.error(`Error fetching billing date for ${subscriptionId}:`, error.message);
      return null;
    }
  }
}

module.exports = new StripeService();