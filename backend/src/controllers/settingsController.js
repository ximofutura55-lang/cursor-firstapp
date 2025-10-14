const { PrismaClient } = require('@prisma/client');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

/**
 * Obtener configuración actual
 */
async function getSettings(req, res) {
  try {
    const { companyId } = req.query;

    if (!companyId) {
      return res.status(400).json({
        success: false,
        error: 'companyId is required'
      });
    }

    let settings = await prisma.settings.findUnique({
      where: { whopCompanyId: companyId }
    });

    // Si no existe, crear con valores por defecto
    if (!settings) {
      settings = await prisma.settings.create({
        data: {
          whopCompanyId: companyId,
          emailEnabled: true,
          smsEnabled: false,
          discordEnabled: false,
          notifyDaysBefore: [30, 15, 5, 1],
          gracePeriodDays: 7
        }
      });
    }

    res.json({
      success: true,
      data: settings
    });

  } catch (error) {
    logger.error('Error getting settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch settings'
    });
  }
}

/**
 * Actualizar configuración
 */
async function updateSettings(req, res) {
  try {
    const { companyId, ...settingsData } = req.body;

    if (!companyId) {
      return res.status(400).json({
        success: false,
        error: 'companyId is required'
      });
    }

    const settings = await prisma.settings.upsert({
      where: { whopCompanyId: companyId },
      update: settingsData,
      create: {
        whopCompanyId: companyId,
        ...settingsData
      }
    });

    logger.info(`Settings updated for company ${companyId}`);

    res.json({
      success: true,
      data: settings,
      message: 'Settings updated successfully'
    });

  } catch (error) {
    logger.error('Error updating settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update settings'
    });
  }
}

module.exports = {
  getSettings,
  updateSettings
};