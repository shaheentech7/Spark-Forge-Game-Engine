import { EXPANDED_ASSET_CATALOG, ExpandedAssetItem } from "./assetCatalog";
import { SmartSearchOptions, smartSearchAssets } from "./assetSmartSearch";

export interface WorkerSearchRequest {
  requestId: number;
  allowedIds?: string[];
  options: SmartSearchOptions;
}

export interface WorkerSearchResponse {
  requestId: number;
  matchedIds: string[];
}

const byIdCache = new Map<string, ExpandedAssetItem>(
  EXPANDED_ASSET_CATALOG.map((item) => [item.id, item]),
);

self.onmessage = (e: MessageEvent<WorkerSearchRequest>) => {
  const { requestId, allowedIds, options } = e.data;
  const pool =
    allowedIds && allowedIds.length > 0
      ? allowedIds
          .map((id) => byIdCache.get(id))
          .filter((x): x is ExpandedAssetItem => Boolean(x))
      : EXPANDED_ASSET_CATALOG;

  const matched = smartSearchAssets(pool, options);
  const response: WorkerSearchResponse = {
    requestId,
    matchedIds: matched.map((m) => m.id),
  };
  self.postMessage(response);
};
