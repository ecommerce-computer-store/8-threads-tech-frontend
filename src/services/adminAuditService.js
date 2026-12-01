import api from "./api";

export const adminAuditService = {
  async getLogs(params = {}) {
    const query = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== "ALL") {
        query[k] = v;
      }
    });
    const res = await api.get("/api/admin/audit-logs", { params: query });
    const data = res.data?.data || {};
    return {
      content: data.content || [],
      pageNumber: data.pageNumber ?? 0,
      pageSize: data.pageSize ?? 10,
      totalElements: data.totalElements ?? 0,
      totalPages: data.totalPages ?? 1,
      last: data.last ?? true,
    };
  },

  async getLogById(id) {
    const res = await api.get(`/api/admin/audit-logs/${id}`);
    return res.data?.data || null;
  },

  async getStats() {
    const res = await api.get("/api/admin/audit-logs/stats");
    return res.data?.data || { total: 0, success: 0, warning: 0, failed: 0, suspicious: 0 };
  },

  async summarize(params = {}) {
    const query = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "" && v !== "ALL") {
        query[k] = v;
      }
    });
    const res = await api.post("/api/admin/audit-logs/summarize", null, { params: query, timeout: 30000 });
    return res.data?.data || "";
  },
};
