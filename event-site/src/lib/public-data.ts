import event from "./event.json";
import registration from "../../registration.json";
const { deploymentId, formId } = registration;

if (deploymentId !== "" && !/^AKfycb[A-Za-z0-9_-]{40,180}$/.test(deploymentId)) {
  throw new Error("Expected a Google Apps Script web app deployment ID");
}
if (formId && (deploymentId || !/^1FAIpQL[A-Za-z0-9_-]{35,95}$/.test(formId))) {
  throw new Error("Expected only the published Google Forms responder ID");
}
const registrationUrl = formId ? `https://docs.google.com/forms/d/e/${formId}/viewform` : deploymentId ? `https://script.google.com/macros/s/${deploymentId}/exec` : "";
export async function getPublicEventData() {
  const faqs = event.faqs.map(faq => faq.id === "registration" && registrationUrl
    ? { ...faq, answer: "Use Register now for solo entries or teams of 2–4. The fee is ₹300 per person. Use one Google account per team. Pay once using the QR in the final section. Verify Sudalai S and sankarank1977-1@okaxis in your UPI app before paying. If anything differs, stop and call 9791557351. Submit the UTR and receipt. Tech Titans will confirm your entry after checking the bank credit." }
    : faq);
  return { ...event, faqs, registrationUrl };
}
export type PublicEventData = Awaited<ReturnType<typeof getPublicEventData>>;
