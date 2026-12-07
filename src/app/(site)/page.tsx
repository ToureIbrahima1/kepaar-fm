import { publicQueries } from "@/lib/data/queries";
import { loadHomeData } from "@/lib/data/views";
import { HomeView } from "@/components/views/HomeView";

export default async function Home() {
  return <HomeView data={await loadHomeData(publicQueries)} />;
}
