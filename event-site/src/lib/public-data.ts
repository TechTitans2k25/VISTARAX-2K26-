import event from "./event.json";
import registration from "../../registration.json";
const { deploymentId } = registration;

if (deploymentId !== "" && !/^AKfycb[A-Za-z0-9_-]{40,180}$/.test(deploymentId)) {
  throw new Error("Expected a Google Apps Script web app deployment ID");
}
const registrationUrl = deploymentId ? `https://script.google.com/macros/s/${deploymentId}/exec` : "";
export async function getPublicEventData() {
  const faqs = event.faqs.map(faq => faq.id === "registration" && registrationUrl
    ? { ...faq, answer: "Open the registration portal to check availability and fees. Confirm the recipient in your UPI app against the official college announcement. Only the organizers can confirm a payment." }
    : faq);
  return { ...event, faqs, registrationUrl };
}
export type PublicEventData = Awaited<ReturnType<typeof getPublicEventData>>;
