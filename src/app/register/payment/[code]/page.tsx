import { PaymentPortal } from "@/components/PaymentPortal";

export const dynamic = "force-dynamic";

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <PaymentPortal code={code} />;
}
