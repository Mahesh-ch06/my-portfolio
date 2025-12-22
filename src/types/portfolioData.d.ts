// Type declarations for portfolioData.js
declare module '../data/portfolioData' {
  export const maheshInfo: {
    profile: {
      name: string;
      email: string;
      phone: string;
      linkedin: string;
      github: string;
      website: string;
      summary: string;
      tagline: string;
      location: string;
      yearsOfExperience: string;
    };
    education: {
      university: string;
      degree: string;
      duration: string;
      gpa: string;
      status: string;
      courses: string[];
      projects: string[];
      honors: string[];
    };
    skills: {
      languages: string[];
      frameworks: string[];
      technologies: string[];
      tools: string[];
      areas: string[];
      soft_skills: string[];
    };
    projects: Array<{
      name: string;
      tagline: string;
      type: string;
      description: string;
      highlights: string[];
      tech: string[];
      link: string;
      status: string;
      category: string;
    }>;
    certifications: Array<{
      name: string;
      issuer: string;
    }>;
    hackathons: Array<{
      event: string;
      year: string;
      detail: string;
      placement: string;
    }>;
    achievements: Array<{
      title: string;
      detail: string;
    }>;
  };
}
