// Dados no formato que o app de celular usa: enxutos, já com rótulos em português e sem
// nada de contato (e-mail, telefone) de outras pessoas.
import { db } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { jobCardCompany } from "@/lib/queries";
import { appStatusLabel, contractLabel, salaryRange, seniorityLabel, workModeLabel } from "@/lib/labels";
import { monogram, splitDemo } from "@/lib/display";
import { computeCompatibility } from "./compatibility";
import { searchJobs } from "./jobs.service";
import { responseDeadline } from "./hiring";
import { jobViewer } from "./viewer";

type CardJob = Awaited<ReturnType<typeof searchJobs>>["items"][number];

function companyOf(c: CardJob["company"]) {
  const { name, demo } = splitDemo(c.name);
  return { id: c.id, name, demo, initials: monogram(c.name), verified: !!c.cnpjVerifiedAt,
    logo: c.user.image ? `/api/images/${c.userId}?v=${c.user.image.updatedAt.getTime()}` : null };
}

function card(j: CardJob) {
  return {
    id: j.id, title: j.title, area: j.area, location: j.location,
    workMode: workModeLabel[j.workMode], contract: contractLabel[j.contractType], seniority: seniorityLabel[j.seniority],
    salary: salaryRange(j.salaryMin, j.salaryMax), publishedAt: j.publishedAt.toISOString(),
    skills: j.skills.map((s) => s.skill.name).slice(0, 6), apprentice: j.forApprentice, pcd: j.pcdOnly,
    company: companyOf(j.company),
  };
}

export async function mobileJobs(params: Record<string, string>) {
  const viewer = await jobViewer();
  const res = await searchJobs(params, viewer.home, viewer.user?.role === "CANDIDATE" ? viewer.score : undefined);
  return {
    total: res.total, page: res.page, pages: res.pages, sort: res.sort,
    items: res.items.map((j) => ({ ...card(j), match: viewer.score(j) ?? null, saved: viewer.save(j.id) === "saved" })),
  };
}

export async function mobileJob(id: string) {
  const viewer = await jobViewer();
  const job = await db.job.findUnique({ where: { id }, include: { company: { select: { ...jobCardCompany.select, description: true } }, skills: { include: { skill: true } } } });
  if (!job || job.status !== "ACTIVE" || job.flagged) throw new HttpError(404, "Esta vaga não está mais no ar.");

  let match: null | { score: number; criteria: { label: string; ratio: number; detail: string }[]; missing: string[] } = null;
  let application: null | { status: string; label: string; updatedAt: string; deadline: { due: string; state: string } } = null;
  if (viewer.user?.role === "CANDIDATE") {
    const profile = await db.candidateProfile.findUnique({ where: { userId: viewer.user.id },
      select: { id: true, interestArea: true, workMode: true, location: true, yearsExperience: true, skills: { select: { skill: { select: { name: true } } } } } });
    if (profile) {
      const skills = profile.skills.map((s) => s.skill.name);
      if (skills.length || profile.interestArea) {
        const c = computeCompatibility({ skills, interestArea: profile.interestArea, workMode: profile.workMode, location: profile.location, yearsExperience: profile.yearsExperience },
          { skills: job.skills.map((s) => s.skill.name), area: job.area, workMode: job.workMode, location: job.location, minYears: job.minYears });
        match = { score: c.score, criteria: c.criteria.map(({ label, ratio, detail }) => ({ label, ratio, detail })), missing: c.missingSkills };
      }
      const app = await db.jobApplication.findUnique({ where: { jobId_candidateId: { jobId: job.id, candidateId: profile.id } }, select: { status: true, updatedAt: true, createdAt: true } });
      if (app) { const d = responseDeadline(app.createdAt, app.status); application = { status: app.status, label: appStatusLabel[app.status], updatedAt: app.updatedAt.toISOString(), deadline: { due: d.due.toISOString(), state: d.state } }; }
    }
  }
  return {
    ...card(job), match, application, saved: viewer.save(job.id) === "saved",
    minYears: job.minYears, description: job.description, responsibilities: job.responsibilities, requirements: job.requirements, benefits: job.benefits,
    companyAbout: job.company.description ?? null, url: `/jobs/${job.id}`,
  };
}

export async function mobileApplications(userId: string) {
  const profile = await db.candidateProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!profile) return { items: [] };
  const apps = await db.jobApplication.findMany({ where: { candidateId: profile.id }, orderBy: { updatedAt: "desc" }, take: 100,
    select: { id: true, status: true, compatibility: true, createdAt: true, updatedAt: true, rejectReason: true,
      job: { select: { id: true, title: true, location: true, company: jobCardCompany } } } });
  return { items: apps.map((a) => ({
    id: a.id, status: a.status, label: appStatusLabel[a.status], match: a.compatibility, createdAt: a.createdAt.toISOString(), updatedAt: a.updatedAt.toISOString(),
    deadline: (({ due, state }) => ({ due: due.toISOString(), state }))(responseDeadline(a.createdAt, a.status)),
    job: { id: a.job.id, title: a.job.title, location: a.job.location, company: companyOf(a.job.company) },
  })) };
}

export async function mobileMe(userId: string) {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, name: true, email: true, role: true, emperor: true,
    image: { select: { updatedAt: true } }, candidate: { select: { headline: true, location: true, _count: { select: { skills: true, applications: true, savedJobs: true } } } },
    _count: { select: { notifications: { where: { read: false } } } } } });
  return {
    id: user.id, name: splitDemo(user.name).name, email: user.email, role: user.role, emperor: user.emperor, unread: user._count.notifications,
    avatar: user.image ? `/api/images/${user.id}?v=${user.image.updatedAt.getTime()}` : null,
    candidate: user.candidate ? { headline: user.candidate.headline, location: user.candidate.location, skills: user.candidate._count.skills,
      applications: user.candidate._count.applications, saved: user.candidate._count.savedJobs } : null,
  };
}

export async function mobileSaved(userId: string) {
  const profile = await db.candidateProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!profile) return { items: [] };
  const rows = await db.savedJob.findMany({ where: { candidateId: profile.id, job: { status: "ACTIVE", flagged: false } }, orderBy: { createdAt: "desc" }, take: 100,
    select: { job: { include: { company: jobCardCompany, skills: { include: { skill: true } } } } } });
  return { items: rows.map((r) => ({ ...card(r.job), match: null, saved: true })) };
}
