import { useQuery } from "@tanstack/react-query";
import { productService } from "../services/productService";

const STALE_MS = 60_000;
const GC_MS = 10 * 60_000;

async function runSemanticSearch({ query, filters }) {
  const result = await productService.semanticSearch({ query, filters });
  if (result.error) throw new Error(result.error);
  return result;
}

/**
 * Hook tìm kiếm ngữ nghĩa (Semantic Search) qua VectorDB
 * @param {string} query Từ khóa / mô tả nhu cầu
 * @param {object} options
 * @param {object} options.filters { categoryId, minPrice, maxPrice, layout, connectionType, switchType }
 * @param {boolean} options.enabled Bật/tắt gọi API
 */
export function useSemanticSearch(query, { filters = {}, enabled = true } = {}) {
  const trimmedQuery = String(query ?? "").trim();
  const isEnabled = Boolean(enabled && trimmedQuery);

  // Bỏ giá trị rỗng để queryKey ổn định
  const cleanFilters = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== undefined && v !== null && v !== "")
  );

  const result = useQuery({
    queryKey: ["semantic-search", trimmedQuery, cleanFilters],
    queryFn: () => runSemanticSearch({ query: trimmedQuery, filters: cleanFilters }),
    enabled: isEnabled,
    staleTime: STALE_MS,
    gcTime: GC_MS,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  return {
    products: result.data?.products ?? [],
    message: result.data?.message ?? "",
    isLive: result.data?.isLive ?? false,
    loading: isEnabled && result.isPending,
    fetching: isEnabled && result.isFetching,
    error: result.error?.message ?? null,
    refetch: result.refetch,
  };
}