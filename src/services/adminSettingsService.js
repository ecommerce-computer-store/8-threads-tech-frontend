import api from "./api";

export const adminSettingsService = {
  async getSettings() {
    const res = await api.get("/api/admin/settings");
    return res.data?.data;
  },

  async updateSettings(payload) {
    const res = await api.put("/api/admin/settings", payload);
    return res.data?.data;
  },

  async sendDailyReportNow() {
    const res = await api.post("/api/admin/settings/send-daily-report", null, { timeout: 30000 });
    return res.data;
  },
};
