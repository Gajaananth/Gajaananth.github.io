export interface Achievement {
  id: string;
  title: string;
  issuer: string;
  recognition: string;
  date?: string;
  dateTime?: string;
  description?: string;
  credentialId?: string;
  image: string;
  imageAlt: string;
  pdfUrl?: string;
  verificationUrl?: string;
}

const achievementRecords: Achievement[] = [
  {
    id: "google-cloud-ai-builder-cup-2026",
    title: "Google Cloud AI Builder Cup 2026",
    issuer: "Google Cloud",
    recognition: "Certificate of Participation",
    date: "27 Dec 2026",
    dateTime: "2026-12-27",
    description: "Project submitted",
    credentialId: "2026H2S12GCAIBCPS-P02380",
    image: "/assets/certificates/ai-builder-cup-2026.webp",
    imageAlt: "Google Cloud AI Builder Cup 2026 Certificate of Participation",
    pdfUrl: "/assets/certificates/2026H2S12GCAIBCPS-P02380.pdf",
    verificationUrl:
      "https://certificate.hack2skill.com/claim/96e3b4feb74af46969a78a01271bfc154d7d1983c7db0879ba3304cfa8f3ded5",
  },
  {
    id: "hackerrank-orchestrate-2026",
    title: "HackerRank Orchestrate",
    issuer: "HackerRank",
    recognition: "Rank #561 of 4,459",
    date: "December 2026",
    dateTime: "2026-12",
    description: "Built and deployed an AI agent",
    image: "/assets/certificates/orchestrate-rank-certificate.webp",
    imageAlt: "HackerRank Orchestrate certificate showing rank #561 of 4,459",
  },
  {
    id: "google-gen-ai-apac-builder-2026",
    title: "Google Gen AI APAC Builder 2026",
    issuer: "Google Cloud",
    recognition: "Featured Builder",
    image: "/assets/certificates/genai-apac-builder-2026.webp",
    imageAlt: "Google Gen AI APAC Builder 2026 Featured Builder certificate",
  },
];

export const achievements: Achievement[] = Array.from(
  new Map(achievementRecords.map((achievement) => [achievement.id, achievement])).values(),
);
