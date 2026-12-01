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

    // Không tự đặt Content-Type.
    // Axios sẽ tự thêm multipart boundary.
    const response = await api.post(
      "/api/after-sales/returns",
      formData
    );

    return response.data;
  },
};