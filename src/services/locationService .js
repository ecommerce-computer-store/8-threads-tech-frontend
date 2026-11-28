import api from "./api";

/**
 * Địa giới hành chính sau sáp nhập: tỉnh -> phường/xã (không còn quận/huyện).
 * Dữ liệu gần như không đổi nên cache lại trong bộ nhớ, mỗi tỉnh chỉ gọi API một lần.
 */
let provincesPromise = null;
const wardsPromises = new Map();

export const locationService = {
  getProvinces() {
    if (!provincesPromise) {
      provincesPromise = api
        .get("/api/locations/provinces")
        .then((res) => res.data?.data || [])
        .catch((err) => {
          provincesPromise = null; // lỗi mạng thì lần sau gọi lại
          throw err;
        });
    }
    return provincesPromise;
  },

  getWards(provinceCode) {
    if (!provinceCode) return Promise.resolve([]);
    if (!wardsPromises.has(provinceCode)) {
      wardsPromises.set(
        provinceCode,
        api
          .get(`/api/locations/provinces/${encodeURIComponent(provinceCode)}/wards`)
          .then((res) => res.data?.data || [])
          .catch((err) => {
            wardsPromises.delete(provinceCode);
            throw err;
          })
      );
    }
    return wardsPromises.get(provinceCode);
  },
};