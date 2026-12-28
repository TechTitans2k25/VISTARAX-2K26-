import { getPublicEventData } from "@/lib/public-data";
import { LandingPage } from "@/components/LandingPage";


export default async function HomePage() {
  const data = await getPublicEventData();
  return <LandingPage data={data} />;
}
