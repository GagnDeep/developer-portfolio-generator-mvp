import { readCachedPortfolio, writeCachedPortfolio } from "@/lib/db";
import type {
  ContributionSummary,
  ContributionWeek,
  GithubProfile,
  LanguageStat,
  PortfolioData,
  RepoSummary,
} from "@/lib/types";

const GITHUB_API_BASE = "https://api.github.com";

const languageColors: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  Go: "#00ADD8",
  Rust: "#dea584",
  Java: "#b07219",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Shell: "#89e051",
  Ruby: "#701516",
  PHP: "#4F5D95",
  C: "#555555",
  "C++": "#f34b7d",
  Swift: "#f05138",
  Kotlin: "#A97BFF",
  Dart: "#00B4AB",
  Vue: "#41b883",
};

async function githubFetch<T>(path: string): Promise<T> {
  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "User-Agent": "oss-portfolio-generator",
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const response = await fetch(`${GITHUB_API_BASE}${path}`, {
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("GitHub user not found.");
    }

    if (response.status === 403) {
      throw new Error("GitHub rate limit exceeded. Add GITHUB_TOKEN and try again.");
    }

    throw new Error(`GitHub request failed with status ${response.status}.`);
  }

  return response.json() as Promise<T>;
}

function normalizeBlog(blog: string | null) {
  if (!blog) {
    return null;
  }

  if (blog.startsWith("http://") || blog.startsWith("https://")) {
    return blog;
  }

  return `https://${blog}`;
}

function buildLanguageStats(repos: RepoSummary[]): LanguageStat[] {
  const totals = new Map<string, number>();

  for (const repo of repos) {
    if (!repo.language) {
      continue;
    }

    totals.set(repo.language, (totals.get(repo.language) || 0) + 1);
  }

  const totalReposWithLanguage = [...totals.values()].reduce((sum, value) => sum + value, 0);

  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({
      name,
      count,
      color: languageColors[name] || "#94a3b8",
      percent: totalReposWithLanguage === 0 ? 0 : Math.round((count / totalReposWithLanguage) * 100),
    }));
}

function parseContributionSvg(svg: string): ContributionSummary {
  const rectRegex =
    /data-date="(\d{4}-\d{2}-\d{2})"[\s\S]*?<tool-tip[^>]*>([^<]+)<\/tool-tip>/g;

  const dailyPoints: { count: number; date: string }[] = [];
  let match: RegExpExecArray | null;

  while ((match = rectRegex.exec(svg)) !== null) {
    const tooltip = match[2] || "";
    const countMatch = tooltip.match(/(\d+)\s+contribution/);

    dailyPoints.push({
      count: countMatch ? Number(countMatch[1]) : 0,
      date: match[1] || "",
    });
  }

  const lastYearTotal = dailyPoints.reduce((sum, point) => sum + point.count, 0);
  const weekly = new Map<string, number>();

  for (const point of dailyPoints) {
    const date = new Date(point.date);
    const weekStart = new Date(date);
    weekStart.setUTCDate(date.getUTCDate() - date.getUTCDay());
    const key = weekStart.toISOString().slice(0, 10);
    weekly.set(key, (weekly.get(key) || 0) + point.count);
  }

  const recentWeeks: ContributionWeek[] = [...weekly.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-8)
    .map(([weekLabel, total]) => ({
      weekLabel,
      total,
    }));

  return { lastYearTotal, recentWeeks };
}

async function fetchContributionSummary(username: string): Promise<ContributionSummary> {
  const response = await fetch(`https://github.com/users/${username}/contributions`, {
    headers: {
      "User-Agent": "oss-portfolio-generator",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return {
      lastYearTotal: 0,
      recentWeeks: [],
    };
  }

  const svg = await response.text();
  return parseContributionSvg(svg);
}

export async function getPortfolioData(username: string): Promise<PortfolioData> {
  const normalized = username.trim().replace(/^@/, "");

  if (!normalized) {
    throw new Error("Enter a GitHub username.");
  }

  const cached = readCachedPortfolio(normalized);

  if (cached) {
    return JSON.parse(cached) as PortfolioData;
  }

  const [user, repos, contributionSummary] = await Promise.all([
    githubFetch<{
      avatar_url: string;
      bio: string | null;
      blog: string | null;
      company: string | null;
      followers: number;
      following: number;
      location: string | null;
      login: string;
      name: string | null;
      html_url: string;
      public_repos: number;
    }>(`/users/${normalized}`),
    githubFetch<
      Array<{
        description: string | null;
        forks_count: number;
        homepage: string | null;
        html_url: string;
        language: string | null;
        name: string;
        stargazers_count: number;
        updated_at: string;
        fork: boolean;
      }>
    >(`/users/${normalized}/repos?per_page=100&sort=updated&type=owner`),
    fetchContributionSummary(normalized),
  ]);

  const profile: GithubProfile = {
    avatarUrl: user.avatar_url,
    bio: user.bio,
    blog: normalizeBlog(user.blog),
    company: user.company,
    followers: user.followers,
    following: user.following,
    location: user.location,
    name: user.name,
    profileUrl: user.html_url,
    publicRepos: user.public_repos,
    username: user.login,
  };

  const ownerRepos = repos.filter((repo) => !repo.fork);
  const repoUniverse: RepoSummary[] = ownerRepos.map((repo) => ({
    description: repo.description,
    forks: repo.forks_count,
    homepage: repo.homepage,
    language: repo.language,
    name: repo.name,
    stars: repo.stargazers_count,
    updatedAt: repo.updated_at,
    url: repo.html_url,
  }));

  const repoSummaries = [...repoUniverse]
    .sort((a, b) => {
      if (b.stars !== a.stars) {
        return b.stars - a.stars;
      }

      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    })
    .slice(0, 8);

  const portfolio: PortfolioData = {
    fetchedAt: new Date().toISOString(),
    profile,
    repos: repoSummaries,
    topLanguages: buildLanguageStats(repoUniverse),
    contributionSummary,
  };

  writeCachedPortfolio(normalized, JSON.stringify(portfolio));
  return portfolio;
}
