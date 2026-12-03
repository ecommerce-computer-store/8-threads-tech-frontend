import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  IconAdjustments, IconChevronDown, IconChevronLeft, IconChevronRight,
  IconDownload, IconEye, IconEyeOff,
  IconPackage, IconPackageOff, IconPackages, IconPencil, IconPlus,
  IconSearch, IconTrash, IconX, IconLoader2,
  IconPhoto, IconUpload,
} from '@tabler/icons-react';
import AdminSidebar from '../../components/admin/AdminSidebar.jsx';
import { adminProductService } from '../../services/adminProductService.js';
import './AdminProductManagement.css';

const formatPrice = (price) => `${Number(price || 0).toLocaleString('vi-VN')} ₫`;

const LAYOUTS = ['60%', '65%', '75%', '80%', '87%', '98%', '100%', 'Full-size', 'TKL'];
const CONNECTIONS = ['3 chế độ kết nối', 'Không dây Bluetooth', 'Có dây USB-C', 'USB-C'];
const SWITCH_TYPES = ['Linear', 'Tactile', 'Magnetic'];

const KEYCAP_MATERIALS = ['PBT', 'ABS', 'POM', 'PC'];
const KEYCAP_PROFILES = ['Cherry', 'OEM', 'SA', 'MT3', 'XDA', 'KAT', 'MDA'];
const KEYCAP_PRINT_METHODS = ['Doubleshot', 'Dye-sub', 'Laser etched', 'Pad printing'];
const POLLING_RATES = ['125Hz', '500Hz', '1000Hz', '2000Hz', '4000Hz', '8000Hz'];
const BADGE_SUGGESTIONS = ['MỚI RA MẮT', 'BÁN CHẠY', 'HOT', 'GIỚI HẠN', 'GIẢM GIÁ'];

function getCategoryKind(category) {
  if (!category) return null;
  const text = [category.name, category.slug, category.parentName, category.parentSlug]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  if (text.includes('keycap')) return 'keycap';
  if (
    text.includes('bàn phím') ||
    text.includes('ban phim') ||
    text.includes('ban-phim') ||
    text.includes('keyboard')
  ) {
    return 'keyboard';
  }
  return null;
}

const STOCK_LABEL = {
  IN_STOCK: { cls: 'available', text: 'Còn hàng' },
  LOW_STOCK: { cls: 'low', text: 'Sắp hết' },
  OUT_OF_STOCK: { cls: 'out', text: 'Hết hàng' },
};

function toSlug(str = '') {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function getApiErrorMessage(err) {
  const data = err?.response?.data;
  if (data?.data && typeof data.data === 'object') {
    const details = Object.values(data.data).filter(Boolean);
    if (details.length > 0) return details.join(' · ');
  }
  return data?.message || err?.message || 'Có lỗi xảy ra, vui lòng thử lại.';
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

function normalizeImageItem(item) {
  if (!item) return null;
  if (typeof item === 'string') {
    const clean = item.trim();
    return clean ? { imageUrl: clean, publicId: null } : null;
  }
  const imageUrl = (item.imageUrl || item.url || '').trim();
  if (!imageUrl) return null;
  return {
    imageUrl,
    publicId: item.publicId || null,
  };
}

function AdminProductThumb({ imageUrl, name }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const showImage = Boolean(imageUrl) && failedUrl !== imageUrl;

  return (
    <span className="pm-product-image">
      {showImage ? (
        <img
          src={imageUrl}
          alt={name}
          onError={() => setFailedUrl(imageUrl)}
        />
      ) : (
        <IconPackage size={22} stroke={1.2} />
      )}
    </span>
  );
}

/* ═══════════════════════════════════════════════
   HELPER: ImageUploadZone
   Tải ảnh lên Cloudinary và quản lý danh sách URL ảnh
═══════════════════════════════════════════════ */
function ImageUploadZone({ images = [], onChange, maxCount = 6, hint, onUploadingChange }) {
  const fileRef = useRef(null);
  const [urlInput, setUrlInput] = useState('');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const normalizedImages = useMemo(
    () => images.map(normalizeImageItem).filter(Boolean),
    [images]
  );

  const handleFiles = async (files) => {
    const selected = Array.from(files || []);
    if (!selected.length) return;

    setUploadError('');
    const remaining = maxCount - normalizedImages.length;
    if (remaining <= 0) {
      setUploadError(`Đã đạt tối đa ${maxCount} ảnh cho phiên bản này.`);
      return;
    }

    const candidates = selected.slice(0, remaining);
    const validFiles = [];
    const errors = [];

    for (const file of candidates) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        errors.push(`"${file.name}" không đúng định dạng (chỉ nhận JPEG, PNG, WebP).`);
        continue;
      }
      if (file.size <= 0) {
        errors.push(`"${file.name}" có dung lượng bằng 0 KB.`);
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        errors.push(`"${file.name}" vượt quá giới hạn 10 MB.`);
        continue;
      }
      validFiles.push(file);
    }

    if (selected.length > remaining) {
      errors.push(`Chỉ có thể thêm tối đa ${remaining} ảnh nữa.`);
    }

    if (!validFiles.length) {
      setUploadError(errors.join(' '));
      return;
    }

    setUploading(true);
    onUploadingChange?.(true);
    try {
      const results = await Promise.allSettled(
        validFiles.map((file) => adminProductService.uploadImage(file))
      );

      const uploaded = [];
      results.forEach((res, idx) => {
        if (res.status === 'fulfilled' && res.value?.imageUrl) {
          uploaded.push({
            imageUrl: res.value.imageUrl,
            publicId: res.value.publicId || null,
          });
        } else {
          const msg = res.status === 'rejected'
            ? getApiErrorMessage(res.reason)
            : 'Không nhận được URL ảnh từ máy chủ.';
          errors.push(`Tải "${validFiles[idx].name}" thất bại: ${msg}`);
        }
      });

      if (uploaded.length > 0) {
        const existingUrls = new Set(normalizedImages.map((img) => img.imageUrl));
        const uniqueUploaded = uploaded.filter((img) => !existingUrls.has(img.imageUrl));
        if (uniqueUploaded.length > 0) {
          onChange([...normalizedImages, ...uniqueUploaded].slice(0, maxCount));
        }
      }

      if (errors.length > 0) {
        setUploadError(errors.join(' '));
      }
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  };

  const [urlInvalid, setUrlInvalid] = useState(false);

  const addUrl = () => {
    const url = urlInput.trim();
    if (!url) return;
    setUploadError('');
    setUrlInvalid(false);
    if ((!/^https?:\/\//i.test(url)) || url.length < 10 || url.length > 1000) {
      setUrlInvalid(true);
      setUploadError('URL ảnh phải bắt đầu bằng http:// hoặc https:// và dài từ 10 đến 1000 ký tự.');
      return;
    }
    if (normalizedImages.some((img) => img.imageUrl === url)) {
      setUrlInput('');
      return;
    }
    onChange([...normalizedImages, { imageUrl: url, publicId: null }].slice(0, maxCount));
    setUrlInput('');
  };

  const removeImage = (idx) => onChange(normalizedImages.filter((_, i) => i !== idx));

  const moveLeft = (idx) => {
    if (idx === 0) return;
    const next = [...normalizedImages];
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    onChange(next);
  };

  const moveRight = (idx) => {
    if (idx === normalizedImages.length - 1) return;
    const next = [...normalizedImages];
    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
    onChange(next);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (!uploading) {
      handleFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="pm-image-zone">
      <div className="pm-image-zone-header">
        <span className="pm-image-zone-label">
          <IconPhoto size={13} />
          <span style={{ display: 'flex' }}>Ảnh phiên bản</span>
        </span>
        {hint && <small className="pm-image-zone-hint">{hint}</small>}
      </div>

      {normalizedImages.length > 0 && (
        <div className="pm-image-thumbs">
          {normalizedImages.map((img, i) => (
            <div key={`${img.imageUrl}-${i}`} className={`pm-thumb ${i === 0 ? 'pm-thumb-primary' : ''}`}>
              <img src={img.imageUrl} alt={`Ảnh ${i + 1}`} />
              {i === 0 && <span className="pm-thumb-primary-badge">Chính</span>}
              <div className="pm-thumb-actions">
                <button type="button" title="Dịch trái" disabled={i === 0} onClick={() => moveLeft(i)}><IconChevronLeft size={11} /></button>
                <button type="button" title="Dịch phải" disabled={i === normalizedImages.length - 1} onClick={() => moveRight(i)}><IconChevronDown size={11} style={{ transform: 'rotate(-90deg)' }} /></button>
                <button type="button" title="Xóa ảnh" className="pm-thumb-del" onClick={() => removeImage(i)}><IconX size={11} /></button>
              </div>
            </div>
          ))}

          {normalizedImages.length < maxCount && (
            <button
              type="button"
              className="pm-thumb pm-thumb-add"
              onClick={() => !uploading && fileRef.current?.click()}
              disabled={uploading}
              title={uploading ? 'Đang tải ảnh...' : 'Thêm ảnh'}
            >
              {uploading ? <IconLoader2 size={18} className="pm-spin" /> : <IconPlus size={18} />}
              <small>{uploading ? 'Đang tải' : 'Thêm'}</small>
            </button>
          )}
        </div>
      )}

      {normalizedImages.length === 0 && (
        <div
          className={`pm-dropzone ${dragging ? 'dragging' : ''} ${uploading ? 'uploading' : ''}`}
          onClick={() => !uploading && fileRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); if (!uploading) setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          {uploading ? <IconLoader2 size={22} className="pm-spin" /> : <IconUpload size={22} />}
          <span>{uploading ? 'Đang tải ảnh lên Cloudinary...' : 'Kéo thả hoặc nhấn để chọn ảnh tải lên'}</span>
          <small>Hỗ trợ JPEG, PNG, WebP · Tối đa 10 MB mỗi ảnh</small>
        </div>
      )}

      <div className="pm-url-row">
        <input
          className={urlInvalid ? 'pm-input-invalid' : undefined}
          value={urlInput}
          onChange={(e) => { setUrlInput(e.target.value); setUrlInvalid(false); }}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addUrl())}
          placeholder="Hoặc dán URL ảnh (https://...) rồi nhấn Thêm..."
          disabled={normalizedImages.length >= maxCount || uploading}
        />
        <button
          type="button"
          className="pm-button secondary pm-btn-sm"
          onClick={addUrl}
          disabled={!urlInput.trim() || normalizedImages.length >= maxCount || uploading}
        >
          Thêm
        </button>
      </div>

      {uploadError && <p className="pm-image-error">{uploadError}</p>}

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        disabled={uploading}
        className="pm-file-input"
        onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════
   VARIANT ITEM trong modal
═══════════════════════════════════════════════ */
function VariantItem({ variant, index, onChange, onRemove, canRemove, onUploadingChange, errors = {}, onBlurField }) {
  const update = (key) => (e) =>
    onChange(index, { ...variant, [key]: e.target.value });

  const updateImages = (imgs) =>
    onChange(index, { ...variant, images: imgs });

  const errMsg = (field) => errors[`v_${index}_${field}`];
  const cls = (field) => (errMsg(field) ? 'pm-input-invalid' : undefined);
  const blur = (field) => () => onBlurField?.(`v_${index}_${field}`);

  return (
    <div className="pm-variant-item">
      <div className="pm-variant-row">
        <label>
          <span style={{ display: 'flex' }}>
            SKU <span className="pm-req">*</span>
          </span>
          <input
            className={cls('sku')}
            maxLength={80}
            value={variant.sku || ''}
            onChange={update('sku')}
            onBlur={blur('sku')}
            placeholder="VD: THREAD-75-BLACK"
          />
          {errMsg('sku') && <span className="tt-field-error">{errMsg('sku')}</span>}
        </label>
        <label>
          Tên phiên bản
          <input
            className={cls('name')}
            maxLength={255}
            value={variant.name || ''}
            onChange={update('name')}
            onBlur={blur('name')}
            placeholder="VD: Đen / Linear Red"
          />
          {errMsg('name') && <span className="tt-field-error">{errMsg('name')}</span>}
        </label>
        <label>
          Trạng thái
          <select className={cls('status')} value={variant.status || 'ACTIVE'} onChange={update('status')} onBlur={blur('status')}>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
          {errMsg('status') && <span className="tt-field-error">{errMsg('status')}</span>}
        </label>
      </div>

      <div className="pm-variant-row">
        <label>
          <span style={{ display: 'flex' }}>
            Màu sắc <span className="pm-req">*</span>
          </span>
          <input className={cls('color')} maxLength={100} value={variant.color || ''} onChange={update('color')} onBlur={blur('color')} placeholder="Vd: Đen" />
          {errMsg('color') && <span className="tt-field-error">{errMsg('color')}</span>}
        </label>
        <label>
          <span style={{ display: 'flex' }}>
            Mã màu (HEX) <span className="pm-req">*</span>
          </span>
          <div className="pm-color-pick">
            <input type="color" value={/^#[0-9a-fA-F]{6}$/.test(variant.colorHex || '') ? variant.colorHex : '#1c1c1c'} onChange={update('colorHex')} />
            <input className={cls('colorHex')} maxLength={7} value={variant.colorHex || '#1c1c1c'} onChange={update('colorHex')} onBlur={blur('colorHex')} placeholder="#1c1c1c" />
          </div>
          {errMsg('colorHex') && <span className="tt-field-error">{errMsg('colorHex')}</span>}
        </label>
        <label>
          Chi tiết Switch
          <input className={cls('switchName')} maxLength={100} value={variant.switchName || ''} onChange={update('switchName')} onBlur={blur('switchName')} placeholder="Vd: Linear Red" />
          {errMsg('switchName') && <span className="tt-field-error">{errMsg('switchName')}</span>}
        </label>
      </div>

      <div className="pm-variant-row">
        <label>
          <span style={{ display: 'flex' }}>
            Giá bán (₫) <span className="pm-req">*</span>
          </span>
          <input className={cls('price')} type="number" min="1" max="9999999999999" step="any" value={variant.price ?? ''} onChange={update('price')} onBlur={blur('price')} placeholder="175000" />
          {errMsg('price') && <span className="tt-field-error">{errMsg('price')}</span>}
        </label>
        <label>
          Giá gốc (₫)
          <input className={cls('compareAtPrice')} type="number" min="1" max="9999999999999" step="any" value={variant.compareAtPrice ?? ''} onChange={update('compareAtPrice')} onBlur={blur('compareAtPrice')} placeholder="Để trống nếu không có" />
          {errMsg('compareAtPrice') && <span className="tt-field-error">{errMsg('compareAtPrice')}</span>}
        </label>
        <label>
          <span style={{ display: 'flex' }}>
            Tồn kho <span className="pm-req">*</span>
          </span>
          <input className={cls('stockQuantity')} type="number" min="0" max="2147483647" step="1" value={variant.stockQuantity ?? 0} onChange={update('stockQuantity')} onBlur={blur('stockQuantity')} placeholder="0" />
          {errMsg('stockQuantity') && <span className="tt-field-error">{errMsg('stockQuantity')}</span>}
        </label>
      </div>

      <ImageUploadZone
        images={variant.images || []}
        onChange={updateImages}
        maxCount={6}
        onUploadingChange={onUploadingChange}
      />

      {canRemove && (
        <button type="button" className="pm-variant-remove" onClick={() => onRemove(index)} aria-label="Xóa phiên bản">
          <IconX size={13} /> Xóa phiên bản này
        </button>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   DIALOG THÊM / SỬA SẢN PHẨM
═══════════════════════════════════════════════ */
function mapDetailToVariants(detail) {
  const rawVariants = Array.isArray(detail?.variants) ? detail.variants : [];
  const allImages = Array.isArray(detail?.images) ? detail.images : [];

  if (!rawVariants.length) {
    return [{
      id: undefined,
      sku: '',
      name: '',
      color: '',
      colorHex: '#1c1c1c',
      switchName: '',
      price: '',
      compareAtPrice: '',
      stockQuantity: 0,
      status: 'ACTIVE',
      images: allImages.map(normalizeImageItem).filter(Boolean),
    }];
  }

  return rawVariants.map((v, idx) => {
    const attrs = v.attributes || {};
    const vImages = allImages
      .filter((img) => img.variantId === v.id || (idx === 0 && !img.variantId))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map(normalizeImageItem)
      .filter(Boolean);

    const fallbackVImgs = Array.isArray(v.images)
      ? v.images.map(normalizeImageItem).filter(Boolean)
      : [];

    return {
      id: v.id,
      sku: v.sku || '',
      name: v.name || '',
      color: attrs.color || v.color || '',
      colorHex: attrs.colorHex || v.colorHex || '#1c1c1c',
      switchName: attrs.switch || v.switchName || '',
      price: v.price ?? '',
      compareAtPrice: v.compareAtPrice ?? '',
      stockQuantity: v.stockQuantity ?? v.stock ?? 0,
      status: v.status || 'ACTIVE',
      images: vImages.length ? vImages : fallbackVImgs,
    };
  });
}

function ProductDialog({ product, categories, brands, onClose, onSave }) {
  const isEdit = Boolean(product?.id);
  const specs = product?.specifications || {};

  const [form, setForm] = useState({
    name: product?.name || '',
    slug: product?.slug || '',
    categoryId: product?.categoryId ? String(product.categoryId) : '',
    brandId: product?.brandId ? String(product.brandId) : (brands[0]?.id ? String(brands[0].id) : ''),
    layout: specs.layout || product?.layout || '',
    connection: specs.connection || specs.connectionType || product?.connection || '',
    switchType: specs.switchType || product?.switch || '',
    hz: specs.hz || specs.pollingRate || specs.frequency || product?.hz || '',
    tagline: specs.tagline || product?.tagline || '',
    material: specs.material || '',
    profile: specs.profile || '',
    printMethod: specs.printMethod || specs.printingMethod || '',
    badge: specs.badge || '',
    description: product?.description || '',
    status: product?.status || 'ACTIVE',
  });

  const selectedCategory = useMemo(
    () => categories.find((c) => String(c.id) === String(form.categoryId)) || null,
    [categories, form.categoryId]
  );
  const categoryKind = getCategoryKind(selectedCategory);

  const [variants, setVariants] = useState(() => mapDetailToVariants(product));
  const [saving, setSaving] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleUploadingChange = useCallback((isUploading) => {
    setUploadingCount((c) => Math.max(0, c + (isUploading ? 1 : -1)));
  }, []);

  const updateForm = (key) => (e) => {
    setFieldErrors((fe) => {
      if (!fe[key]) return fe;
      const next = { ...fe };
      delete next[key];
      return next;
    });
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };

  const updateVariant = (index, updated) => {
    setFieldErrors((fe) => {
      const prefix = `v_${index}_`;
      const hasKey = Object.keys(fe).some((k) => k.startsWith(prefix));
      if (!hasKey) return fe;
      const next = { ...fe };
      Object.keys(next).forEach((k) => { if (k.startsWith(prefix)) delete next[k]; });
      return next;
    });
    setVariants((vs) => vs.map((v, i) => (i === index ? updated : v)));
  };

  const addVariant = () =>
    setVariants((vs) => [
      ...vs,
      {
        id: undefined,
        sku: '',
        name: '',
        color: '',
        colorHex: '#1c1c1c',
        switchName: '',
        price: '',
        compareAtPrice: '',
        stockQuantity: 0,
        status: 'ACTIVE',
        images: [],
      },
    ]);

  const removeVariant = (index) =>
    setVariants((vs) => vs.filter((_, i) => i !== index));

  const validateSingleField = (key) => {
    if (key === 'name') {
      const n = form.name.trim();
      return n.length < 2 || n.length > 255 ? 'Tên sản phẩm phải từ 2 đến 255 ký tự.' : '';
    }
    if (key === 'slug') {
      const s = form.slug.trim();
      return s.length < 2 || s.length > 280 || !/^[a-z0-9-]+$/.test(s)
        ? 'Slug phải từ 2 đến 280 ký tự và chỉ chứa a-z, 0-9, -.' : '';
    }
    if (key === 'categoryId') {
      return !form.categoryId ? 'Vui lòng chọn danh mục sản phẩm.' : '';
    }
    if (key === 'badge') {
      return form.badge.trim().length > 500 ? 'Badge tối đa 500 ký tự.' : '';
    }
    if (key === 'status') {
      return !['ACTIVE', 'INACTIVE'].includes(form.status) ? 'Trạng thái không hợp lệ.' : '';
    }
    if (key.startsWith('v_')) {
      const parts = key.split('_');
      const idx = Number(parts[1]);
      const field = parts.slice(2).join('_');
      const v = variants[idx];
      if (!v) return '';
      if (field === 'sku') {
        const sku = (v.sku || '').trim();
        if (sku.length < 2 || sku.length > 80 || !/^[A-Za-z0-9_-]+$/.test(sku)) {
          return 'SKU phải từ 2 đến 80 ký tự (A-Z, a-z, 0-9, -, _).';
        }
        const dup = variants.some((other, j) => j !== idx && (other.sku || '').trim().toUpperCase() === sku.toUpperCase());
        return dup ? `Mã SKU "${sku}" bị trùng giữa các phiên bản.` : '';
      }
      if (field === 'name') return (v.name || '').trim().length > 255 ? 'Tên phiên bản tối đa 255 ký tự.' : '';
      if (field === 'status') return !['ACTIVE', 'INACTIVE'].includes(v.status || 'ACTIVE') ? 'Trạng thái không hợp lệ.' : '';
      if (field === 'color') {
        const c = (v.color || '').trim();
        return c.length < 1 || c.length > 100 ? 'Tên màu sắc phải từ 1 đến 100 ký tự.' : '';
      }
      if (field === 'colorHex') {
        return !/^#[0-9a-fA-F]{6}$/.test((v.colorHex || '').trim()) ? 'Mã màu HEX phải đúng định dạng #RRGGBB.' : '';
      }
      if (field === 'switchName') return (v.switchName || '').trim().length > 100 ? 'Chi tiết switch tối đa 100 ký tự.' : '';
      if (field === 'price') {
        const p = Number(v.price);
        return v.price === '' || v.price == null || Number.isNaN(p) || p <= 0 || p > 9999999999999
          ? 'Giá bán phải > 0 và tối đa 9,999,999,999,999.' : '';
      }
      if (field === 'compareAtPrice') {
        if (v.compareAtPrice === '' || v.compareAtPrice == null) return '';
        const p = Number(v.price);
        const cmp = Number(v.compareAtPrice);
        return Number.isNaN(cmp) || cmp <= 0 || cmp > 9999999999999 || (!Number.isNaN(p) && cmp < p)
          ? 'Giá gốc phải > 0, ≥ giá bán và tối đa 9,999,999,999,999.' : '';
      }
      if (field === 'stockQuantity') {
        const stockStr = String(v.stockQuantity ?? '').trim();
        const stock = Number(stockStr);
        return stockStr === '' || !Number.isInteger(stock) || stock < 0 || stock > 2147483647
          ? 'Tồn kho phải là số nguyên từ 0 đến 2,147,483,647.' : '';
      }
    }
    return '';
  };

  const handleFieldBlur = (key) => {
    const msg = validateSingleField(key);
    setFieldErrors((fe) => ({ ...fe, [key]: msg }));
  };

  const handleNameBlur = () => {
    if (!form.slug && form.name) {
      setForm((f) => ({ ...f, slug: toSlug(f.name) }));
    }
    handleFieldBlur('name');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const errs = {};
    const messages = [];
    const addErr = (key, msg) => {
      errs[key] = msg;
      if (!messages.includes(msg)) messages.push(msg);
    };

    const name = form.name.trim();
    if (name.length < 2 || name.length > 255) {
      addErr('name', 'Tên sản phẩm phải từ 2 đến 255 ký tự và không chỉ chứa khoảng trắng.');
    }
    const slug = form.slug.trim();
    if (slug.length < 2 || slug.length > 280 || !/^[a-z0-9-]+$/.test(slug)) {
      addErr('slug', 'Slug phải từ 2 đến 280 ký tự và chỉ chứa a-z, 0-9, -.');
    }
    if (!form.categoryId) {
      addErr('categoryId', 'Vui lòng chọn danh mục sản phẩm.');
    }
    if (form.badge.trim().length > 500) {
      addErr('badge', 'Badge sản phẩm tối đa 500 ký tự.');
    }
    if (!['ACTIVE', 'INACTIVE'].includes(form.status)) {
      addErr('status', 'Trạng thái sản phẩm chỉ được chọn ACTIVE hoặc INACTIVE.');
    }

    if (variants.length === 0) {
      messages.push('Cần ít nhất một phiên bản sản phẩm.');
    }

    const skuSet = new Set();
    variants.forEach((v, idx) => {
      const sku = (v.sku || '').trim();
      if (sku.length < 2 || sku.length > 80 || !/^[A-Za-z0-9_-]+$/.test(sku)) {
        addErr(`v_${idx}_sku`, 'SKU phải từ 2 đến 80 ký tự và chỉ chứa A-Z, a-z, 0-9, -, _.');
      } else {
        const upperSku = sku.toUpperCase();
        if (skuSet.has(upperSku)) {
          addErr(`v_${idx}_sku`, `Mã SKU "${sku}" bị trùng giữa các phiên bản.`);
        }
        skuSet.add(upperSku);
      }

      if ((v.name || '').trim().length > 255) {
        addErr(`v_${idx}_name`, 'Tên phiên bản tối đa 255 ký tự.');
      }
      if (!['ACTIVE', 'INACTIVE'].includes(v.status || 'ACTIVE')) {
        addErr(`v_${idx}_status`, 'Trạng thái phiên bản chỉ được chọn ACTIVE hoặc INACTIVE.');
      }

      const color = (v.color || '').trim();
      if (color.length < 1 || color.length > 100) {
        addErr(`v_${idx}_color`, 'Tên màu sắc phải từ 1 đến 100 ký tự.');
      }

      const colorHex = (v.colorHex || '').trim();
      if (!/^#[0-9a-fA-F]{6}$/.test(colorHex)) {
        addErr(`v_${idx}_colorHex`, 'Mã màu HEX phải đúng định dạng #RRGGBB.');
      }

      if ((v.switchName || '').trim().length > 100) {
        addErr(`v_${idx}_switchName`, 'Chi tiết switch tối đa 100 ký tự.');
      }

      const price = Number(v.price);
      if (v.price === '' || v.price == null || Number.isNaN(price) || price <= 0 || price > 9999999999999) {
        addErr(`v_${idx}_price`, 'Giá bán phải là số lớn hơn 0 và tối đa 9,999,999,999,999.');
      }

      if (v.compareAtPrice !== '' && v.compareAtPrice != null) {
        const cmp = Number(v.compareAtPrice);
        if (Number.isNaN(cmp) || cmp <= 0 || cmp > 9999999999999 || (!Number.isNaN(price) && cmp < price)) {
          addErr(`v_${idx}_compareAtPrice`, 'Giá gốc phải > 0, ≥ giá bán và tối đa 9,999,999,999,999.');
        }
      }

      const stockStr = String(v.stockQuantity ?? '').trim();
      const stock = Number(stockStr);
      if (stockStr === '' || !Number.isInteger(stock) || stock < 0 || stock > 2147483647) {
        addErr(`v_${idx}_stockQuantity`, 'Tồn kho phải là số nguyên từ 0 đến 2,147,483,647.');
      }
    });

    if (Object.keys(errs).length > 0 || messages.length > 0) {
      setFieldErrors(errs);
      setError(messages[0] || 'Vui lòng kiểm tra lại các trường đánh dấu đỏ.');
      return;
    }

    if (uploadingCount > 0) {
      setError('Vui lòng đợi ảnh tải lên Cloudinary hoàn tất trước khi lưu.');
      return;
    }

    const allImgs = variants.flatMap((v) => (v.images || []).map(normalizeImageItem).filter(Boolean));
    if (allImgs.some((img) => img.imageUrl.startsWith('blob:'))) {
      setError('Ảnh chưa được tải lên Cloudinary. Vui lòng thử tải lại ảnh.');
      return;
    }

    setSaving(true);
    try {
      const builtVariants = variants.map((v) => {
        const displayName =
          v.name?.trim() ||
          [v.color?.trim(), v.switchName?.trim()].filter(Boolean).join(' / ');
        return {
          ...(v.id ? { id: v.id } : {}),
          sku: v.sku.trim(),
          name: displayName,
          attributes: {
            color: v.color.trim(),
            colorHex: v.colorHex || '#1c1c1c',
            ...(v.switchName?.trim() ? { switch: v.switchName.trim() } : {}),
          },
          price: Number(v.price),
          compareAtPrice: v.compareAtPrice !== '' && v.compareAtPrice != null
            ? Number(v.compareAtPrice)
            : null,
          stockQuantity: Number(v.stockQuantity ?? 0),
          status: v.status || 'ACTIVE',
        };
      });

      const builtImages = [];
      let order = 0;
      variants.forEach((v) => {
        (v.images || []).forEach((rawImg) => {
          const img = normalizeImageItem(rawImg);
          if (!img) return;
          builtImages.push({
            imageUrl: img.imageUrl,
            ...(img.publicId ? { publicId: img.publicId } : {}),
            isPrimary: order === 0,
            sortOrder: order,
            ...(v.id ? { variantId: v.id } : { variantSku: v.sku.trim() }),
          });
          order += 1;
        });
      });

      const specifications = {};
      if (form.badge.trim()) specifications.badge = form.badge.trim();
      if (categoryKind === 'keyboard') {
        if (form.layout) specifications.layout = form.layout;
        if (form.connection) specifications.connection = form.connection;
        if (form.switchType) specifications.switchType = form.switchType;
        if (form.hz.trim()) specifications.hz = form.hz.trim();
        if (form.tagline.trim()) specifications.tagline = form.tagline.trim();
      } else if (categoryKind === 'keycap') {
        if (form.material) specifications.material = form.material;
        if (form.profile) specifications.profile = form.profile;
        if (form.printMethod) specifications.printMethod = form.printMethod;
      }

      const payload = {
        categoryId: Number(form.categoryId),
        ...(form.brandId ? { brandId: Number(form.brandId) } : {}),
        name: form.name.trim(),
        slug: form.slug.trim(),
        badge: form.badge.trim() || null,
        description: form.description.trim(),
        specifications,
        status: form.status,
        variants: builtVariants,
        ...(builtImages.length > 0 || isEdit ? { images: builtImages } : {}),
      };

      if (isEdit) {
        await adminProductService.updateProduct(product.id, payload);
      } else {
        await adminProductService.createProduct(payload);
      }

      onSave(isEdit ? 'Đã cập nhật sản phẩm.' : 'Đã thêm sản phẩm mới.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pm-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}>
      <form className="pm-dialog pm-dialog-wide" onSubmit={submit} noValidate aria-labelledby="pm-dialog-title">
        <div className="pm-dialog-heading">
          <h2 id="pm-dialog-title">{isEdit ? `Chỉnh sửa: ${product.name}` : 'Thêm sản phẩm mới'}</h2>
          <button type="button" className="pm-icon-button" onClick={onClose} disabled={saving} aria-label="Đóng">
            <IconX size={18} />
          </button>
        </div>

        <div className="pm-dialog-body">
          {/* ── Cột trái: thông tin cơ bản ── */}
          <div className="pm-dialog-col">
            <fieldset className="pm-fieldset">
              <legend>Thông tin cơ bản</legend>

              <label>
                <span style={{ display: 'flex' }}>
                  Tên sản phẩm <span className="pm-req">*</span>
                </span>
                <input
                  className={fieldErrors.name ? 'pm-input-invalid' : undefined}
                  required
                  autoFocus
                  maxLength={255}
                  value={form.name}
                  onChange={updateForm('name')}
                  onBlur={handleNameBlur}
                  placeholder="Ví dụ: THREAD Magnetic Switch"
                />
                {fieldErrors.name && <span className="tt-field-error">{fieldErrors.name}</span>}
              </label>

              <label>
                <span style={{ display: 'flex' }}>
                  Đường dẫn (slug) <span className="pm-req">*</span>
                </span>
                <input
                  className={fieldErrors.slug ? 'pm-input-invalid' : undefined}
                  required
                  maxLength={280}
                  value={form.slug}
                  onChange={updateForm('slug')}
                  onBlur={() => handleFieldBlur('slug')}
                  placeholder="thread-magnetic-switch"
                />
                {fieldErrors.slug && <span className="tt-field-error">{fieldErrors.slug}</span>}
              </label>

              <div className="pm-form-grid">
                <label>
                  Thương hiệu
                  <select value={form.brandId} onChange={updateForm('brandId')}>
                    <option value="">— Chọn thương hiệu —</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span style={{ display: 'flex' }}>
                    Danh mục <span className="pm-req">*</span>
                  </span>
                  <select className={fieldErrors.categoryId ? 'pm-input-invalid' : undefined} value={form.categoryId} onChange={updateForm('categoryId')} onBlur={() => handleFieldBlur('categoryId')} required>
                    <option value="">— Chọn danh mục —</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  {fieldErrors.categoryId && <span className="tt-field-error">{fieldErrors.categoryId}</span>}
                </label>
              </div>

              {categoryKind === 'keyboard' && (
                <>
                  <div className="pm-form-grid pm-form-grid-3">
                    <label>
                      Layout
                      <select value={form.layout} onChange={updateForm('layout')}>
                        <option value="">— Chọn —</option>
                        {LAYOUTS.map((l) => <option key={l} value={l}>{l}</option>)}
                      </select>
                    </label>
                    <label>
                      Kết nối
                      <select value={form.connection} onChange={updateForm('connection')}>
                        <option value="">— Chọn —</option>
                        {CONNECTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </label>
                    <label>
                      Loại Switch
                      <select value={form.switchType} onChange={updateForm('switchType')}>
                        <option value="">— Chọn —</option>
                        {SWITCH_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </label>
                  </div>
                  <div className="pm-form-grid">
                    <label>
                      Tần số (Hz)
                      <input
                        list="pm-hz-suggestions"
                        value={form.hz}
                        onChange={updateForm('hz')}
                        placeholder="Ví dụ: 1000Hz, 8000Hz"
                      />
                      <datalist id="pm-hz-suggestions">
                        {POLLING_RATES.map((rate) => (
                          <option key={rate} value={rate} />
                        ))}
                      </datalist>
                    </label>
                    <label>
                      Tagline
                      <input
                        value={form.tagline}
                        onChange={updateForm('tagline')}
                        placeholder="Ví dụ: GÕ CHẤT. CHƠI KHÁC."
                      />
                    </label>
                  </div>
                </>
              )}

              {categoryKind === 'keycap' && (
                <div className="pm-form-grid pm-form-grid-3">
                  <label>
                    Chất liệu
                    <select value={form.material} onChange={updateForm('material')}>
                      <option value="">— Chọn —</option>
                      {KEYCAP_MATERIALS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </label>
                  <label>
                    Profile
                    <select value={form.profile} onChange={updateForm('profile')}>
                      <option value="">— Chọn —</option>
                      {KEYCAP_PROFILES.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </label>
                  <label>
                    Phương pháp in
                    <select value={form.printMethod} onChange={updateForm('printMethod')}>
                      <option value="">— Chọn —</option>
                      {KEYCAP_PRINT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                    </select>
                  </label>
                </div>
              )}

              <div className="pm-form-grid">
                <label>
                  Badge sản phẩm
                  <input
                    className={fieldErrors.badge ? 'pm-input-invalid' : undefined}
                    maxLength={500}
                    list="pm-badge-suggestions"
                    value={form.badge}
                    onChange={updateForm('badge')}
                    onBlur={() => handleFieldBlur('badge')}
                    placeholder="Ví dụ: MỚI RA MẮT, HOT..."
                  />
                  {fieldErrors.badge && <span className="tt-field-error">{fieldErrors.badge}</span>}
                  <datalist id="pm-badge-suggestions">
                    {BADGE_SUGGESTIONS.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </label>
                <label>
                  Trạng thái hiển thị
                  <select className={fieldErrors.status ? 'pm-input-invalid' : undefined} value={form.status} onChange={updateForm('status')}>
                    <option value="ACTIVE">Đang hiển thị (ACTIVE)</option>
                    <option value="INACTIVE">Ngừng bán (INACTIVE)</option>
                  </select>
                </label>
              </div>

              <label>
                Mô tả chi tiết
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={updateForm('description')}
                  placeholder="Mô tả đầy đủ hiển thị trên trang chi tiết sản phẩm..."
                />
              </label>
            </fieldset>
          </div>

          {/* ── Cột phải: variants ── */}
          <div className="pm-dialog-col">
            <fieldset className="pm-fieldset pm-fieldset-variants">
              <legend>Phiên bản ({variants.length})</legend>

              <div className="pm-variants-list">
                {variants.map((v, i) => (
                  <VariantItem
                    key={v.id || `new-${i}`}
                    variant={v}
                    index={i}
                    onChange={updateVariant}
                    onRemove={removeVariant}
                    canRemove={variants.length > 1}
                    onUploadingChange={handleUploadingChange}
                    errors={fieldErrors}
                    onBlurField={handleFieldBlur}
                  />
                ))}
              </div>

              <button type="button" className="pm-button secondary pm-add-variant" onClick={addVariant}>
                <IconPlus size={12} /> Thêm phiên bản
              </button>
            </fieldset>

            {variants.some((v) => v.colorHex) && (
              <div className="pm-swatch-preview">
                <span className="pm-swatch-preview-label">Xem trước màu sắc:</span>
                <div className="pm-swatch-dots">
                  {variants.map((v, i) => (
                    <span
                      key={i}
                      className="pm-swatch-dot pm-swatch-dot-lg"
                      style={{ background: v.colorHex || '#ccc' }}
                      title={v.color || `Màu ${i + 1}`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {error && <p className="pm-dialog-error">{error}</p>}

        <div className="pm-dialog-actions">
          <button type="button" className="pm-button secondary" onClick={onClose} disabled={saving}>Hủy</button>
          <button className="pm-button primary" type="submit" disabled={saving || uploadingCount > 0}>
            {saving
              ? <><IconLoader2 size={15} className="pm-spin" /> Đang lưu...</>
              : uploadingCount > 0
                ? <><IconLoader2 size={15} className="pm-spin" /> Đang tải ảnh...</>
                : isEdit ? 'Lưu thay đổi' : 'Thêm sản phẩm'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   TRANG CHÍNH
═══════════════════════════════════════════════ */
export default function AdminProductManagement() {
  const [products, setProducts] = useState([]);
  const [summary, setSummary] = useState({
    allProducts: 0,
    activeProducts: 0,
    inactiveProducts: 0,
    inStockProducts: 0,
    lowStockProducts: 0,
    outOfStockProducts: 0,
  });
  const [pageInfo, setPageInfo] = useState({
    pageNumber: 0,
    pageSize: 8,
    totalElements: 0,
    totalPages: 1,
    last: true,
  });

  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('newest');
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(0);
  const pageSize = 8;

  const [selectedIds, setSelectedIds] = useState([]);
  const [dialogProduct, setDialogProduct] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [notice, setNotice] = useState('');

  // Debounce tìm kiếm 350ms
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(0);
    }, 350);
    return () => clearTimeout(t);
  }, [query]);

  // Nạp options danh mục & thương hiệu
  useEffect(() => {
    adminProductService
      .getOptions()
      .then(({ categories: cats, brands: brs }) => {
        setCategories(cats);
        setBrands(brs);
      })
      .catch((err) => {
        console.warn('Không thể tải tùy chọn danh mục/thương hiệu:', err.message);
      });
  }, []);

  const sortParams = useMemo(() => {
    if (sort === 'oldest') return { sortBy: 'createdAt', sortDirection: 'asc' };
    if (sort === 'name-asc') return { sortBy: 'name', sortDirection: 'asc' };
    if (sort === 'id-desc') return { sortBy: 'id', sortDirection: 'desc' };
    return { sortBy: 'createdAt', sortDirection: 'desc' };
  }, [sort]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminProductService.getProducts({
        page,
        size: pageSize,
        sortBy: sortParams.sortBy,
        sortDirection: sortParams.sortDirection,
        search: debouncedQuery || undefined,
        categoryId: categoryId !== 'all' ? Number(categoryId) : undefined,
        status: status !== 'all' ? status : undefined,
        stockStatus: tab !== 'all' ? tab : undefined,
      });

      setProducts(Array.isArray(res.products?.content) ? res.products.content : []);
      setPageInfo({
        pageNumber: res.products?.pageNumber ?? page,
        pageSize: res.products?.pageSize ?? pageSize,
        totalElements: res.products?.totalElements ?? 0,
        totalPages: Math.max(1, res.products?.totalPages ?? 1),
        last: Boolean(res.products?.last),
      });
      setSummary(res.summary);
    } catch (err) {
      setNotice(`Lỗi tải sản phẩm: ${getApiErrorMessage(err)}`);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, sortParams, debouncedQuery, categoryId, status, tab]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  /* ── Mở modal sửa (lấy chi tiết từ GET /api/admin/products/{id}) ── */
  const openEditModal = async (p) => {
    setLoadingDetail(true);
    try {
      const detail = await adminProductService.getProductDetail(p.id);
      setDialogProduct(detail);
      setDialogOpen(true);
    } catch (err) {
      setNotice(`Không thể tải chi tiết sản phẩm: ${getApiErrorMessage(err)}`);
    } finally {
      setLoadingDetail(false);
    }
  };

  /* ── Checkbox ── */
  const allVisibleSelected =
    products.length > 0 && products.every((p) => selectedIds.includes(p.id));
  const toggleAllVisible = () => {
    setSelectedIds((cur) =>
      allVisibleSelected
        ? cur.filter((id) => !products.some((p) => p.id === id))
        : [...new Set([...cur, ...products.map((p) => p.id)])]
    );
  };
  const toggleSelect = (id) =>
    setSelectedIds((cur) => (cur.includes(id) ? cur.filter((i) => i !== id) : [...cur, id]));

  /* ── Xóa ── */
  const deleteProduct = async (p) => {
    if (!window.confirm(`Bạn có chắc muốn xóa sản phẩm "${p.name}" không?`)) return;
    try {
      await adminProductService.deleteProduct(p.id);
      setSelectedIds((cur) => cur.filter((id) => id !== p.id));
      setNotice(`Đã xóa sản phẩm "${p.name}".`);
      fetchProducts();
    } catch (err) {
      setNotice(`Không thể xóa: ${getApiErrorMessage(err)}`);
    }
  };

  /* ── Toggle ACTIVE / INACTIVE qua PUT /api/admin/products/{id} ── */
  const toggleStatus = async (p) => {
    const newStatus = p.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await adminProductService.updateProduct(p.id, {
        categoryId: p.categoryId,
        ...(p.brandId ? { brandId: p.brandId } : {}),
        name: p.name,
        slug: p.slug,
        status: newStatus,
      });
      setNotice(
        newStatus === 'ACTIVE'
          ? `Đã hiển thị sản phẩm "${p.name}".`
          : `Đã chuyển "${p.name}" sang ngừng bán.`
      );
      fetchProducts();
    } catch (err) {
      setNotice(`Lỗi cập nhật trạng thái: ${getApiErrorMessage(err)}`);
    }
  };

  /* ── Stats từ backend summary ── */
  const stats = [
    { label: 'Tổng sản phẩm', value: summary.allProducts ?? 0, note: 'Tất cả danh mục', Icon: IconPackage },
    { label: 'Đang hiển thị', value: summary.activeProducts ?? 0, note: `${summary.inactiveProducts ?? 0} ngừng bán`, Icon: IconEye },
    { label: 'Sắp hết hàng', value: summary.lowStockProducts ?? 0, note: 'Tồn kho ACTIVE từ 1 đến 5', Icon: IconPackages, alert: true },
    { label: 'Hết hàng', value: summary.outOfStockProducts ?? 0, note: 'Cần bổ sung tồn kho', Icon: IconPackageOff, alert: true },
  ];

  const handleSave = (msg) => {
    setDialogOpen(false);
    setNotice(msg);
    fetchProducts();
  };

  const exportCsv = () => {
    const target = selectedIds.length
      ? products.filter((p) => selectedIds.includes(p.id))
      : products;
    const rows = [
      ['ID', 'Tên sản phẩm', 'Slug', 'Danh mục', 'Thương hiệu', 'Số phiên bản', 'Giá từ', 'Tồn kho', 'Trạng thái', 'Tình trạng kho'],
      ...target.map((p) => [
        p.id,
        p.name,
        p.slug,
        p.categoryName || '',
        p.brandName || '',
        p.variantCount ?? 0,
        p.minPrice ?? 0,
        p.stockQuantity ?? 0,
        p.status,
        p.stockStatus,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = '8threadtech-san-pham.csv'; a.click();
    URL.revokeObjectURL(url);
    setNotice(`Đã xuất ${target.length} sản phẩm.`);
  };

  const startItem = pageInfo.totalElements === 0 ? 0 : pageInfo.pageNumber * pageInfo.pageSize + 1;
  const endItem = Math.min((pageInfo.pageNumber + 1) * pageInfo.pageSize, pageInfo.totalElements);

  return (
    <div className="pm-dashboard">
      <AdminSidebar />
      <main className="pm-main">
        <header className="pm-topbar">
          <span>8ThreadTech</span>
          <span className="pm-slash">/</span>
          <strong>Sản phẩm</strong>
        </header>

        <div className="pm-content">
          <div className="pm-title-row">
            <h1>Quản lý sản phẩm</h1>
            <div className="pm-actions">
              <button className="pm-button secondary" onClick={exportCsv}>
                <IconDownload size={16} />Xuất file
              </button>
              <button
                className="pm-button primary"
                onClick={() => { setDialogProduct(null); setDialogOpen(true); }}
              >
                <IconPlus size={17} />Thêm sản phẩm
              </button>
            </div>
          </div>

          <section className="pm-stats" aria-label="Tổng quan sản phẩm">
            {stats.map(({ label, value, note, Icon, alert }) => (
              <article className="pm-stat" key={label}>
                <div className="pm-stat-label">
                  <span>{label}</span>
                  <Icon size={17} stroke={1.5} />
                </div>
                <strong>{loading && !summary.allProducts ? '—' : value}</strong>
                <small className={alert ? 'alert' : ''}>{note}</small>
              </article>
            ))}
          </section>

          <section className="pm-table-panel" aria-label="Danh sách sản phẩm">
            <div className="pm-tabs" role="tablist">
              {[
                ['all', 'Tất cả', summary.allProducts ?? 0],
                ['IN_STOCK', 'Còn hàng', summary.inStockProducts ?? 0],
                ['LOW_STOCK', 'Sắp hết', summary.lowStockProducts ?? 0],
                ['OUT_OF_STOCK', 'Hết hàng', summary.outOfStockProducts ?? 0],
              ].map(([key, label, count]) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={tab === key}
                  className={tab === key ? 'selected' : ''}
                  onClick={() => { setTab(key); setPage(0); }}
                >
                  {label}<span>{count}</span>
                </button>
              ))}
            </div>

            <div className="pm-filters">
              <label className="pm-search">
                <IconSearch size={16} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm theo tên sản phẩm..."
                  aria-label="Tìm sản phẩm"
                />
              </label>
              <label>
                <span className="sr-only">Danh mục</span>
                <select value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(0); }}>
                  <option value="all">Tất cả danh mục</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <IconChevronDown size={14} />
              </label>
              <label>
                <span className="sr-only">Trạng thái</span>
                <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }}>
                  <option value="all">Tất cả trạng thái</option>
                  <option value="ACTIVE">Đang hiển thị</option>
                  <option value="INACTIVE">Ngừng bán</option>
                </select>
                <IconChevronDown size={14} />
              </label>
              <label>
                <span className="sr-only">Sắp xếp</span>
                <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(0); }}>
                  <option value="newest">Mới nhất</option>
                  <option value="oldest">Cũ nhất</option>
                  <option value="name-asc">Tên: A → Z</option>
                  <option value="id-desc">ID giảm dần</option>
                </select>
                <IconChevronDown size={14} />
              </label>
            </div>

            <div className="pm-table-scroll">
              {loading ? (
                <div className="pm-loading"><IconLoader2 size={28} className="pm-spin" /> Đang tải sản phẩm...</div>
              ) : (
                <table className="pm-table">
                  <thead>
                    <tr>
                      <th className="pm-check-cell">
                        <input
                          type="checkbox"
                          checked={allVisibleSelected}
                          onChange={toggleAllVisible}
                          aria-label="Chọn tất cả"
                        />
                      </th>
                      <th>Sản phẩm</th>
                      <th>Phiên bản &amp; Ảnh</th>
                      <th>Danh mục</th>
                      <th>Thương hiệu</th>
                      <th className="align-right">Giá từ</th>
                      <th className="align-right">Tồn kho</th>
                      <th>Trạng thái</th>
                      <th className="align-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => {
                      const stockInfo = STOCK_LABEL[p.stockStatus] || STOCK_LABEL.IN_STOCK;
                      const isPublished = p.status === 'ACTIVE';
                      return (
                        <tr key={p.id}>
                          <td className="pm-check-cell">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(p.id)}
                              onChange={() => toggleSelect(p.id)}
                              aria-label={`Chọn ${p.name}`}
                            />
                          </td>

                          <td>
                            <div className="pm-product-cell">
                              <AdminProductThumb imageUrl={p.imageUrl} name={p.name} />
                              <span className="pm-product-copy">
                                <strong>{p.name}</strong>
                                <small className="pm-slug">{p.slug}</small>
                              </span>
                            </div>
                          </td>

                          <td>
                            <div className="pm-variants-cell">
                              <small>{p.variantCount ?? 0} phiên bản · {p.imageCount ?? 0} ảnh</small>
                            </div>
                          </td>

                          <td className="pm-muted">{p.categoryName || '—'}</td>
                          <td className="pm-muted">{p.brandName || '—'}</td>

                          <td className="align-right pm-price">
                            {formatPrice(p.minPrice)}
                            {p.minCompareAtPrice != null && p.minCompareAtPrice > (p.minPrice || 0) && (
                              <small className="pm-old-price">{formatPrice(p.minCompareAtPrice)}</small>
                            )}
                          </td>

                          <td className="align-right pm-muted">
                            {p.stockQuantity ?? 0}
                          </td>

                          <td>
                            <div className="pm-status-cell">
                              <span className={`pm-published ${isPublished ? '' : 'draft'}`}>
                                <i />{isPublished ? 'Đang hiển thị' : 'Ngừng bán'}
                              </span>
                              <span className={`pm-stock-badge ${stockInfo.cls}`}>
                                {stockInfo.text}
                              </span>
                            </div>
                          </td>

                          <td>
                            <div className="pm-row-actions">
                              <button
                                className="pm-icon-button"
                                title="Chỉnh sửa"
                                disabled={loadingDetail}
                                onClick={() => openEditModal(p)}
                              >
                                <IconPencil size={15} />
                              </button>
                              <button
                                className="pm-icon-button"
                                title={isPublished ? 'Ngừng bán' : 'Hiển thị lên cửa hàng'}
                                onClick={() => toggleStatus(p)}
                              >
                                {isPublished ? <IconEyeOff size={15} /> : <IconEye size={15} />}
                              </button>
                              <button
                                className="pm-icon-button pm-icon-delete"
                                title="Xóa sản phẩm"
                                onClick={() => deleteProduct(p)}
                              >
                                <IconTrash size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {!products.length && (
                      <tr>
                        <td colSpan="9" className="pm-empty">
                          Không tìm thấy sản phẩm phù hợp với bộ lọc.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>

            <div className="pm-pagination">
              <span>
                {pageInfo.totalElements
                  ? `${startItem}–${endItem} / ${pageInfo.totalElements} sản phẩm`
                  : '0 sản phẩm'}
              </span>
              <div>
                <small>{pageInfo.pageSize} / trang</small>
                <button
                  aria-label="Trang trước"
                  disabled={page <= 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  <IconChevronLeft size={15} />
                </button>
                <button className="current" aria-current="page">
                  {pageInfo.pageNumber + 1} / {pageInfo.totalPages}
                </button>
                <button
                  className="pm-next"
                  disabled={pageInfo.last || page + 1 >= pageInfo.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Trang sau <IconChevronRight size={14} />
                </button>
              </div>
            </div>
          </section>

          <p className="pm-updated">Dữ liệu trực tiếp từ /api/admin/products</p>
        </div>
      </main>

      {dialogOpen && (
        <ProductDialog
          product={dialogProduct}
          categories={categories}
          brands={brands}
          onClose={() => setDialogOpen(false)}
          onSave={handleSave}
        />
      )}

      {notice && (
        <div className="pm-toast" role="status">
          {notice}
          <button onClick={() => setNotice('')} aria-label="Đóng thông báo">
            <IconX size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
