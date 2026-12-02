
import api from "./api";

export const adminAfterSalesExchangeService = {
  async getExchanges(params = {}) {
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

    const response = await api.get("/api/admin/after-sales/exchanges", {
      params: queryParams,
    });

    return response.data?.data || response.data || [];
  },

  async getExchangeDetail(id) {
    const response = await api.get(
      `/api/admin/after-sales/exchanges/${id}`
    );

    return response.data?.data || response.data;
  },

  async approveExchange(id, adminNote = "") {
    const response = await api.put(
      `/api/admin/after-sales/exchanges/${id}/approve`,
      null,
      {
        params: adminNote.trim()
          ? { adminNote: adminNote.trim() }
          : {},
      }
    );

    return response.data?.data || response.data;
  },

  async rejectExchange(id, rejectReason) {
    const response = await api.put(
      `/api/admin/after-sales/exchanges/${id}/reject`,
      null,
      {
        params: {
          rejectReason: rejectReason.trim(),
        },
      }
    );

    return response.data?.data || response.data;
  },

  async receiveExchange(
    id,
    { returnTrackingCode = "", adminNote = "" } = {}
  ) {
    const response = await api.put(
      `/api/admin/after-sales/exchanges/${id}/receive`,
      {
        returnTrackingCode,
        adminNote,
      }
    );

    return response.data?.data || response.data;
  },

  async inspectExchange(id, inspectionNote = "") {
    const response = await api.put(
      `/api/admin/after-sales/exchanges/${id}/inspect`,
      { inspectionNote }
    );

    return response.data?.data || response.data;
  },

  async confirmExchangePayment(id) {
    const response = await api.put(
      `/api/admin/after-sales/exchanges/${id}/confirm-payment`
    );

    return response.data?.data || response.data;
  },

  async completeExchange(id, outboundTrackingCode) {
    const response = await api.put(
      `/api/admin/after-sales/exchanges/${id}/complete`,
      { outboundTrackingCode }
    );

    return response.data?.data || response.data;
  },

  async previewExchangePrice(id, acceptedQuantity, targetVariantId) {
    const response = await api.get(
        `/api/admin/after-sales/exchanges/${id}/preview`,
        {
            params: {
                acceptedQuantity,
                targetVariantId,
            },
        }
    );

    return response.data?.data || response.data;
  },


  async completeExchangeInspection(id, payload) {
    const response = await api.put(
        `/api/admin/after-sales/exchanges/${id}/complete-inspection`,
        {
            inspectionNote: payload.inspectionNote,
            acceptedQuantity: Number(payload.acceptedQuantity),
            targetVariantId: Number(payload.targetVariantId),
        }
    );

    return response.data?.data || response.data;
},
};
