import { prisma } from "./prisma";
import { getGoogleSheetsStatus } from "./google-sheets";

export async function getPublicEventData() {
  const [settings, tracks, timeline, prizes, sponsors, faqs, registrationCount, teamCount] =
    await Promise.all([
      prisma.eventSettings.findUnique({ where: { id: "main" } }),
      prisma.hackathonTrack.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.timelineItem.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.prize.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }],
      }),
      prisma.sponsor.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }],
      }),
      prisma.faqItem.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.registration.count(),
      prisma.team.count(),
    ]);

  // Never expose internal storageKey, webhook secrets, or hashes directly to client props
  const safeSettings = settings
    ? {
        eventName: settings.eventName,
        editionLabel: settings.editionLabel,
        tagline: settings.tagline,
        heroSubtitle: settings.heroSubtitle,
        universityName: settings.universityName,
        departmentName: settings.departmentName,
        organizerGroupName: settings.organizerGroupName,
        evaluationCriteria: settings.evaluationCriteria,
        eventStartIso: settings.eventStartIso,
        eventEndIso: settings.eventEndIso,
        registrationDeadlineIso: settings.registrationDeadlineIso,
        venueName: settings.venueName,
        venueCity: settings.venueCity,
        venueAddress: settings.venueAddress,
        durationLabel: settings.durationLabel,
        formatLabel: settings.formatLabel,
        isRegistrationOpen: settings.isRegistrationOpen,
        feeMode: settings.feeMode,
        individualFee: settings.individualFee,
        teamFeeFlat: settings.teamFeeFlat,
        teamFeePerMember: settings.teamFeePerMember,
        minTeamSize: settings.minTeamSize,
        maxTeamSize: settings.maxTeamSize,
        currency: settings.currency,
        upiId: settings.upiId,
        upiAccountName: settings.upiAccountName,
        hasOfficialQr: Boolean(settings.officialQrStorageKey),
        officialQrUpdatedAt: settings.officialQrUpdatedAt?.toISOString() ?? null,
        paymentInstructions: settings.paymentInstructions,
        supportEmail: settings.supportEmail,
        supportPhone: settings.supportPhone,
        organizationName: settings.organizationName,
        websiteUrl: settings.websiteUrl,
        socialGithub: settings.socialGithub,
        socialLinkedin: settings.socialLinkedin,
        socialTwitter: settings.socialTwitter,
        socialInstagram: settings.socialInstagram,
        socialDiscord: settings.socialDiscord,
        aboutVision: settings.aboutVision,
        aboutMission: settings.aboutMission,
        aboutWhoCanJoin: settings.aboutWhoCanJoin,
        statsPrizePool: settings.statsPrizePool,
        statsBuildersTarget: settings.statsBuildersTarget,
        statsMentorsCount: settings.statsMentorsCount,
        statsCollegesCount: settings.statsCollegesCount,
        isPlaceholderNoticeOn: settings.isPlaceholderNoticeOn,
        sheetsConfigured: getGoogleSheetsStatus().configured,
      }
    : null;

  return {
    settings: safeSettings,
    tracks,
    timeline,
    prizes,
    sponsors,
    faqs,
    liveStats: { registrationCount, teamCount },
  };
}

export type PublicEventData = Awaited<ReturnType<typeof getPublicEventData>>;
