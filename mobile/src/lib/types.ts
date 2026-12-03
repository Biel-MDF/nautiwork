export type Company = { id: string; name: string; demo: boolean; initials: string; verified: boolean; logo: string | null };

export type JobCard = {
  id: string; title: string; area: string; location: string; workMode: string; contract: string; seniority: string;
  salary: string | null; publishedAt: string; skills: string[]; apprentice: boolean; pcd: boolean; company: Company;
  match: number | null; saved: boolean;
};

export type JobDetail = JobCard & {
  match: { score: number; criteria: { label: string; ratio: number; detail: string }[]; missing: string[] } | null;
  application: { status: string; label: string; updatedAt: string; deadline: Deadline } | null;
  minYears: number; description: string; responsibilities: string | null; requirements: string | null; benefits: string | null;
  companyAbout: string | null; url: string;
};

export type Deadline = { due: string; state: "pending" | "late" | "answered" };

export type Application = {
  id: string; status: string; label: string; match: number | null; createdAt: string; updatedAt: string; deadline: Deadline;
  job: { id: string; title: string; location: string; company: Company };
};

export type Notice = { id: string; title: string; body: string; link: string | null; read: boolean; createdAt: string };

export type Me = {
  id: string; name: string; email: string; role: "CANDIDATE" | "COMPANY" | "ADMIN"; emperor: boolean; unread: number; avatar: string | null;
  candidate: { headline: string | null; location: string | null; skills: number; applications: number; saved: number } | null;
};
