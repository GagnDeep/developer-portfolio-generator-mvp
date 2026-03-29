export type GithubProfile = {
  avatarUrl: string;
  bio: string | null;
  blog: string | null;
  company: string | null;
  followers: number;
  following: number;
  location: string | null;
  name: string | null;
  profileUrl: string;
  publicRepos: number;
  username: string;
};

export type RepoSummary = {
  description: string | null;
  forks: number;
  homepage: string | null;
  language: string | null;
  name: string;
  stars: number;
  updatedAt: string;
  url: string;
};

export type LanguageStat = {
  color: string;
  count: number;
  name: string;
  percent: number;
};

export type ContributionWeek = {
  total: number;
  weekLabel: string;
};

export type ContributionSummary = {
  lastYearTotal: number;
  recentWeeks: ContributionWeek[];
};

export type PortfolioData = {
  fetchedAt: string;
  profile: GithubProfile;
  repos: RepoSummary[];
  topLanguages: LanguageStat[];
  contributionSummary: ContributionSummary;
};
