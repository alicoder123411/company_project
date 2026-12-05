import NewsModel from '../models/News.js';
import { isDatabaseConfigured } from '../config/database.js';

export const newsService = {
  async listNews({ limit = 50 } = {}) {
    if (!isDatabaseConfigured()) {
      return [];
    }
    return NewsModel.findAll({ limit });
  },

  async getNewsByTicker(ticker, { limit = 50 } = {}) {
    if (!isDatabaseConfigured()) {
      return [];
    }
    return NewsModel.findByTicker(ticker, { limit });
  },
};

export default newsService;
