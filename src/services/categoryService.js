import api from "./api";

const CACHE_KEY = "parentCategories";

export const categoryService = {
  async getAllCategories() {
    try {
      const response = await api.get("/api/categories");
      return response.data?.data || [];
    } catch (error) {
      console.warn("Không thể tải danh sách categories:", error.message);
      return [];
    }
  },

  async getCategoriesWithProductCounts() {
    const [categoriesRes, filtersRes] = await Promise.all([
      api.get("/api/categories"),
      api.get("/api/products/category-filters").catch(() => null),
    ]);

    const rawCategories = Array.isArray(categoriesRes.data?.data)
      ? categoriesRes.data.data
      : [];

    const filterData = filtersRes?.data?.data || {};
    const filterItems = Array.isArray(filterData.items) ? filterData.items : [];
    const countById = new Map(
      filterItems.map((item) => [item.id, Number(item.count ?? 0)])
    );

    const missingCountIds = rawCategories
      .filter((item) => item.productCount == null && !countById.has(item.id))
      .map((item) => item.id);

    if (missingCountIds.length > 0) {
      const countResults = await Promise.allSettled(
        missingCountIds.map((id) =>
          api.get("/api/products", { params: { size: 1, categoryId: id } })
        )
      );
      countResults.forEach((result, index) => {
        if (result.status === "fulfilled") {
          const total = result.value?.data?.data?.totalElements;
          if (total != null) {
            countById.set(missingCountIds[index], Number(total));
          }
        }
      });
    }

    const categories = rawCategories.map((item) => ({
      id: item.id,
      parentId: item.parentId ?? null,
      parentName: item.parentName || "",
      name: item.name,
      slug: item.slug,
      description: item.description || "",
      products:
        item.productCount != null
          ? Number(item.productCount)
          : (countById.get(item.id) ?? 0),
      published: item.status !== "INACTIVE",
    }));

    let totalPublishedProducts =
      filterData.total != null ? Number(filterData.total) : null;

    if (totalPublishedProducts == null) {
      const topLevel = categories.filter((c) => !c.parentId);
      const source = topLevel.length > 0 ? topLevel : categories;
      totalPublishedProducts = source.reduce((sum, c) => sum + (c.products || 0), 0);
    }

    return { categories, totalPublishedProducts };
  },

  async getCategoryById(id) {
    const response = await api.get(`/api/categories/${id}`);
    return response.data?.data;
  },

  async createCategory(data) {
    const response = await api.post("/api/categories", data);
    return response.data?.data;
  },

  async updateCategory(id, data) {
    const response = await api.put(`/api/categories/${id}`, data);
    return response.data?.data;
  },

  async deleteCategory(id) {
    const response = await api.delete(`/api/categories/${id}`);
    return response.data?.data;
  },

  async getParentCategories() {
    try {
      const response = await api.get("/api/categories/parents");

      const categories = response.data?.data || [];

      localStorage.setItem(CACHE_KEY, JSON.stringify(categories));

      return categories;
    } catch (error) {
      const cached = localStorage.getItem(CACHE_KEY);

      if (cached) {
        return JSON.parse(cached);
      }

      throw error;
    }
  },

  getCachedParentCategories() {
    try {
      return JSON.parse(localStorage.getItem(CACHE_KEY)) || [];
    } catch {
      return [];
    }
  },
};