import raw from "./facts.json";

/** A link to where a claim can be checked. Every fact on the site carries at least one. */
export interface Source {
  label: string;
  url: string;
}

export interface Link {
  label: string;
  url: string;
}

export interface Person {
  name: string;
  pronouns: string;
  tagline: string;
  location: string;
  summary: string;
  links: Link[];
}

/** A headline number. Shown with a count-up, so it must be exact. */
export interface Stat {
  id: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  separator?: string;
  label: string;
  sources: Source[];
}

export interface Role {
  id: string;
  title: string;
  org: string;
  start: string;
  end: string | null;
  location: string;
  summary: string;
  sources: Source[];
}

export interface Win {
  id: string;
  event: string;
  result: string;
  detail: string;
  project: string;
  team: string[];
  sources: Source[];
}

export interface ProjectLinks {
  repo?: string;
  demo?: string;
  video?: string;
  writeup?: string;
}

export interface Project {
  id: string;
  name: string;
  oneLiner: string;
  tags: string[];
  featured: boolean;
  links: ProjectLinks;
  sources: Source[];
}

export interface Writing {
  id: string;
  title: string;
  date: string;
  url: string;
  sources: Source[];
}

export interface Education {
  id: string;
  school: string;
  degree: string;
  start: string;
  end: string;
  sources: Source[];
}

export interface Honor {
  id: string;
  title: string;
  issuer: string;
  date: string;
  sources: Source[];
}

export interface Facts {
  person: Person;
  stats: Stat[];
  roles: Role[];
  wins: Win[];
  projects: Project[];
  writing: Writing[];
  education: Education[];
  honors: Honor[];
}

export const facts: Facts = raw satisfies Facts;

export function projectById(id: string): Project | undefined {
  return facts.projects.find((p) => p.id === id);
}
