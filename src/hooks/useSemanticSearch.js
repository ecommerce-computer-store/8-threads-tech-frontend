import { useQuery } from "@tanstack/react-query";
import { productService } from "../services/productService";

const STALE_MS = 60_000;
const GC_MS = 10 * 60_000;

async function runSemanticSearch({ query, maxPrice }) {
  const result = await productService.semanticSearch({ query, maxPrice });
  if (result.error) throw new Error(result.error);
  return result;
}

/**
 * Hook tìm kiếm ngữ nghĩa (Semantic Search) qua VectorDB
 * @param {string} query Từ khóa / mô tả nhu cầu
 * @param {object} options
 * @param {number|null} options.maxPrice Giá tối đa tùy chọn
 * @param {boolean} options.enabled Bật/tắt gọi API
 */
export function useSemanticSearch(query, { maxPrice = null, enabled = true } = {}) {
  const trimmedQuery = String(query ?? "").trim();
  const normalizedMaxPrice =
    maxPrice !== undefined && maxPrice !== null && maxPrice !== "" && Number.isFinite(Number(maxPrice))
      ? Number(maxPrice)
      : null;

  const isEnabled = Boolean(enabled && trimmedQuery);

  const result = useQuery({
    queryKey: ["semantic-search", trimmedQuery, normalizedMaxPrice],
    queryFn: () =>
      runSemanticSearch({
        query: trimmedQuery,
        maxPrice: normalizedMaxPrice,
      }),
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
