import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@vistarax.local").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(18).toString("base64url");
  const adminName = process.env.SEED_ADMIN_NAME || "TECH TITANS Admin";

  const testerEmail = (process.env.SEED_TESTER_EMAIL || "tester@vistarax.local").toLowerCase();
  const testerPassword = process.env.SEED_TESTER_PASSWORD || crypto.randomBytes(18).toString("base64url");
  const testerName = process.env.SEED_TESTER_NAME || "VISTARAX Participant Tester";

  if (!process.env.SEED_ADMIN_PASSWORD) {
    console.warn("[seed] SEED_ADMIN_PASSWORD not set in .env — generated ephemeral password:", adminPassword);
  }

  // 1. Upsert Admin Account (removes old obsolete demo admin if present)
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      fullName: adminName,
      role: "ADMIN",
      ...(process.env.SEED_ADMIN_PASSWORD ? { passwordHash: hashPassword(adminPassword) } : {}),
    },
    create: {
      email: adminEmail,
      fullName: adminName,
      passwordHash: hashPassword(adminPassword),
      role: "ADMIN",
    },
  });

  // Check if the organizer's official QR file exists in private storage
  const qrFilename = "official-vistarax-qr.jpg";
  const qrPath = path.resolve(process.cwd(), process.env.PRIVATE_STORAGE_DIR || "./storage", "qr", qrFilename);
  let qrStorageKey = null;
  let qrMimeType = null;
  let qrSha256 = null;
  let qrUpdatedAt = null;

  if (fs.existsSync(qrPath)) {
    const buf = fs.readFileSync(qrPath);
    qrStorageKey = qrFilename;
    qrMimeType = "image/jpeg";
    qrSha256 = crypto.createHash("sha256").update(buf).digest("hex");
    qrUpdatedAt = new Date();
  }

  const officialUpiId = process.env.OFFICIAL_UPI_ID || null;
  const officialUpiName = process.env.OFFICIAL_UPI_NAME || null;
  const defaultSheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID || "1IlSOj35WRpj1Y9TK7fHKp5JyLWIsXOKH1JaxOWgmSvs";

  // 2. Event Settings (VISTARAX 2K26 — DSU, Dept. of IT, TECH TITANS)
  await prisma.eventSettings.upsert({
    where: { id: "main" },
    update: {
      eventName: "VISTARAX 2K26",
      editionLabel: "DSU • DEPT OF IT • TECH TITANS",
      tagline: "CODE. CREATE. CONQUER.",
      heroSubtitle:
        "A 24-hour flagship hackathon organized by TECH TITANS, Department of Information Technology, Dhanalakshmi Srinivasan University. Identify real-world problems, prototype rapidly, and present functional innovations.",
      universityName: "Dhanalakshmi Srinivasan University (DSU)",
      departmentName: "Department of Information Technology",
      organizerGroupName: "TECH TITANS",
      evaluationCriteria:
        "Innovation, Technical Implementation, Functionality, Feasibility, Impact, Presentation",
      durationLabel: "24 Hours Non-Stop",
      formatLabel: "On-Campus Team Hackathon",
      venueName: "DSU School of Engineering & Technology [Update Hall Name]",
      venueCity: "Samayapuram, Trichy",
      venueAddress:
        "School of Engineering & Technology, Department of Information Technology, Dhanalakshmi Srinivasan University",
      supportEmail: adminEmail,
      organizationName:
        "TECH TITANS • Dept. of Information Technology, Dhanalakshmi Srinivasan University (School of Engineering & Technology)",
      aboutVision:
        "To enhance students' technical skills, creativity, problem-solving abilities, teamwork, leadership, and industry readiness through hands-on development and rapid prototyping.",
      aboutMission:
        "Provide students with a dynamic 24-hour platform to identify real-world problems, explore emerging technologies, strengthen practical knowledge, and compete in a supportive innovation environment.",
      aboutWhoCanJoin:
        "Students from engineering and technology disciplines eager to ideate, design, develop, test, and present functional prototypes. Participate individually or as a squad.",
      statsPrizePool: "Exciting Prizes",
      statsBuildersTarget: "24 HRS",
      statsMentorsCount: "4 Phases",
      statsCollegesCount: "6 Criteria",
      ...(qrStorageKey
        ? {
            officialQrStorageKey: qrStorageKey,
            officialQrMimeType: qrMimeType,
            officialQrSha256: qrSha256,
            officialQrUpdatedAt: qrUpdatedAt,
          }
        : {}),
      ...(officialUpiId ? { upiId: officialUpiId } : {}),
      ...(officialUpiName ? { upiAccountName: officialUpiName } : {}),
      sheetsSpreadsheetId: defaultSheetId,
      paymentInstructions: officialUpiId
        ? `Scan the official UPI QR code (Payee: ${officialUpiName || "Organizer"} • UPI ID: ${officialUpiId}) using GPay, PhonePe, Paytm, or BHIM. Pay the exact registration fee shown above, then upload the payment screenshot and 12-digit UTR number for manual verification by TECH TITANS.`
        : "Scan the organizer's official UPI QR code using GPay, PhonePe, Paytm, or BHIM. Enter the exact registration fee displayed, complete the transfer, and upload your screenshot plus the 12-digit UTR number below for manual verification.",
    },
    create: {
      id: "main",
      eventName: "VISTARAX 2K26",
      editionLabel: "DSU • DEPT OF IT • TECH TITANS",
      tagline: "CODE. CREATE. CONQUER.",
      heroSubtitle:
        "A 24-hour flagship hackathon organized by TECH TITANS, Department of Information Technology, Dhanalakshmi Srinivasan University. Identify real-world problems, prototype rapidly, and present functional innovations.",
      universityName: "Dhanalakshmi Srinivasan University (DSU)",
      departmentName: "Department of Information Technology",
      organizerGroupName: "TECH TITANS",
      evaluationCriteria:
        "Innovation, Technical Implementation, Functionality, Feasibility, Impact, Presentation",
      eventStartIso: "2027-01-22T11:00:00+05:30",
      eventEndIso: "2027-01-23T11:30:00+05:30",
      registrationDeadlineIso: "2027-01-19T23:59:59+05:30",
      venueName: "DSU School of Engineering & Technology [Update Hall Name]",
      venueCity: "Samayapuram, Trichy",
      venueAddress:
        "School of Engineering & Technology, Department of Information Technology, Dhanalakshmi Srinivasan University",
      durationLabel: "24 Hours Non-Stop",
      formatLabel: "On-Campus Team Hackathon",
      isRegistrationOpen: true,
      feeMode: "FLAT_TEAM",
      individualFee: 200,
      teamFeeFlat: 600,
      teamFeePerMember: 199,
      minTeamSize: 2,
      maxTeamSize: 4,
      currency: "INR",
      upiId: officialUpiId,
      upiAccountName: officialUpiName,
      officialQrStorageKey: qrStorageKey,
      officialQrMimeType: qrMimeType,
      officialQrSha256: qrSha256,
      officialQrUpdatedAt: qrUpdatedAt,
      sheetsSpreadsheetId: defaultSheetId,
      paymentInstructions: officialUpiId
        ? `Scan the official UPI QR code (Payee: ${officialUpiName || "Organizer"} • UPI ID: ${officialUpiId}) using GPay, PhonePe, Paytm, or BHIM. Pay the exact registration fee shown above, then upload the payment screenshot and 12-digit UTR number for manual verification by TECH TITANS.`
        : "Scan the organizer's official UPI QR code using GPay, PhonePe, Paytm, or BHIM. Enter the exact registration fee displayed, complete the transfer, and upload your screenshot plus the 12-digit UTR number below for manual verification.",
      supportEmail: adminEmail,
      supportPhone: "+91 90000 00000 [Update in Admin]",
      organizationName:
        "TECH TITANS • Dept. of Information Technology, Dhanalakshmi Srinivasan University (School of Engineering & Technology)",
      websiteUrl: "https://vistarax.dsu.edu.in",
      socialGithub: "https://github.com",
      socialLinkedin: "https://linkedin.com",
      socialTwitter: "https://x.com",
      socialInstagram: "https://instagram.com",
      socialDiscord: "https://discord.com",
      aboutVision:
        "To enhance students' technical skills, creativity, problem-solving abilities, teamwork, leadership, and industry readiness through hands-on development and rapid prototyping.",
      aboutMission:
        "Provide students with a dynamic 24-hour platform to identify real-world problems, explore emerging technologies, strengthen practical knowledge, and compete in a supportive innovation environment.",
      aboutWhoCanJoin:
        "Students from engineering and technology disciplines eager to ideate, design, develop, test, and present functional prototypes. Participate individually or as a squad.",
      statsPrizePool: "Exciting Prizes",
      statsBuildersTarget: "24 HRS",
      statsMentorsCount: "4 Phases",
      statsCollegesCount: "6 Criteria",
      isPlaceholderNoticeOn: true,
    },
  });

  // 3. Hackathon Tracks
  const tracks = [
    {
      slug: "artificial-intelligence",
      title: "Artificial Intelligence",
      shortDescription: "Smart agents, ML pipelines, computer vision, and generative AI prototypes.",
      description:
        "Build intelligent applications solving real-world problems using machine learning, LLMs, RAG architectures, or edge AI within 24 hours.",
      iconName: "BrainCircuit",
      accentColor: "#00F0FF",
      prizeNote: "Best AI Innovation Award",
      maxTeams: 60,
      sortOrder: 1,
    },
    {
      slug: "web-development",
      title: "Web & App Development",
      shortDescription: "Full-stack web platforms, mobile apps, real-time tools, and 3D interfaces.",
      description:
        "Design fast, responsive, and intuitive digital products with modern frameworks, cloud APIs, and standout UI/UX craft.",
      iconName: "Globe",
      accentColor: "#EC4899",
      prizeNote: "Best Full-Stack Build Award",
      maxTeams: 55,
      sortOrder: 2,
    },
    {
      slug: "cybersecurity",
      title: "Cybersecurity",
      shortDescription: "AppSec automation, phishing defense, zero-trust tools, and threat detection.",
      description:
        "Protect digital systems and user privacy with anomaly detection, cryptographic verification, and resilient security workflows.",
      iconName: "ShieldCheck",
      accentColor: "#10B981",
      prizeNote: "Best Cyber Defense Award",
      maxTeams: 40,
      sortOrder: 3,
    },
    {
      slug: "fintech",
      title: "FinTech & Smart Payments",
      shortDescription: "UPI innovation, fraud protection, personal finance, and MSME banking tools.",
      description:
        "Reimagine financial inclusion, payment verification, expense intelligence, and safe digital commerce.",
      iconName: "Landmark",
      accentColor: "#F59E0B",
      prizeNote: "Best FinTech Prototype Award",
      maxTeams: 45,
      sortOrder: 4,
    },
    {
      slug: "healthcare-technology",
      title: "Healthcare Technology",
      shortDescription: "Triage assistants, patient tracking, accessibility tech, and wellness apps.",
      description:
        "Create impactful health solutions enhancing diagnostics, clinician efficiency, remote care, and community wellness.",
      iconName: "HeartPulse",
      accentColor: "#A855F7",
      prizeNote: "Best HealthTech Impact Award",
      maxTeams: 40,
      sortOrder: 5,
    },
    {
      slug: "sustainable-innovation",
      title: "Sustainable Innovation",
      shortDescription: "Smart campus energy, agri-tech, waste tracking, and climate resilience.",
      description:
        "Tackle environmental and sustainability challenges using sensors, analytics, automation, and civic innovation.",
      iconName: "Leaf",
      accentColor: "#22C55E",
      prizeNote: "Best Green Impact Award",
      maxTeams: 35,
      sortOrder: 6,
    },
    {
      slug: "open-innovation",
      title: "Open Innovation",
      shortDescription: "Wildcard ideas, IoT hardware, EdTech, smart mobility, and emerging tech.",
      description:
        "Identify any pressing real-world problem and deliver a compelling working prototype evaluated on feasibility and impact.",
      iconName: "Sparkles",
      accentColor: "#38BDF8",
      prizeNote: "Judges' Wildcard Award",
      maxTeams: 50,
      sortOrder: 7,
    },
  ];

  for (const track of tracks) {
    await prisma.hackathonTrack.upsert({
      where: { slug: track.slug },
      update: {},
      create: track,
    });
  }

  // 4. Complete Exact 24-Hour Agenda from DSU Poster
  await prisma.timelineItem.deleteMany({});
  await prisma.timelineItem.createMany({
    data: [
      { phase: "INAUGURATION", title: "Tamil Thai Vazhthu", dateLabel: "11:00 AM – 11:05 AM", description: "Invocation and formal commencement of VISTARAX 2K26.", iconName: "Sparkles", sortOrder: 1, isHighlight: false },
      { phase: "INAUGURATION", title: "Lighting of the Lamp", dateLabel: "11:05 AM – 11:10 AM", description: "Ceremonial lighting by dignitaries and Department of IT faculty.", iconName: "Zap", sortOrder: 2, isHighlight: false },
      { phase: "INAUGURATION", title: "Welcome Address", dateLabel: "11:10 AM – 11:20 AM", description: "Warm welcome to student innovators and guest mentors.", iconName: "Rocket", sortOrder: 3, isHighlight: false },
      { phase: "INAUGURATION", title: "Presidential Address", dateLabel: "11:20 AM – 11:30 AM", description: "Opening keynote on engineering excellence and rapid innovation.", iconName: "Award", sortOrder: 4, isHighlight: false },
      { phase: "INAUGURATION", title: "Felicitation Address", dateLabel: "11:30 AM – 11:40 AM", description: "Special words of encouragement from university leadership.", iconName: "BadgeCheck", sortOrder: 5, isHighlight: false },
      { phase: "INAUGURATION", title: "Guest Honouring", dateLabel: "11:40 AM – 11:50 AM", description: "Recognizing distinguished guests, judges, and mentors.", iconName: "Trophy", sortOrder: 6, isHighlight: false },
      { phase: "INAUGURATION", title: "Hackathon Rules & Guidelines", dateLabel: "11:50 AM – 12:00 PM", description: "Briefing on judging criteria, submission format, and arena etiquette.", iconName: "ShieldCheck", sortOrder: 7, isHighlight: true },
      { phase: "PHASE 1", title: "Phase 1 – Problem Statement & Solution Finalization", dateLabel: "12:00 PM – 01:00 PM", description: "Teams lock their real-world problem, architecture plan, and core MVP scope.", iconName: "Code2", sortOrder: 8, isHighlight: true },
      { phase: "PHASE 1", title: "Phase 1 – Evaluation", dateLabel: "01:00 PM – 02:00 PM", description: "First checkpoint review verifying problem clarity and feasibility.", iconName: "Gavel", sortOrder: 9, isHighlight: false },
      { phase: "BREAK", title: "Lunch Break", dateLabel: "02:00 PM – 02:30 PM", description: "Recharge and network with fellow teams.", iconName: "Sparkles", sortOrder: 10, isHighlight: false },
      { phase: "PHASE 2", title: "Phase 2 – Prototype Development", dateLabel: "02:30 PM – 04:30 PM", description: "Hands-on coding, UI scaffolding, and core integration sprint.", iconName: "Terminal", sortOrder: 11, isHighlight: true },
      { phase: "BREAK", title: "Tea & Refreshment Break", dateLabel: "04:30 PM – 04:45 PM", description: "Quick energy boost before the evening build push.", iconName: "Zap", sortOrder: 12, isHighlight: false },
      { phase: "PHASE 2", title: "Phase 2 – Development", dateLabel: "04:45 PM – 07:00 PM", description: "Feature build-out, API wiring, and early testing.", iconName: "Layers", sortOrder: 13, isHighlight: false },
      { phase: "PHASE 2", title: "Phase 2 – Evaluation", dateLabel: "07:00 PM – 08:00 PM", description: "Mid-way technical review on working prototype progress.", iconName: "Gavel", sortOrder: 14, isHighlight: false },
      { phase: "BREAK", title: "Dinner Break", dateLabel: "08:00 PM – 08:30 PM", description: "Evening meal and mentor discussions.", iconName: "Sparkles", sortOrder: 15, isHighlight: false },
      { phase: "PHASE 3", title: "Phase 3 – Advanced Development", dateLabel: "08:30 PM – 12:30 AM", description: "Deep overnight sprint for advanced features, AI/ML models, and backend hardening.", iconName: "Cpu", sortOrder: 16, isHighlight: true },
      { phase: "BREAK", title: "Midnight Refreshment Break", dateLabel: "12:30 AM – 12:45 AM", description: "Late-night coffee and snacks for builders.", iconName: "Zap", sortOrder: 17, isHighlight: false },
      { phase: "PHASE 3", title: "Phase 3 – Enhancement & Implementation", dateLabel: "12:45 AM – 05:00 AM", description: "Performance tuning, bug squashing, and responsive polish.", iconName: "Code2", sortOrder: 18, isHighlight: false },
      { phase: "PHASE 3", title: "Phase 3 – Evaluation", dateLabel: "05:00 AM – 06:00 AM", description: "Pre-dawn jury inspection of technical implementation & reliability.", iconName: "Gavel", sortOrder: 19, isHighlight: false },
      { phase: "PHASE 4", title: "Phase 4 – Final Development & Testing", dateLabel: "06:00 AM – 08:00 AM", description: "End-to-end testing, security checks, and deployment verification.", iconName: "ShieldCheck", sortOrder: 20, isHighlight: true },
      { phase: "BREAK", title: "Breakfast & Refreshment Break", dateLabel: "08:00 AM – 08:15 AM", description: "Morning refreshment before final polish.", iconName: "Sparkles", sortOrder: 21, isHighlight: false },
      { phase: "PHASE 4", title: "Phase 4 – Final Development", dateLabel: "08:15 AM – 10:00 AM", description: "Demo rehearsal, pitch deck freeze, and final commits.", iconName: "UploadCloud", sortOrder: 22, isHighlight: false },
      { phase: "PHASE 4", title: "Phase 4 – Final Evaluation", dateLabel: "10:00 AM – 11:00 AM", description: "Final live demo judged on innovation, technical depth, feasibility, impact, and presentation.", iconName: "Gavel", sortOrder: 23, isHighlight: true },
      { phase: "FINALE", title: "Prize Distribution", dateLabel: "11:00 AM – 11:30 AM", description: "Winners announcement, trophies, certificates, and closing celebration!", iconName: "Trophy", sortOrder: 24, isHighlight: true },
    ],
  });

  // 5. Prizes
  const prizeCount = await prisma.prize.count();
  if (prizeCount === 0) {
    await prisma.prize.createMany({
      data: [
        { rankLabel: "1ST PLACE", title: "Grand Winner", amountText: "Cash Prize + Trophy", perks: "Champion trophy, winner certificates, recognition, and exclusive TECH TITANS goodies [Edit amounts in Admin].", tier: "FIRST", sortOrder: 1 },
        { rankLabel: "2ND PLACE", title: "First Runner-Up", amountText: "Cash Prize + Trophy", perks: "Runner-up trophy, merit certificates, and special swag kits [Edit amounts in Admin].", tier: "SECOND", sortOrder: 2 },
        { rankLabel: "3RD PLACE", title: "Second Runner-Up", amountText: "Cash Prize + Trophy", perks: "Second runner-up trophy, merit certificates, and goodies [Edit amounts in Admin].", tier: "THIRD", sortOrder: 3 },
        { rankLabel: "SPECIAL AWARD", title: "Best Innovative Solution", amountText: "Special Trophy", perks: "Awarded for standout originality and real-world feasibility.", tier: "SPECIAL", sortOrder: 4 },
        { rankLabel: "SPECIAL AWARD", title: "Best Technical Execution", amountText: "Special Trophy", perks: "Recognizing rock-solid engineering, security, and live reliability.", tier: "SPECIAL", sortOrder: 5 },
        { rankLabel: "SPECIAL AWARD", title: "Best UI / Pitch Presentation", amountText: "Special Trophy", perks: "Celebrating compelling storytelling, usability, and visual polish.", tier: "SPECIAL", sortOrder: 6 },
        { rankLabel: "ALL PARTICIPANTS", title: "Certificates & Refreshments", amountText: "Included", perks: "Participation certificates, meals (lunch, dinner, breakfast), midnight refreshments, and arena support.", tier: "PERK", sortOrder: 7 },
      ],
    });
  }

  // 6. Sponsors / Organizers
  const sponsorCount = await prisma.sponsor.count();
  if (sponsorCount === 0) {
    await prisma.sponsor.createMany({
      data: [
        { name: "Dhanalakshmi Srinivasan University", tier: "PLATINUM", logoText: "DSU", description: "School of Engineering & Technology — Host University", sortOrder: 1 },
        { name: "Department of Information Technology", tier: "PLATINUM", logoText: "DEPT. OF IT", description: "Innovate • Collaborate • Excel — Host Department", sortOrder: 2 },
        { name: "TECH TITANS", tier: "GOLD", logoText: "TECH TITANS", description: "Student Organizing Collective", sortOrder: 3 },
        { name: "Sponsor Slot Open", tier: "SILVER", logoText: "YOUR BRAND", description: "Configurable via Admin Dashboard → Sponsors", sortOrder: 4 },
        { name: "Community Partner Slot", tier: "COMMUNITY", logoText: "DEV COMMUNITY", description: "Configurable via Admin Dashboard → Sponsors", sortOrder: 5 },
        { name: "Knowledge Partner Slot", tier: "KNOWLEDGE", logoText: "MENTOR GUILD", description: "Configurable via Admin Dashboard → Sponsors", sortOrder: 6 },
      ],
    });
  }

  // 7. FAQs
  await prisma.faqItem.deleteMany({});
  await prisma.faqItem.createMany({
    data: [
      { category: "Eligibility", question: "Who can participate in VISTARAX 2K26?", answer: "Students interested in software development, AI, design, cybersecurity, and problem solving can participate as solo innovators or in teams of 2 to 4 members.", sortOrder: 1 },
      { category: "Format", question: "How long is the hackathon?", answer: "VISTARAX 2K26 is a 24-hour non-stop on-campus hackathon running from 11:00 AM through 11:30 AM the next day, across 4 evaluated development phases.", sortOrder: 2 },
      { category: "Judging", question: "How will projects be evaluated?", answer: "Projects are evaluated across 4 checkpoints by a panel on Innovation, Technical Implementation, Functionality, Feasibility, Impact, and Presentation.", sortOrder: 3 },
      { category: "Payment", question: "How do I pay the registration fee securely?", answer: "After completing the 3-step form, scan our verified official UPI QR code (or tap 'Open in UPI App' on mobile), pay the exact displayed fee, then upload your payment screenshot and 12-digit UTR number.", sortOrder: 4 },
      { category: "Payment", question: "Is payment automatically approved after uploading a screenshot?", answer: "No. For security and fraud prevention, every transaction UTR and receipt screenshot is manually verified by the TECH TITANS organizing team before your pass is confirmed.", sortOrder: 5 },
      { category: "Teams", question: "What is the allowed team size?", answer: "You can register as an Individual or form a Team of 2 to 4 members under one consolidated registration ID and payment.", sortOrder: 6 },
      { category: "Event", question: "Are meals and certificates provided?", answer: "Yes! The 24-hour agenda includes Lunch, Tea & Refreshments, Dinner, Midnight Refreshments, Breakfast, and verified certificates for participants.", sortOrder: 7 },
      { category: "Support", question: "Who should I contact for queries?", answer: `Reach out to the TECH TITANS organizing desk at ${adminEmail} or check your Participant Dashboard for live announcements.`, sortOrder: 8 },
    ],
  });

  // 8. Announcements
  const annCount = await prisma.announcement.count();
  if (annCount === 0) {
    await prisma.announcement.createMany({
      data: [
        {
          title: "Welcome to VISTARAX 2K26 — 24-Hour Hackathon",
          message:
            "Organized by TECH TITANS, Dept. of Information Technology, Dhanalakshmi Srinivasan University. Complete your registration, upload your UPI receipt + UTR, and watch your dashboard for verification updates!",
          priority: "IMPORTANT",
          audience: "ALL",
          createdById: admin.id,
        },
      ],
    });
  }

  // 9. Upsert Requested Tester Participant Account with Live Sample Registration
  const firstTrack = await prisma.hackathonTrack.findUnique({ where: { slug: "artificial-intelligence" } });
  const testerUser = await prisma.user.upsert({
    where: { email: testerEmail },
    update: {
      fullName: testerName,
      role: "PARTICIPANT",
      ...(process.env.SEED_TESTER_PASSWORD ? { passwordHash: hashPassword(testerPassword) } : {}),
    },
    create: {
      email: testerEmail,
      fullName: testerName,
      passwordHash: hashPassword(testerPassword),
      role: "PARTICIPANT",
    },
  });

  const existingTesterPart = await prisma.participant.findUnique({ where: { userId: testerUser.id } });
  if (!existingTesterPart && firstTrack) {
    const p = await prisma.participant.create({
      data: {
        userId: testerUser.id,
        fullName: testerName,
        email: testerEmail,
        mobile: "9876543210",
        college: "Dhanalakshmi Srinivasan University",
        department: "Information Technology",
        yearOfStudy: "3rd Year",
        city: "Trichy",
        country: "India",
      },
    });
    const reg = await prisma.registration.create({
      data: {
        registrationCode: "VX26-TEST01",
        participantId: p.id,
        participationType: "TEAM",
        trackId: firstTrack.id,
        status: "REGISTERED",
        teamNameSnapshot: "Vistarax Testers",
        teamSize: 2,
        totalFee: 600,
        currency: "INR",
        agreedTerms: true,
      },
    });
    await prisma.team.create({
      data: {
        name: "Vistarax Testers",
        size: 2,
        leaderId: p.id,
        registrationId: reg.id,
        members: {
          create: [
            { fullName: testerName, email: testerEmail, isLeader: true, roleLabel: "Team Leader" },
            { fullName: "Demo Teammate", email: "teammate@vistarax.demo", isLeader: false, roleLabel: "Developer" },
          ],
        },
      },
    });
    await prisma.payment.create({
      data: {
        registrationId: reg.id,
        amountExpected: 600,
        currency: "INR",
        upiIdSnapshot: officialUpiId,
        status: "PENDING_PAYMENT",
      },
    });
  }

  console.log("VISTARAX 2K26 seed complete!");
  console.log(`Admin account ready: ${adminEmail}`);
  console.log(`Tester participant ready: ${testerEmail}`);
  console.log(`Official QR linked: ${Boolean(qrStorageKey)}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
