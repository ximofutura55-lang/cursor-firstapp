const sgMail = require('@sendgrid/mail');
const logger = require('../utils/logger');

class EmailService {
  constructor() {
    if (process.env.SENDGRID_API_KEY) {
      sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    }
    this.fromEmail = process.env.SENDGRID_FROM_EMAIL || 'noreply@churnguard.app';
  }

  /**
   * Enviar email de tarjeta por vencer
   * @param {string} userEmail - Email del usuario
   * @param {string} userName - Nombre del usuario
   * @param {number} daysUntilExpiry - Días hasta que venza la tarjeta
   * @param {string} updatePaymentLink - Link para actualizar pago
   */
  async sendExpiringCardEmail(userEmail, userName, daysUntilExpiry, updatePaymentLink) {
    const msg = {
      to: userEmail,
      from: this.fromEmail,
      subject: `⚠️ Your payment card expires in ${daysUntilExpiry} days`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Hi ${userName || 'there'},</h2>
          <p>Your payment card on file is expiring soon.</p>
          
          <div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
            <strong>⚠️ Card expires in ${daysUntilExpiry} days</strong>
          </div>
          
          <p>To avoid any interruption to your subscription, please update your payment method.</p>
          
          <a href="${updatePaymentLink}" style="display: inline-block; background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0;">
            Update Payment Method
          </a>
          
          <p style="color: #666; font-size: 14px; margin-top: 30px;">
            If you don't update your card, your subscription will be automatically canceled when the card expires.
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          
          <p style="color: #999; font-size: 12px;">
            This is an automated message from ChurnGuard. If you have any questions, please contact support.
          </p>
        </div>
      `
    };

    try {
      await sgMail.send(msg);
      logger.info(`Expiring card email sent to ${userEmail}`);
      return true;
    } catch (error) {
      logger.error(`Error sending expiring card email to ${userEmail}:`, error.message);
      return false;
    }
  }

  /**
   * Enviar email de pago fallido
   * @param {string} userEmail - Email del usuario
   * @param {string} userName - Nombre del usuario
   * @param {number} gracePeriodDays - Días de gracia antes de cancelar
   * @param {string} updatePaymentLink - Link para actualizar pago
   */
  async sendFailedPaymentEmail(userEmail, userName, gracePeriodDays, updatePaymentLink) {
    const msg = {
      to: userEmail,
      from: this.fromEmail,
      subject: '🚨 Payment Failed - Action Required',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Hi ${userName || 'there'},</h2>
          <p>We were unable to process your recent payment.</p>
          
          <div style="background-color: #f8d7da; border-left: 4px solid #dc3545; padding: 15px; margin: 20px 0;">
            <strong>🚨 Payment Failed</strong><br>
            <span style="font-size: 14px;">Your subscription will be canceled in ${gracePeriodDays} days if not resolved.</span>
          </div>
          
          <p><strong>What to do:</strong></p>
          <ol>
            <li>Check if your card has sufficient funds</li>
            <li>Verify your card hasn't expired</li>
            <li>Update your payment method if needed</li>
          </ol>
          
          <a href="${updatePaymentLink}" style="display: inline-block; background-color: #dc3545; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0;">
            Update Payment Method Now
          </a>
          
          <p style="color: #666; font-size: 14px; margin-top: 30px;">
            We'll automatically retry the payment, but updating your card ensures immediate access.
          </p>
          
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
          
          <p style="color: #999; font-size: 12px;">
            Need help? Contact our support team.
          </p>
        </div>
      `
    };

    try {
      await sgMail.send(msg);
      logger.info(`Failed payment email sent to ${userEmail}`);
      return true;
    } catch (error) {
      logger.error(`Error sending failed payment email to ${userEmail}:`, error.message);
      return false;
    }
  }

  /**
   * Enviar email de prueba
   * @param {string} userEmail - Email de destino
   */
  async sendTestEmail(userEmail) {
    const msg = {
      to: userEmail,
      from: this.fromEmail,
      subject: '✅ ChurnGuard Test Email',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>✅ Test Email Successful</h2>
          <p>This is a test email from ChurnGuard.</p>
          <p>Your email notifications are configured correctly!</p>
        </div>
      `
    };

    try {
      await sgMail.send(msg);
      logger.info(`Test email sent to ${userEmail}`);
      return true;
    } catch (error) {
      logger.error(`Error sending test email to ${userEmail}:`, error.message);
      return false;
    }
  }
}

module.exports = new EmailService();