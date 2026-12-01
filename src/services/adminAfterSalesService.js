
import api from "./api";

/**
 * Service quản trị yêu cầu RETURN.
 * Yêu cầu JWT ADMIN.
 */
export const adminAfterSalesService = {
  async getReturns(params = {}) {
    const queryParams = {};

    Object.entries(params).forEach(([key, value]) => {
      if (
        value !== undefined &&
        value !== null &&
        value !== "" &&
        value !== "all"
      ) {
        queryParams[key] = value;
      }
    });

    const response = await api.get("/api/admin/after-sales/returns", {
      params: queryParams,
    });

    return response.data?.data || [];
  },

  async getReturnDetail(id) {
    const response = await api.get(`/api/admin/after-sales/returns/${id}`);
    return response.data?.data;
  },

  async approveReturn(id, adminNote = "") {
    const response = await api.put(
      `/api/admin/after-sales/returns/${id}/approve`,
      adminNote.trim() ? { adminNote: adminNote.trim() } : {}
    );
    return response.data?.data;
  },

  async rejectReturn(id, rejectReason) {
    const response = await api.put(
      `/api/admin/after-sales/returns/${id}/reject`,
      { rejectReason: rejectReason.trim() }
    );
    return response.data?.data;
  },

  async receiveReturn(id, { returnTrackingCode = "", adminNote = {} } = {}) {
    const response = await api.put(
      `/api/admin/after-sales/returns/${id}/receive`,
      { returnTrackingCode, adminNote }
    );
    return response.data?.data;
  },

  async inspectReturn(id, inspectionNote = "") {
    const response = await api.put(
      `/api/admin/after-sales/returns/${id}/inspect`,
      { inspectionNote }
    );
    return response.data?.data;
  },

  async completeInspection(id, inspectionNote) {
    const response = await api.put(
      `/api/admin/after-sales/returns/${id}/complete-inspection`,
      { inspectionNote }
    );
    return response.data?.data;
  },
};
