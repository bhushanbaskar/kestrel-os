export interface MountedRoute {
  path: string;
  label: string;
  device: string;
  summary: string;
  aliases: string[];
}

export const MOUNTED_ROUTES: MountedRoute[] = [
  {
    path: "/",
    label: "ROOT DIRECTORY",
    device: "/dev/hda0",
    summary: "Primary mounted volume and active filesystem index.",
    aliases: ["home", "index", "root", "main", "start", "hda0"],
  },
  {
    path: "/docs",
    label: "OPERATOR MANUAL",
    device: "/dev/hda0/docs",
    summary: "Kestrel-92 firmware handbook, mounting rules, and error codes.",
    aliases: [
      "doc",
      "docs",
      "documentation",
      "manual",
      "guide",
      "help",
      "readme",
      "about",
      "about-us",
      "intro",
      "faq",
      "info",
    ],
  },
  {
    path: "/system",
    label: "HARDWARE TELEMETRY",
    device: "/dev/hda0/system",
    summary: "CHS disk geometry, CMOS registers, and bus health readout.",
    aliases: [
      "sys",
      "system",
      "bios",
      "cmos",
      "hardware",
      "status",
      "health",
      "config",
      "settings",
      "kernel",
      "diag",
      "diagnostics",
    ],
  },
  {
    path: "/archive",
    label: "DISK ARCHIVE",
    device: "/dev/hda0/archive",
    summary: "Recovered 1992 system logs, tape manifests, and snapshots.",
    aliases: [
      "arch",
      "archive",
      "archives",
      "log",
      "logs",
      "backup",
      "tape",
      "files",
      "projects",
      "project",
      "demo",
      "history",
    ],
  },
];

export interface RouteGuess {
  route: MountedRoute;
  reason: string;
  confidence: "HIGH" | "MEDIUM" | "FALLBACK";
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array<number>(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export function guessProbableMountTarget(pathname: string): RouteGuess {
  const cleanSegments = pathname
    .toLowerCase()
    .split("/")
    .map((seg) => seg.trim())
    .filter(Boolean);

  if (cleanSegments.length === 0) {
    return {
      route: MOUNTED_ROUTES[0],
      reason: "Empty path resolves directly to root volume /.",
      confidence: "HIGH",
    };
  }

  let bestMatch: {
    route: MountedRoute;
    score: number;
    matchedSegment: string;
    matchedAlias: string;
  } | null = null;

  for (const segment of cleanSegments) {
    const tokens = segment.split(/[-_.]+/).filter(Boolean);
    const candidates = [segment, ...tokens];

    for (const candidate of candidates) {
      for (const route of MOUNTED_ROUTES) {
        for (const alias of route.aliases) {
          if (candidate === alias) {
            return {
              route,
              reason: `Segment "${segment}" maps to active mount ${route.path}.`,
              confidence: "HIGH",
            };
          }

          if (
            candidate.length >= 3 &&
            (alias.startsWith(candidate) || candidate.startsWith(alias))
          ) {
            const score = 1;
            if (!bestMatch || score < bestMatch.score) {
              bestMatch = {
                route,
                score,
                matchedSegment: segment,
                matchedAlias: alias,
              };
            }
          }

          const dist = levenshtein(candidate, alias);
          const maxAllowed = candidate.length <= 4 ? 1 : 2;
          if (dist <= maxAllowed) {
            const score = dist + 0.5;
            if (!bestMatch || score < bestMatch.score) {
              bestMatch = {
                route,
                score,
                matchedSegment: segment,
                matchedAlias: alias,
              };
            }
          }
        }
      }
    }
  }

  if (bestMatch) {
    return {
      route: bestMatch.route,
      reason: `Segment "${bestMatch.matchedSegment}" closely matches ${bestMatch.route.path} ("${bestMatch.matchedAlias}").`,
      confidence: bestMatch.score <= 1.5 ? "HIGH" : "MEDIUM",
    };
  }

  return {
    route: MOUNTED_ROUTES[0],
    reason: `No valid volume label matched "${pathname}". Defaulting to Root Directory (/).`,
    confidence: "FALLBACK",
  };
}

