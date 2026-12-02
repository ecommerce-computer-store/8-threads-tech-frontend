import api from "./api";

/**
 * Service trang Thống kê Admin tại /api/admin/statistics (yêu cầu JWT ADMIN).
 */
export const adminStatisticsService = {
  /**
   * @param {Object} params
   * @param {number} [params.days=7]
   * @param {string} [params.fromDate] - YYYY-MM-DD
   * @param {string} [params.toDate] - YYYY-MM-DD
   * @param {number|null} [params.categoryId]
   */
  async getStatistics({ days = 7, fromDate, toDate, categoryId, signal } = {}) {
    const params = {};
    if (fromDate && toDate) {
      params.fromDate = fromDate;
      params.toDate = toDate;
    } else {
      params.days = days;
    }
    if (categoryId) {
      params.categoryId = categoryId;
    }
    const response = await api.get("/api/admin/statistics", {
      params,
      signal,
      timeout: 30000,
    });
    return response.data?.data;
  },
};
