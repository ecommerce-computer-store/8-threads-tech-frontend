import { useEffect, useState } from "react";
import { locationService } from "../../services/locationService ";

const defaultRenderField = (label, control, key) => (
  <label key={key}>
    <span>{label}</span>
    {control}
  </label>
);

/**
 * Hai ô chọn Tỉnh/Thành phố -> Phường/Xã (địa giới sau sáp nhập).
 * Chỉ giữ MÃ; BE tự tra tên khi lưu địa chỉ hoặc tạo đơn.
 *
 * renderField(label, control, key): để mỗi form bọc ô chọn theo kiểu field của riêng nó.
 */
export default function LocationPicker({
  provinceCode = "",
  wardCode = "",
  onChange,
  disabled = false,
  idPrefix = "location",
  renderField = defaultRenderField,
}) {
  const [provinces, setProvinces] = useState([]);
  const [wards, setWards] = useState([]);
  const [loadingWards, setLoadingWards] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    locationService
      .getProvinces()
      .then((list) => alive && setProvinces(list))
      .catch(() => alive && setError("Không tải được danh sách tỉnh/thành phố"));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    if (!provinceCode) {
      setWards([]);
      return undefined;
    }
    setLoadingWards(true);
    locationService
      .getWards(provinceCode)
      .then((list) => alive && setWards(list))
      .catch(() => alive && setError("Không tải được danh sách phường/xã"))
      .finally(() => alive && setLoadingWards(false));
    return () => {
      alive = false;
    };
  }, [provinceCode]);

  const changeProvince = (event) => {
    const code = event.target.value;
    // Đổi tỉnh thì xã cũ không còn đúng: bỏ chọn xã
    onChange({ provinceCode: code, wardCode: "" });
  };

  const changeWard = (event) => {
    onChange({ provinceCode, wardCode: event.target.value });
  };

  const provinceSelect = (
    <select
      id={`${idPrefix}-province`}
      value={provinceCode}
      onChange={changeProvince}
      disabled={disabled || provinces.length === 0}
      autoComplete="address-level1"
      required
    >
      <option value="">{provinces.length ? "Chọn tỉnh/thành phố" : "Đang tải..."}</option>
      {provinces.map((p) => (
        <option key={p.code} value={p.code}>{p.name}</option>
      ))}
    </select>
  );

  const wardSelect = (
    <select
      id={`${idPrefix}-ward`}
      value={wardCode}
      onChange={changeWard}
      disabled={disabled || !provinceCode || loadingWards}
      autoComplete="address-level2"
      required
    >
      <option value="">
        {!provinceCode ? "Chọn tỉnh/thành phố trước" : loadingWards ? "Đang tải..." : "Chọn phường/xã"}
      </option>
      {wards.map((w) => (
        <option key={w.code} value={w.code}>{w.name}</option>
      ))}
    </select>
  );

  return (
    <>
      {renderField("Tỉnh / Thành phố *", provinceSelect, "province")}
      {renderField("Phường / Xã *", wardSelect, "ward")}
      {error && (
        <small role="alert" style={{ color: "#f02b24", gridColumn: "1 / -1" }}>
          {error}
        </small>
      )}
    </>
  );
}