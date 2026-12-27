import { getPublicEventData } from "@/lib/public-data";
import { RegisterWizard } from "@/components/RegisterWizard";

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ track?: string }>;
}) {
  const [data, params] = await Promise.all([getPublicEventData(), searchParams]);
  return <RegisterWizard siteKey={process.env.TURNSTILE_SITE_KEY} data={data} initialTrackId={params.track} />;
}
