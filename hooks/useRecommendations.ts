import { useEffect, useState } from "react";
import type { RecommendationResult } from "../types/recommendation";

export function useRecommendations() {
  const [items, setItems] = useState<RecommendationResult[]>([]);

  useEffect(() => {
    setItems([]);
  }, []);

  return { items, loading: false };
}
