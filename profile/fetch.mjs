import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(__dirname, "config.json");
const dataDir = path.join(__dirname, "data");
const outPath = path.join(dataDir, "github.json");

const config = JSON.parse(await fs.readFile(configPath, "utf8"));
const username = config.username;
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log("No GITHUB_TOKEN found; skipping GitHub API fetch (render.mjs will use sample data).");
  process.exit(0);
}

const query = `
query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
          edges {
            size
            node { name color }
          }
        }
      }
    }
    pullRequests { totalCount }
    issues { totalCount }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "profile-cards-fetcher"
  },
  body: JSON.stringify({ query, variables: { login: username } })
});

if (!res.ok) {
  console.error(`GitHub GraphQL error: ${res.status} ${res.statusText}`);
  process.exit(1);
}

const json = await res.json();
if (json.errors) {
  console.error("GitHub GraphQL errors:", JSON.stringify(json.errors));
  process.exit(1);
}

const user = json.data.user;
const repos = user.repositories.nodes || [];
const stars = repos.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);

const langMap = new Map();
for (const repo of repos) {
  for (const edge of repo.languages?.edges || []) {
    const prev = langMap.get(edge.node.name) || { name: edge.node.name, size: 0, color: edge.node.color };
    prev.size += edge.size;
    langMap.set(edge.node.name, prev);
  }
}

const languages = [...langMap.values()].sort((a, b) => b.size - a.size);
const calendar = user.contributionsCollection.contributionCalendar;
const days = calendar.weeks.flatMap((w) => w.contributionDays);

let currentStreak = 0;
let longestStreak = 0;
let longestStart = "";
let longestEnd = "";
let run = 0;
let runStart = "";

for (const day of days) {
  if (day.contributionCount > 0) {
    if (run === 0) runStart = day.date;
    run += 1;
    if (run > longestStreak) {
      longestStreak = run;
      longestStart = runStart;
      longestEnd = day.date;
    }
  } else {
    run = 0;
  }
}

for (let i = days.length - 1; i >= 0; i -= 1) {
  if (days[i].contributionCount > 0) {
    currentStreak += 1;
  } else if (i === days.length - 1) {
    continue;
  } else {
    break;
  }
}

const output = {
  fetchedAt: new Date().toISOString(),
  username,
  stats: {
    commits: user.contributionsCollection.totalCommitContributions + (user.contributionsCollection.restrictedContributionsCount || 0),
    prs: user.pullRequests.totalCount,
    issues: user.issues.totalCount,
    stars,
    repos: user.repositories.totalCount,
    followers: user.followers.totalCount
  },
  languages,
  streak: {
    totalContributions: calendar.totalContributions,
    currentStreak,
    longestStreak,
    longestStart,
    longestEnd,
    weeks: calendar.weeks
  }
};

await fs.mkdir(dataDir, { recursive: true });
await fs.writeFile(outPath, JSON.stringify(output, null, 2));
console.log(`Saved GitHub data to ${outPath}`);
