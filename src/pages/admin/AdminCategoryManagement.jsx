import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  IconAdjustments, IconChevronDown, IconChevronLeft, IconChevronRight,
  IconDots, IconEye, IconEyeOff, IconFolder,
  IconPackage, IconPencil, IconPlus, IconSearch,
  IconX,
} from '@tabler/icons-react';
import AdminSidebar from '../../components/admin/AdminSidebar.jsx';
import { categoryService } from '../../services/categoryService.js';
import './AdminCategoryManagement.css';

const slugify = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLocaleLowerCase('vi').trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function formatLastUpdated(date) {
  if (!date) return 'Đang đồng bộ dữ liệu...';
  const time = date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
  const day = date.toLocaleDateString('vi-VN');
  return `Cập nhật lần cuối lúc ${time}, ${day} • Múi giờ Việt Nam (GMT+7)`;
}

function CategoryDialog({ category, parentOptions = [], onClose, onSave }) {
  const [form, setForm] = useState(category || { name: '', description: '', slug: '', parentId: null, products: 0, published: true });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');

  const clearErr = (key) => {
    setFieldErrors((fe) => {
      if (!fe[key]) return fe;
      const next = { ...fe };
      delete next[key];
      return next;
    });
  };

  const validateCategoryField = (key, currentForm = form) => {
    if (key === 'name') {
      const name = (currentForm.name || '').trim();
      if (name.length < 2 || name.length > 120) {
        return 'Tên danh mục phải từ 2 đến 120 ký tự và không chỉ chứa khoảng trắng.';
      }
      return '';
    }
    if (key === 'slug') {
      const slug = (currentForm.slug || slugify(currentForm.name || '')).trim();
      if (slug.length < 2 || slug.length > 150 || !/^[a-z0-9-]+$/.test(slug)) {
        return 'Slug phải từ 2 đến 150 ký tự và chỉ chứa a-z, 0-9, -.';
      }
      return '';
    }
    if (key === 'description') {
      if ((currentForm.description || '').trim().length > 500) {
        return 'Mô tả danh mục tối đa 500 ký tự.';
      }
      return '';
    }
    return '';
  };

  const handleBlur = (key) => () => {
    const msg = validateCategoryField(key);
    setFieldErrors((fe) => ({ ...fe, [key]: msg }));
  };

  const update = (key) => (event) => {
    setError('');
    clearErr(key);
    setForm((current) => ({ ...current, [key]: event.target.value }));
  };

  const submit = (event) => {
    event.preventDefault();
    setError('');
    const errs = {};
    let firstMsg = '';
    for (const key of ['name', 'slug', 'description']) {
      const msg = validateCategoryField(key);
      if (msg) {
        errs[key] = msg;
        if (!firstMsg) firstMsg = msg;
      }
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setError(firstMsg);
      return;
    }

    const name = form.name.trim();
    const slug = (form.slug || slugify(form.name)).trim();
    const description = form.description.trim();
    onSave({ ...form, name, description, slug });
  };

  return <div className="cm-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <form className="cm-dialog" onSubmit={submit} noValidate role="dialog" aria-modal="true" aria-labelledby="cm-dialog-title">
      <div className="cm-dialog-heading"><h2 id="cm-dialog-title">{category ? 'Chỉnh sửa danh mục' : 'Thêm danh mục'}</h2><button type="button" className="cm-icon-button" onClick={onClose} aria-label="Đóng"><IconX size={18} /></button></div>
      <label>Tên danh mục<input className={fieldErrors.name ? 'cm-input-invalid' : undefined} required autoFocus maxLength={120} value={form.name} onBlur={handleBlur('name')} onChange={(event) => { setError(''); clearErr('name'); clearErr('slug'); setForm((current) => ({ ...current, name: event.target.value, slug: current.slug === slugify(current.name) || !current.slug ? slugify(event.target.value) : current.slug })); }} placeholder="Ví dụ: Bàn phím cơ" />{fieldErrors.name && <span className="tt-field-error">{fieldErrors.name}</span>}</label>
      <label>Slug<input className={fieldErrors.slug ? 'cm-input-invalid' : undefined} required maxLength={150} value={form.slug} onBlur={handleBlur('slug')} onChange={update('slug')} placeholder="ban-phim-co" />{fieldErrors.slug && <span className="tt-field-error">{fieldErrors.slug}</span>}</label>
      <label>Danh mục cha
        <select
          value={form.parentId ?? ''}
          onChange={(event) => {
            const val = event.target.value;
            setForm((current) => ({ ...current, parentId: val ? Number(val) : null }));
          }}
        >
          <option value="">Không có (Danh mục gốc)</option>
          {parentOptions.map((parent) => (
            <option key={parent.id} value={parent.id}>{parent.name}</option>
          ))}
        </select>
      </label>
      <label>Mô tả<textarea className={fieldErrors.description ? 'cm-input-invalid' : undefined} rows="3" maxLength={500} value={form.description} onBlur={handleBlur('description')} onChange={update('description')} placeholder="Mô tả ngắn về danh mục" />{fieldErrors.description && <span className="tt-field-error">{fieldErrors.description}</span>}</label>
      {error && <p className="cm-dialog-error">{error}</p>}
      <div className="cm-dialog-actions"><button type="button" className="cm-button secondary" onClick={onClose}>Hủy</button><button className="cm-button primary" type="submit">{category ? 'Lưu thay đổi' : 'Thêm danh mục'}</button></div>
    </form>
  </div>;
}

export default function AdminCategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [totalPublishedProducts, setTotalPublishedProducts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('name-asc');
  const [tab, setTab] = useState('all');
  const [dialogCategory, setDialogCategory] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [notice, setNotice] = useState('');

  const loadCategories = useCallback(() => {
    setLoading(true);
    setFetchError('');
    categoryService.getCategoriesWithProductCounts()
      .then(({ categories: loaded, totalPublishedProducts: total }) => {
        setCategories(loaded);
        setTotalPublishedProducts(total);
        setLastUpdated(new Date());
      })
      .catch((err) => {
        console.warn('Lỗi tải danh mục:', err);
        setFetchError(err?.message || 'Không thể tải danh sách danh mục từ máy chủ.');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const filteredCategories = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('vi');
    return categories.filter((category) => {
      const matchesText = `${category.name} ${category.slug}`.toLocaleLowerCase('vi').includes(normalized);
      const matchesStatus = status === 'all' || (status === 'published' ? category.published : !category.published);
      const matchesTab = tab === 'all' || (tab === 'published' ? category.published : !category.published);
      return matchesText && matchesStatus && matchesTab;
    }).sort((a, b) => sort === 'name-desc' ? b.name.localeCompare(a.name, 'vi') : a.name.localeCompare(b.name, 'vi'));
  }, [categories, query, status, sort, tab]);

  const pageCount = Math.max(1, Math.ceil(filteredCategories.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleCategories = filteredCategories.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const counts = {
    all: categories.length,
    published: categories.filter((category) => category.published).length,
    hidden: categories.filter((category) => !category.published).length,
  };
  const parentCategories = useMemo(
    () => categories.filter((category) => !category.parentId),
    [categories]
  );
  const parentSummaryNote = parentCategories.length > 0
    ? parentCategories.map((c) => c.name).join(' · ')
    : `${categories.length} danh mục trong hệ thống`;
  const totalProductsCount = totalPublishedProducts ?? 0;

  const stats = [
    { label: 'Tổng danh mục', value: categories.length, note: parentSummaryNote, Icon: IconFolder, nodeId: '55:526' },
    { label: 'Đang hiển thị', value: counts.published, note: 'Hiển thị trên cửa hàng', Icon: IconEye, nodeId: '55:532' },
    { label: 'Đang ẩn', value: counts.hidden, note: counts.hidden ? 'Không hiển thị trên cửa hàng' : 'Không có danh mục bị ẩn', Icon: IconEyeOff, nodeId: '55:538' },
    { label: 'Tổng sản phẩm', value: totalProductsCount, note: `${totalProductsCount} sản phẩm đã xuất bản`, Icon: IconPackage, nodeId: '55:544' },
  ];

  const saveCategory = async (catData) => {
    try {
      const payload = {
        name: catData.name,
        slug: catData.slug,
        description: catData.description,
        parentId: catData.parentId ?? null,
        status: catData.published ? 'ACTIVE' : 'INACTIVE',
      };
      if (catData.id) {
        await categoryService.updateCategory(catData.id, payload);
        setNotice('Đã cập nhật danh mục trên máy chủ.');
      } else {
        await categoryService.createCategory({ ...payload, status: 'ACTIVE' });
        setNotice('Đã thêm danh mục mới vào máy chủ.');
      }
      loadCategories();
    } catch (err) {
      setNotice(err.message || 'Lỗi khi lưu danh mục.');
    }
    setDialogOpen(false);
  };

  const toggleVisibility = async (category) => {
    try {
      const nextPublished = !category.published;
      await categoryService.updateCategory(category.id, {
        name: category.name,
        slug: category.slug,
        description: category.description,
        parentId: category.parentId ?? null,
        status: nextPublished ? 'ACTIVE' : 'INACTIVE',
      });
      setCategories((current) =>
        current.map((item) =>
          item.id === category.id ? { ...item, published: nextPublished } : item
        )
      );
      setLastUpdated(new Date());
      setNotice(category.published ? 'Đã ẩn danh mục.' : 'Đã hiển thị danh mục.');
    } catch (err) {
      setNotice(err.message || 'Lỗi khi đổi trạng thái danh mục.');
    }
    setActiveMenu(null);
  };

  const toggleSelected = (id) => setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const allVisibleSelected = visibleCategories.length > 0 && visibleCategories.every((category) => selectedIds.includes(category.id));
  const toggleAllVisible = () => setSelectedIds((current) => allVisibleSelected ? current.filter((id) => !visibleCategories.some((category) => category.id === id)) : [...new Set([...current, ...visibleCategories.map((category) => category.id)])]);

  return <div className="cm-dashboard" data-node-id="55:454"><AdminSidebar /><main className="cm-main" data-node-id="55:511">
    <header className="cm-topbar" data-node-id="55:512"><span>8ThreadTech</span><span className="cm-slash">/</span><strong>Danh mục</strong></header>
    <div className="cm-content" data-node-id="55:516">
      <section className="cm-overview" data-node-id="55:517">
        <div className="cm-title-row" data-node-id="55:518"><h1 data-node-id="55:520">Quản lý danh mục</h1><button className="cm-button primary" onClick={() => { setDialogCategory(null); setDialogOpen(true); }} data-node-id="55:522"><IconPlus size={17} />Thêm danh mục</button></div>
        <div className="cm-stats" aria-label="Tổng quan danh mục" data-node-id="55:525">{stats.map(({ label, value, note, Icon, nodeId }) => <article className="cm-stat" key={label} data-node-id={nodeId}><div className="cm-stat-label"><span>{label}</span><Icon size={16} stroke={1.5} /></div><strong>{value}</strong><small>{note}</small></article>)}</div>
      </section>
      <section className="cm-table-panel" aria-label="Danh sách danh mục" data-node-id="55:550">
        <div className="cm-tabs" data-node-id="55:551" role="tablist" aria-label="Lọc theo trạng thái">{[['all', 'Tất cả'], ['published', 'Đang hiển thị'], ['hidden', 'Đang ẩn']].map(([key, label]) => <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'selected' : ''} onClick={() => { setTab(key); setPage(1); }}><span>{label}</span><b>{counts[key]}</b></button>)}</div>
        <div className="cm-filters" data-node-id="55:568"><label className="cm-search" data-node-id="55:569"><IconSearch size={16} /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Tìm theo tên danh mục hoặc slug..." aria-label="Tìm danh mục" /></label>
          <label><span className="sr-only">Lọc trạng thái</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="all">Tất cả trạng thái</option><option value="published">Đang hiển thị</option><option value="hidden">Đang ẩn</option></select><IconChevronDown size={14} /></label>
          <label><span className="sr-only">Sắp xếp danh mục</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="name-asc">Sắp xếp: Tên A–Z</option><option value="name-desc">Sắp xếp: Tên Z–A</option></select><IconChevronDown size={14} /></label>
        </div>
        <div className="cm-table-scroll"><table className="cm-table"><colgroup><col className="cm-check-col" /><col className="cm-name-col" /><col className="cm-slug-col" /><col className="cm-products-col" /><col className="cm-status-col" /><col className="cm-actions-col" /></colgroup><thead data-node-id="55:578"><tr><th className="cm-check-cell"><input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} aria-label="Chọn tất cả danh mục" /></th><th>Tên danh mục</th><th>Slug</th><th className="align-right">Số sản phẩm</th><th>Trạng thái</th><th className="align-right">Thao tác</th></tr></thead><tbody>
          {visibleCategories.map((category) => <tr key={category.id} data-node-id={category.id <= 3 ? ['55:585', '55:606', '55:627'][category.id - 1] : undefined}><td className="cm-check-cell"><input type="checkbox" checked={selectedIds.includes(category.id)} onChange={() => toggleSelected(category.id)} aria-label={`Chọn ${category.name}`} /></td><td><div className="cm-category-cell"><span className="cm-category-icon"><IconFolder size={20} stroke={1.5} /></span><span className="cm-category-copy"><strong>{category.name}</strong><small>{category.parentName ? `[${category.parentName}] ` : ''}{category.description || 'Chưa có mô tả'}</small></span></div></td><td className="cm-muted">{category.slug}</td><td className="align-right cm-product-count"><strong>{category.products}</strong><small>Đã xuất bản</small></td><td><span className={`cm-status${category.published ? '' : ' hidden'}`}><i />{category.published ? 'Đang hiển thị' : 'Đang ẩn'}</span></td><td><div className="cm-row-actions"><button className="cm-edit-button" onClick={() => { setDialogCategory(category); setDialogOpen(true); }} aria-label={`Sửa ${category.name}`}><IconPencil size={14} />Sửa</button><div className="cm-menu-wrap"><button className="cm-icon-button" onClick={() => setActiveMenu(activeMenu === category.id ? null : category.id)} aria-label={`Tùy chọn ${category.name}`} aria-haspopup="menu" aria-expanded={activeMenu === category.id}><IconDots size={17} /></button>{activeMenu === category.id && <div className="cm-row-menu" role="menu"><button role="menuitem" onClick={() => toggleVisibility(category)}>{category.published ? <IconEyeOff size={15} /> : <IconEye size={15} />}{category.published ? 'Ẩn danh mục' : 'Hiển thị danh mục'}</button></div>}</div></div></td></tr>)}
          {!visibleCategories.length && (
            <tr>
              <td colSpan="6" className="cm-empty">
                {loading
                  ? 'Đang tải danh sách danh mục...'
                  : fetchError
                    ? <><span>{fetchError}</span> <button type="button" className="cm-edit-button" style={{ marginLeft: 8 }} onClick={loadCategories}>Thử lại</button></>
                    : 'Không tìm thấy danh mục phù hợp với bộ lọc.'}
              </td>
            </tr>
          )}
        </tbody></table></div>
        <div className="cm-pagination" data-node-id="55:648"><span>Hiển thị {filteredCategories.length ? `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, filteredCategories.length)}` : '0'} trong {filteredCategories.length} danh mục</span><div><label><span className="sr-only">Số danh mục mỗi trang</span><select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value="10">10 / trang</option><option value="20">20 / trang</option><option value="50">50 / trang</option></select></label><button aria-label="Trang trước" disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><IconChevronLeft size={15} /></button><button className="current" aria-current="page">{currentPage}</button><button aria-label="Trang sau" disabled={currentPage >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}><IconChevronRight size={15} /></button></div></div>
      </section>
      <p className="cm-updated" data-node-id="55:658">{formatLastUpdated(lastUpdated)}</p>
    </div>
  </main>
    {dialogOpen && <CategoryDialog category={dialogCategory} parentOptions={parentCategories.filter((c) => c.id !== dialogCategory?.id)} onClose={() => setDialogOpen(false)} onSave={saveCategory} />}
    {notice && <div className="cm-toast" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Đóng thông báo"><IconX size={15} /></button></div>}
  </div>;
}
