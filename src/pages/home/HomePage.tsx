import { Navigate, useSearchParams } from "react-router-dom";
import RecommendationSection from "@features/home/components/RecommendationSection.tsx";
import ReviewFeed from "@features/home/components/ReviewFeed.tsx";
import TrendingMenu from "@features/home/components/TrendingMenu.tsx";

export default function HomePage() {
  const [params] = useSearchParams();
  switch (params.get("tab")) {
    case "playlist":
      return <Navigate to="/ost" replace />;
    case "trending":
      return <TrendingMenu />;
    case "reviews":
      return <ReviewFeed />;
    default:
      return <RecommendationSection />;
  }
}
