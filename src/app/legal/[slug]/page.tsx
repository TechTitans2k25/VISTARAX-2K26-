import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPublicEventData } from "@/lib/public-data";
import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";

export const dynamic = "force-dynamic";

export default async function LegalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, data] = await Promise.all([params, getPublicEventData()]);
  const eventName = data.settings?.eventName || "VISTARAX 2K26";
  const email = data.settings?.supportEmail || "techtitans@gmail.com";

  const contentMap: Record<string, { title: string; sections: Array<{ heading: string; body: string }> }> = {
    privacy: {
      title: "Privacy Policy",
      sections: [
        {
          heading: "1. Data We Collect",
          body: `${eventName} collects registration details (name, email, mobile number, college, department, team roster) and UPI payment verification data (transaction UTR and payment screenshot) solely to administer hackathon participation, venue access, communication, and prize distribution.`,
        },
        {
          heading: "2. Restricted Storage of Payment Proofs",
          body: "Uploaded payment receipts are stored in private server storage outside public web directories. Only the owning participant and authorized organizing administrators can view uploaded payment screenshots.",
        },
        {
          heading: "3. Data Sharing & Deletion",
          body: `Authorized organizers can export registration details and payment references to a private Google Sheet. Receipts remain on the event server. Cloudflare Turnstile checks submissions for spam. Keep receipts cropped to the transaction and exclude balances, PINs and unrelated details. To request deletion or correction of your record, email ${email}.`,
        },
      ],
    },
    terms: {
      title: "Terms & Conditions",
      sections: [
        {
          heading: "1. Eligibility & Original Work",
          body: "Participants must submit valid institutional or personal identification and build original prototypes during the official hacking period. Pre-existing open-source libraries and APIs are permitted when properly disclosed.",
        },
        {
          heading: "2. Code of Conduct",
          body: `All attendees, mentors, sponsors, and organizers agree to maintain an inclusive, respectful, and harassment-free environment throughout ${eventName}. Violation of the code of conduct may result in immediate disqualification.`,
        },
        {
          heading: "3. Verification & Seat Confirmation",
          body: "Submitting a registration form or uploading a payment screenshot does not automatically confirm a seat. Entry is finalized only once the organizing team manually verifies the payment UTR and marks the status as Payment Approved.",
        },
      ],
    },
    refund: {
      title: "Refund & Cancellation Policy",
      sections: [
        {
          heading: "1. Registration Fee Finality",
          body: "Registration fees fund arena logistics, meals, kits, and cloud resources and are generally non-refundable once payment is verified and approved.",
        },
        {
          heading: "2. Duplicate or Failed Payments",
          body: `If you accidentally transfer funds twice or submit an erroneous amount, contact ${email} within 5 business days with both UTR numbers and bank statements for manual reconciliation and refund processing.`,
        },
        {
          heading: "3. Event Rescheduling or Cancellation",
          body: "Should the organizers cancel the event outright, all approved participants will receive a full refund of the verified registration fee via the original payment channel within 14 business days.",
        },
      ],
    },
  };

  const doc = contentMap[slug] || contentMap.terms!;

  return (
    <div className="min-h-screen bg-[#04050a]">
      <Navbar eventName={eventName} />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-28 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-cyan-300 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to Home
        </Link>
        <div className="glass-panel-strong mt-6 rounded-3xl p-8 sm:p-10">
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-violet-300">
            Official Policy Document
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
            {doc.title}
          </h1>
          <p className="mt-2 text-xs text-slate-400">
            Last updated for {eventName}. Template policy — review with your legal/college committee before publishing.
          </p>
          <div className="mt-8 space-y-6">
            {doc.sections.map((sec) => (
              <section key={sec.heading}>
                <h2 className="font-display text-lg font-bold text-cyan-200">{sec.heading}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{sec.body}</p>
              </section>
            ))}
          </div>
        </div>
      </main>
      <Footer settings={data.settings} />
    </div>
  );
}
