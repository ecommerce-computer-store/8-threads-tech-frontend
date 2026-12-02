
import api from "./api";

export const afterSalesService = {
  async createReturnRequest({
    orderCode,
    orderItemId,
    quantity,
    reasonCode,
    description,
    images,
  }) {
    const formData = new FormData();

    formData.append("orderCode", orderCode);
    formData.append("orderItemId", orderItemId);
    formData.append("quantity", quantity);
    formData.append("reasonCode", reasonCode);
    formData.append("description", description);

    images.forEach((image) => {
      formData.append("images", image);
    });

    const response = await api.post(
      "/api/after-sales/returns",
      formData
    );

    return response.data;
  },

  async createExchangeRequest({
    orderCode,
    orderItemId,
    quantity,
    reasonCode,
    description,
    images,
  }) {
    const formData = new FormData();

    formData.append("orderCode", orderCode);
    formData.append("orderItemId", orderItemId);
    formData.append("quantity", quantity);
    formData.append("reasonCode", reasonCode);
    formData.append("description", description);

    images.forEach((image) => {
      formData.append("images", image);
    });

    const response = await api.post(
      "/api/after-sales/exchanges",
      formData
    );

    return response.data;
  },

  /** Danh sách yêu cầu đổi/trả của tôi (kèm trạng thái + % tiến độ). */
  async getMyRequests() {
    const response = await api.get("/api/after-sales/requests");
    return response.data?.data || [];
  },

  /** Tiến độ chi tiết một yêu cầu: các bước + lịch sử cửa hàng xử lý. */
  async getTimeline(requestId) {
    const response = await api.get(
      `/api/after-sales/requests/${encodeURIComponent(requestId)}/timeline`
    );
    return response.data?.data;
  },
};
