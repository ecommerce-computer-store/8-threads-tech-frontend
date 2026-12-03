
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

  async completeInspection(id, data) {
    const response = await api.put(
        `/api/admin/after-sales/returns/${id}/complete-inspection`,
        {
            acceptedQuantity: data.acceptedQuantity,
            inspectionNote: data.inspectionNote,
        }
    );
    return response.data?.data;
  },

  /** Gợi ý số tiền hoàn tối đa (giá x số lượng chấp nhận - voucher phân bổ). */
  async getRefundPreview(id) {
    const response = await api.get(`/api/admin/after-sales/returns/${id}/refund-preview`);
    return response.data?.data;
  },

  /**
   * Nhập thông tin chuyển khoản và gửi quản lý duyệt qua Telegram.
   * Trả về { message, data }: message cho biết Telegram đã gửi được chưa.
   */
  async submitRefundInfo(id, form) {
    const response = await api.put(`/api/admin/after-sales/returns/${id}/refund-info`, {
      amount: Number(form.amount),
      method: form.method,
      bankName: form.bankName.trim(),
      bankAccountNumber: form.bankAccountNumber.trim(),
      bankAccountName: form.bankAccountName.trim(),
      adminNote: form.adminNote?.trim() || null,
    });
    return { message: response.data?.message, data: response.data?.data };
  },

  /** Gửi lại tin duyệt cho quản lý (Telegram lỗi / lỡ xóa tin). */
  async resendRefundTelegram(id) {
    const response = await api.post(`/api/admin/after-sales/returns/${id}/refund-telegram`);
    return { message: response.data?.message, data: response.data?.data };
  },
};
