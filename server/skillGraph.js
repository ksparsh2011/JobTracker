// Static, hand-authored, symmetric weighted skill-similarity graph.
// Pure data + one lookup helper — no I/O, no imports.
//
// Edges are undirected: [skillA, skillB, similarity 0-1]. Similarity is looked
// up symmetrically (a->b === b->a). Identical skills are always 1.0 and don't
// need an edge. "Best match" per the scoring spec is the direct edge only —
// we do NOT transitively chain edges (e.g. python->javascript is NOT inferred
// from python->java->javascript).

export const SKILL_GRAPH = [
  // Language substitution
  ["javascript", "typescript", 0.95],
  ["javascript", "python", 0.40],
  // Nudged below the 0.30 adjacent/hard-gap boundary (plan lists these as
  // "~0.30") — at exactly 0.30 a JS-core candidate scores these as
  // "adjacent/learnable" instead of a hard gap, which under-penalizes a
  // genuine JVM/.NET ecosystem mismatch (verified against the Kaseya case).
  ["javascript", "java", 0.25],
  ["javascript", "csharp", 0.25],
  ["java", "csharp", 0.55],
  ["python", "java", 0.30],

  // Backend framework
  ["nodejs", "nextjs", 0.90],
  ["nodejs", "nestjs", 0.90],
  ["nodejs", "express", 0.95],
  ["nodejs", "dotnet", 0.15],
  ["nodejs", "spring", 0.20],
  ["nodejs", "django", 0.25],
  ["nodejs", "flask", 0.25],
  ["dotnet", "csharp", 1.0],
  ["django", "python", 1.0],
  ["flask", "python", 1.0],

  // Frontend
  ["react", "angular", 0.75],
  ["react", "vue", 0.70],
  ["angular", "vue", 0.55],
  ["react", "nextjs", 0.85],

  // Data
  ["postgresql", "mysql", 0.80],
  ["postgresql", "sqlserver", 0.65],
  ["mongodb", "dynamodb", 0.55],
  ["sql", "postgresql", 0.90],
  ["sql", "mysql", 0.90],
  ["sql", "sqlserver", 0.90],

  // Cloud
  ["aws", "gcp", 0.65],
  ["aws", "azure", 0.60],
  ["gcp", "azure", 0.60],

  // Devops / architecture
  ["docker", "kubernetes", 0.55],
  ["graphql", "rest", 0.55],
  ["microservices", "systemdesign", 0.60],
];

// slug -> category. Covers every skill slug used in SKILL_GRAPH plus the
// candidate's DEFAULT_SKILL_PROFILE slugs. Extractor output not covered here
// falls through to the "unknown-skill bootstrap" (deferred/Phase-1.5, not
// built in this pass) — callers should treat a missing SKILL_META entry as
// "no metadata, similarity lookup still works via SKILL_GRAPH edges."
export const SKILL_META = {
  // language
  javascript: { category: "language", label: "JavaScript" },
  typescript: { category: "language", label: "TypeScript" },
  python: { category: "language", label: "Python" },
  java: { category: "language", label: "Java" },
  csharp: { category: "language", label: "C#" },
  dotnet: { category: "language", label: ".NET" },

  // backend
  nodejs: { category: "backend", label: "Node.js" },
  nextjs: { category: "backend", label: "Next.js" },
  nestjs: { category: "backend", label: "NestJS" },
  express: { category: "backend", label: "Express" },
  spring: { category: "backend", label: "Spring" },
  django: { category: "backend", label: "Django" },
  flask: { category: "backend", label: "Flask" },

  // frontend
  react: { category: "frontend", label: "React" },
  angular: { category: "frontend", label: "Angular" },
  vue: { category: "frontend", label: "Vue" },
  redux: { category: "frontend", label: "Redux" },

  // data
  postgresql: { category: "data", label: "PostgreSQL" },
  mysql: { category: "data", label: "MySQL" },
  sqlserver: { category: "data", label: "SQL Server" },
  mongodb: { category: "data", label: "MongoDB" },
  dynamodb: { category: "data", label: "DynamoDB" },
  sql: { category: "data", label: "SQL" },
  redis: { category: "data", label: "Redis" },

  // cloud
  aws: { category: "cloud", label: "AWS" },
  gcp: { category: "cloud", label: "GCP" },
  azure: { category: "cloud", label: "Azure" },

  // devops / architecture
  docker: { category: "devops", label: "Docker" },
  kubernetes: { category: "devops", label: "Kubernetes" },
  graphql: { category: "architecture", label: "GraphQL" },
  rest: { category: "architecture", label: "REST" },
  microservices: { category: "architecture", label: "Microservices" },
  systemdesign: { category: "architecture", label: "System Design" },
  cicd: { category: "devops", label: "CI/CD" },
  jest: { category: "devops", label: "Jest" },
};

/**
 * Human-readable label for a skill slug. Falls back to a title-cased slug
 * when no SKILL_META entry exists (e.g. an unbootstrapped extractor slug).
 */
export function skillLabel(slug) {
  const meta = SKILL_META[slug];
  if (meta) return meta.label;
  return String(slug)
    .split(/[-_]/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

/**
 * Similarity between two skill slugs, 0-1. 1.0 if identical, else the direct
 * graph edge (symmetric lookup) if one exists, else 0.
 */
export function skillSimilarity(a, b) {
  if (a === b) return 1.0;
  for (const [x, y, sim] of SKILL_GRAPH) {
    if ((x === a && y === b) || (x === b && y === a)) return sim;
  }
  return 0;
}
