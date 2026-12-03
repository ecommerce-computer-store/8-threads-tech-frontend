
/**
 * Service tích hợp Chat API với Backend (/api/chat)
 */
import api from "./api";

export const MAX_CHAT_MESSAGE_LENGTH = 500;

export const chatService = {
  /**
   * Gửi tin nhắn đến backend (/api/chat).
   * - Không gửi userId hay conversationId; backend tự xác định qua JWT hoặc HTTP session cookie.
   * - Bật withCredentials để giữ session cookie cho guest khi gọi khác origin.
   */
  async sendMessage(message) {
    const trimmedMessage = typeof message === "string" ? message.trim() : "";

    if (!trimmedMessage) {
      throw new Error("Vui lòng nhập nội dung tin nhắn.");
    }

    if (trimmedMessage.length > MAX_CHAT_MESSAGE_LENGTH) {
      throw new Error(`Tin nhắn không được vượt quá ${MAX_CHAT_MESSAGE_LENGTH} ký tự.`);
    }

    try {
      const response = await api.post(
        "/api/chat",
        { message: trimmedMessage },
        {
          withCredentials: true,
          timeout: 30000,
        }
      );

      const data = response.data;
      const reply =
        data?.reply ||
        data?.message ||
        data?.content ||
        (typeof data === "string" ? data : "");

      if (!reply) {
        throw new Error("Không nhận được nội dung phản hồi từ trợ lý.");
      }

      return reply;
    } catch (error) {
      if (error.response?.status === 400) {
        throw new Error(
          error.message ||
          `Tin nhắn không hợp lệ (bắt buộc và tối đa ${MAX_CHAT_MESSAGE_LENGTH} ký tự).`
        );
      }
      throw new Error(error.message || "Không thể kết nối đến máy chủ backend.");
    }
  },
};
