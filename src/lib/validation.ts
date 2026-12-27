import { z } from "zod";

export const mobileRegex = /^\+?(?:\d[ -]?){9,14}\d$/;
export const utrRegex = /^\d{12}$/;

export const teamMemberSchema = z.object({
  fullName: z.string().trim().min(2, "Member name must be at least 2 characters").max(100),
  email: z.string().trim().email("Enter a valid member email address").max(140),
  roleLabel: z.string().trim().max(40).optional().default("Member"),
});

export const registrationSchema = z
  .object({
    turnstileToken: z.string().max(2048).optional(),
    // Step 1: Personal Info
    fullName: z.string().trim().min(2, "Full name is required").max(100),
    email: z.string().trim().email("Valid email address is required").max(140),
    mobile: z
      .string()
      .trim()
      .regex(mobileRegex, "Enter a valid mobile number (10–15 digits)"),
    college: z.string().trim().min(2, "College / University name is required").max(160),
    department: z.string().trim().min(2, "Department is required").max(100),
    yearOfStudy: z.string().trim().min(1, "Select your year of study").max(40),
    city: z.string().trim().min(2, "City is required").max(80),
    country: z.string().trim().min(2, "Country is required").max(80),

    // Step 2: Participation
    participationType: z.enum(["INDIVIDUAL", "TEAM"]),
    trackId: z.string().trim().min(1, "Please select a hackathon track").max(100),
    teamName: z.string().trim().max(80).optional().default(""),
    teamSize: z.number().int().min(1).max(10).optional().default(1),
    members: z.array(teamMemberSchema).max(9).optional().default([]),

    // Step 3: Account & Terms
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100),
    agreedTerms: z.literal(true, {
      error: "You must accept the rules, terms, and refund policy",
    }),
  })
  .superRefine((data, ctx) => {
    if (data.participationType === "INDIVIDUAL" && (data.members.length || data.teamSize !== 1)) {
      ctx.addIssue({ code: "custom", path: ["members"], message: "Select team registration for multiple participants." });
    }
    if (data.participationType === "TEAM") {
      if (!data.teamName || data.teamName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["teamName"],
          message: "Team name must be at least 2 characters",
        });
      }
      if (data.teamSize < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["teamSize"],
          message: "Team size must be at least 2 members",
        });
      }
      const expectedExtra = data.teamSize - 1;
      if (data.members.length !== expectedExtra) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["members"],
          message: `Please provide details for all ${expectedExtra} additional team member(s)`,
        });
      }
      const emailSet = new Set<string>([data.email.toLowerCase()]);
      data.members.forEach((m, idx) => {
        const lower = m.email.toLowerCase();
        if (emailSet.has(lower)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["members", idx, "email"],
            message: "Duplicate email address within team",
          });
        }
        emailSet.add(lower);
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(140),
  password: z.string().min(1, "Password is required").max(100),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  mobile: z.string().trim().regex(mobileRegex, "Enter a valid mobile number"),
  college: z.string().trim().min(2).max(160),
  department: z.string().trim().min(2).max(100),
  yearOfStudy: z.string().trim().min(1).max(40),
  city: z.string().trim().min(2).max(80),
  country: z.string().trim().min(2).max(80),
});

export const paymentReviewSchema = z.object({
  paymentVersion: z.string().datetime(),
  bankUtr: z.string().trim().max(24).optional(),
  bankAmount: z.number().int().positive().optional(),
  action: z.enum(["MARK_IN_PROGRESS", "APPROVE", "REJECT"]),
  rejectionReason: z.string().trim().max(400).optional().default(""),
  adminNotes: z.string().trim().max(500).optional().default(""),
}).strict();

export const trackSchema = z.object({
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens"),
  title: z.string().trim().min(2).max(80),
  shortDescription: z.string().trim().min(5).max(180),
  description: z.string().trim().min(10).max(800),
  iconName: z.string().trim().min(1).max(40).default("Cpu"),
  accentColor: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).default("#00F0FF"),
  prizeNote: z.string().trim().max(120).default("Special Track Trophy + Goodies"),
  maxTeams: z.number().int().min(1).max(500).default(40),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export const prizeSchema = z.object({
  rankLabel: z.string().trim().min(2).max(40),
  title: z.string().trim().min(2).max(80),
  amountText: z.string().trim().min(1).max(60),
  perks: z.string().trim().min(5).max(500),
  tier: z.enum(["FIRST", "SECOND", "THIRD", "SPECIAL", "PERK"]),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

const httpsUrl = z.string().trim().max(500).url().regex(/^https:\/\//i);
export const sponsorSchema = z.object({
  name: z.string().trim().min(2).max(80),
  tier: z.enum(["PLATINUM", "GOLD", "SILVER", "COMMUNITY", "KNOWLEDGE"]),
  websiteUrl: httpsUrl.or(z.literal("")).optional().default(""),
  logoText: z.string().trim().min(1).max(32),
  logoDataUrl: z.string().max(400000).nullable().optional(),
  description: z.string().trim().max(220).optional().default(""),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(3).max(120),
  message: z.string().trim().min(5).max(1500),
  priority: z.enum(["INFO", "IMPORTANT", "URGENT"]).default("INFO"),
  audience: z.enum(["ALL", "APPROVED_ONLY", "PENDING_PAYMENT"]).default("ALL"),
});

export const eventSettingsUpdateSchema = z.object({
  eventName: z.string().trim().min(2).max(80),
  editionLabel: z.string().trim().max(80),
  tagline: z.string().trim().min(3).max(100),
  heroSubtitle: z.string().trim().min(10).max(400),
  universityName: z.string().trim().max(140).optional(),
  departmentName: z.string().trim().max(140).optional(),
  organizerGroupName: z.string().trim().max(80).optional(),
  evaluationCriteria: z.string().trim().max(300).optional(),
  eventStartIso: z.string().trim().min(10).max(60),
  eventEndIso: z.string().trim().min(10).max(60),
  registrationDeadlineIso: z.iso.datetime({ offset: true }),
  venueName: z.string().trim().min(2).max(140),
  venueCity: z.string().trim().min(2).max(80),
  venueAddress: z.string().trim().min(5).max(260),
  durationLabel: z.string().trim().min(2).max(60),
  formatLabel: z.string().trim().min(2).max(60),
  isRegistrationOpen: z.boolean(),
  feeMode: z.enum(["FLAT_TEAM", "PER_PERSON"]),
  individualFee: z.number().int().min(0).max(100000),
  teamFeeFlat: z.number().int().min(0).max(200000),
  teamFeePerMember: z.number().int().min(0).max(100000),
  minTeamSize: z.number().int().min(2).max(10),
  maxTeamSize: z.number().int().min(2).max(10),
  currency: z.string().trim().min(3).max(6),
  upiId: z.string().trim().max(120).nullable().optional(),
  upiAccountName: z.string().trim().max(120).nullable().optional(),
  supportEmail: z.string().trim().email().max(120),
  supportPhone: z.string().trim().max(60),
  organizationName: z.string().trim().max(140),
  socialGithub: httpsUrl.or(z.literal("")),
  socialLinkedin: httpsUrl.or(z.literal("")),
  socialTwitter: httpsUrl.or(z.literal("")),
  socialInstagram: httpsUrl.or(z.literal("")),
  socialDiscord: httpsUrl.or(z.literal("")),
  aboutVision: z.string().trim().max(600),
  aboutMission: z.string().trim().max(600),
  aboutWhoCanJoin: z.string().trim().max(600),
  statsPrizePool: z.string().trim().max(40),
  statsBuildersTarget: z.string().trim().max(40),
  statsMentorsCount: z.string().trim().max(40),
  statsCollegesCount: z.string().trim().max(40),
  isPlaceholderNoticeOn: z.boolean(),
});

export function computeRegistrationFee(
  settings: {
    feeMode: string;
    individualFee: number;
    teamFeeFlat: number;
    teamFeePerMember: number;
  },
  participationType: "INDIVIDUAL" | "TEAM",
  teamSize: number
): number {
  if (participationType === "INDIVIDUAL") {
    return settings.individualFee;
  }
  if (settings.feeMode === "PER_PERSON") {
    return settings.teamFeePerMember * Math.max(2, teamSize);
  }
  return settings.teamFeeFlat;
}

/**
 * Neutralize Excel/CSV formula injection (=, +, -, @, tab, CR).
 */
export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const trimmed = str.replace(/[\r\n\x00]/g, " ");
  const safe = /^\s*[=+\-@\t\r＝＋－＠]/.test(trimmed) ? `'${trimmed}` : trimmed;
  if (/[",]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
