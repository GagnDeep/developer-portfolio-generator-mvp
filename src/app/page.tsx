import { SearchForm } from "@/components/SearchForm";
import { getRecentSearches } from "@/lib/db";
import { getPortfolioData } from "@/lib/github";

type HomePageProps = {
  searchParams: Promise<{ username?: string }>;
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const { username = "" } = await searchParams;
  const recentSearches = getRecentSearches();
  const normalizedUsername = username.trim().replace(/^@/, "");

  let errorMessage: string | null = null;
  let portfolio = null;

  if (normalizedUsername) {
    try {
      portfolio = await getPortfolioData(normalizedUsername);
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : "Something went wrong.";
    }
  }

  return (
    <main className="pageShell">
      <section className="hero">
        <p className="eyebrow">Self-hosted GitHub portfolio builder</p>
        <h1>Generate a portfolio that feels curated, not generic.</h1>
        <p className="heroCopy">
          Paste a GitHub username and this app assembles an opinionated portfolio
          from public profile metadata, standout repositories, language mix, and
          a rolling contribution snapshot. Results are cached locally in SQLite.
        </p>
        <SearchForm initialUsername={normalizedUsername} />
        {recentSearches.length > 0 ? (
          <div className="recentSearches">
            <span>Recent lookups</span>
            <div className="chipRow">
              {recentSearches.map((recent) => (
                <a key={recent} className="chip" href={`/?username=${recent}`}>
                  @{recent}
                </a>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {errorMessage ? <p className="errorBanner">{errorMessage}</p> : null}

      {portfolio ? (
        <section className="portfolioGrid">
          <article className="profileCard">
            <div className="profileHeader">
              <img
                alt={portfolio.profile.username}
                className="avatar"
                src={portfolio.profile.avatarUrl}
              />
              <div>
                <p className="profileName">
                  {portfolio.profile.name || portfolio.profile.username}
                </p>
                <a
                  className="profileHandle"
                  href={portfolio.profile.profileUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  @{portfolio.profile.username}
                </a>
              </div>
            </div>
            <p className="bio">{portfolio.profile.bio || "No public bio provided."}</p>
            <div className="metricGrid">
              <div>
                <span>Followers</span>
                <strong>{formatNumber(portfolio.profile.followers)}</strong>
              </div>
              <div>
                <span>Following</span>
                <strong>{formatNumber(portfolio.profile.following)}</strong>
              </div>
              <div>
                <span>Public repos</span>
                <strong>{formatNumber(portfolio.profile.publicRepos)}</strong>
              </div>
              <div>
                <span>Yearly contributions</span>
                <strong>{formatNumber(portfolio.contributionSummary.lastYearTotal)}</strong>
              </div>
            </div>
            <div className="metaList">
              {portfolio.profile.location ? <p>Location: {portfolio.profile.location}</p> : null}
              {portfolio.profile.company ? <p>Company: {portfolio.profile.company}</p> : null}
              {portfolio.profile.blog ? (
                <p>
                  Website:{" "}
                  <a href={portfolio.profile.blog} target="_blank" rel="noreferrer">
                    {portfolio.profile.blog}
                  </a>
                </p>
              ) : null}
              <p>Snapshot updated: {formatDate(portfolio.fetchedAt)}</p>
            </div>
          </article>

          <article className="panel">
            <div className="panelHeader">
              <h2>Language mix</h2>
              <p>Ranked by repository count.</p>
            </div>
            <div className="languageList">
              {portfolio.topLanguages.length > 0 ? (
                portfolio.topLanguages.map((language) => (
                  <div key={language.name} className="languageRow">
                    <div className="languageLabel">
                      <span
                        className="languageDot"
                        style={{ backgroundColor: language.color }}
                      />
                      <strong>{language.name}</strong>
                    </div>
                    <div className="languageMeter">
                      <div
                        className="languageMeterFill"
                        style={{
                          width: `${Math.max(language.percent, 8)}%`,
                          backgroundColor: language.color,
                        }}
                      />
                    </div>
                    <span className="languagePercent">{language.percent}%</span>
                  </div>
                ))
              ) : (
                <p>No language data found for public owner repositories.</p>
              )}
            </div>
          </article>

          <article className="panel">
            <div className="panelHeader">
              <h2>Contribution rhythm</h2>
              <p>Public activity from the GitHub contribution calendar.</p>
            </div>
            <div className="contributionBars">
              {portfolio.contributionSummary.recentWeeks.length > 0 ? (
                portfolio.contributionSummary.recentWeeks.map((week) => (
                  <div key={week.weekLabel} className="barGroup">
                    <div
                      className="bar"
                      style={{
                        height: `${Math.max(14, Math.min(week.total * 2, 180))}px`,
                      }}
                    />
                    <strong>{week.total}</strong>
                    <span>{formatDate(week.weekLabel)}</span>
                  </div>
                ))
              ) : (
                <p>No contribution data available.</p>
              )}
            </div>
          </article>

          <article className="panel repoPanel">
            <div className="panelHeader">
              <h2>Featured repositories</h2>
              <p>Top public projects ranked by stars, then recent activity.</p>
            </div>
            <div className="repoGrid">
              {portfolio.repos.map((repo) => (
                <a
                  key={repo.name}
                  className="repoCard"
                  href={repo.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <div className="repoTop">
                    <h3>{repo.name}</h3>
                    {repo.language ? <span>{repo.language}</span> : null}
                  </div>
                  <p>{repo.description || "No repository description provided."}</p>
                  <div className="repoMeta">
                    <span>{repo.stars} stars</span>
                    <span>{repo.forks} forks</span>
                    <span>Updated {formatDate(repo.updatedAt)}</span>
                  </div>
                  {repo.homepage ? <span className="repoLink">{repo.homepage}</span> : null}
                </a>
              ))}
            </div>
          </article>
        </section>
      ) : (
        <section className="emptyState">
          <div className="emptyCard">
            <p>Try `gaearon`, `sindresorhus`, or your own GitHub handle.</p>
            <p>
              The app uses public GitHub endpoints by default. Add `GITHUB_TOKEN`
              to raise rate limits and improve reliability.
            </p>
          </div>
        </section>
      )}
    </main>
  );
}
