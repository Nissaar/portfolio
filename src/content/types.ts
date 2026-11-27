// Shape of resume.json in the Nissaar/Resume repository (the single source of truth
// for experience, certifications, skills, education and hobbies).

export interface Link {
  label: string;
  url: string;
}

export interface Resume {
  name: string;
  tagline: string;
  summary: string;
  contact: {
    email: string;
    location: string;
    homepage?: Link;
    linkedin?: Link;
    github?: Link;
    credly?: Link;
    // phone and address exist in resume.json but are never rendered on the site.
    [key: string]: unknown;
  };
  experience: { title: string; company: string; dates: string; items: string[] }[];
  openSource: { name: string; url: string; links: Link[]; items: string[] }[];
  projects: { name: string; url?: string; items: string[] }[];
  technicalSkills: { category: string; items: string }[];
  keySkills: string[];
  certifications: {
    provider: string;
    items: { title: string; issueInfo: string; dates: string; linkLabel: string; linkUrl: string }[];
  }[];
  education: { title: string; institution: string; dates: string; modules: string[] }[];
  hobbies: string[];
}
