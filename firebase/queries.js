export const QUERIES = {
  userByUid: {
    collection: "users",
    collectionGroup: "users",
    scope: "DOCUMENT",
    where: [],
    orderBy: [],
  },
  usernameByName: {
    collection: "usernames",
    collectionGroup: "usernames",
    scope: "DOCUMENT",
    where: [],
    orderBy: [],
  },
  userSolvedAll: {
    collection: "users/{uid}/solved",
    collectionGroup: "solved",
    scope: "COLLECTION",
    where: [],
    orderBy: [],
  },
  userActivityMonth: {
    collection: "users/{uid}/activity",
    collectionGroup: "activity",
    scope: "DOCUMENT",
    where: [],
    orderBy: [],
  },
  solvedForTrack: {
    collection: "users/{uid}/solved",
    collectionGroup: "solved",
    scope: "COLLECTION",
    where: ["trackId"],
    orderBy: [{ field: "solvedAt", direction: "DESCENDING" }],
  },
  leaderboardByTrackPeriod: {
    collection: "leaderboards",
    collectionGroup: "leaderboards",
    scope: "COLLECTION",
    where: ["trackId", "period"],
    orderBy: [{ field: "score", direction: "DESCENDING" }],
  },
  leaderboardGlobalPeriod: {
    collection: "leaderboards",
    collectionGroup: "leaderboards",
    scope: "COLLECTION",
    where: ["period"],
    orderBy: [{ field: "score", direction: "DESCENDING" }],
  },
  solutionsForProblem: {
    collection: "solutions",
    collectionGroup: "solutions",
    scope: "COLLECTION",
    where: ["trackId", "problemId", "status"],
    orderBy: [
      { field: "upvotes", direction: "DESCENDING" },
      { field: "createdAt", direction: "DESCENDING" },
    ],
  },
  solutionsByLanguage: {
    collection: "solutions",
    collectionGroup: "solutions",
    scope: "COLLECTION",
    where: ["trackId", "language", "status"],
    orderBy: [
      { field: "upvotes", direction: "DESCENDING" },
      { field: "createdAt", direction: "DESCENDING" },
    ],
  },
  solutionsByAuthor: {
    collection: "solutions",
    collectionGroup: "solutions",
    scope: "COLLECTION",
    where: ["authorId"],
    orderBy: [{ field: "createdAt", direction: "DESCENDING" }],
  },
  postsForTrack: {
    collection: "posts",
    collectionGroup: "posts",
    scope: "COLLECTION",
    where: ["trackId"],
    orderBy: [{ field: "createdAt", direction: "DESCENDING" }],
  },
  postsByAuthor: {
    collection: "posts",
    collectionGroup: "posts",
    scope: "COLLECTION",
    where: ["authorId"],
    orderBy: [{ field: "createdAt", direction: "DESCENDING" }],
  },
  contentForTrack: {
    collection: "content",
    collectionGroup: "content",
    scope: "COLLECTION",
    where: ["trackId", "type"],
    orderBy: [{ field: "updatedAt", direction: "DESCENDING" }],
  },
  contentByType: {
    collection: "content",
    collectionGroup: "content",
    scope: "COLLECTION",
    where: ["type"],
    orderBy: [{ field: "updatedAt", direction: "DESCENDING" }],
  },
  progressForTrack: {
    collection: "users/{uid}/progress",
    collectionGroup: "progress",
    scope: "COLLECTION",
    where: ["trackId"],
    orderBy: [{ field: "updatedAt", direction: "DESCENDING" }],
  },
  notificationsForUser: {
    collection: "users/{uid}/notifications",
    collectionGroup: "notifications",
    scope: "COLLECTION",
    where: ["userId", "read"],
    orderBy: [{ field: "createdAt", direction: "DESCENDING" }],
  },
  submissionsByStatus: {
    collection: "submissions",
    collectionGroup: "submissions",
    scope: "COLLECTION",
    where: ["status"],
    orderBy: [{ field: "createdAt", direction: "ASCENDING" }],
  },
  entitlementByUid: {
    collection: "entitlements",
    collectionGroup: "entitlements",
    scope: "DOCUMENT",
    where: [],
    orderBy: [],
  },
};

export function getCompositeIndexSpecs() {
  const specs = [];
  const seen = new Set();
  for (const [id, query] of Object.entries(QUERIES)) {
    if (query.where.length + query.orderBy.length <= 1) continue;
    const fields = [
      ...query.where.map((field) => ({ fieldPath: field, order: "ASCENDING" })),
      ...query.orderBy.map((item) => ({ fieldPath: item.field, order: item.direction })),
    ];
    const key = `${query.collectionGroup}:${fields.map((field) => `${field.fieldPath}:${field.order}`).join(",")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    specs.push({
      id,
      collectionGroup: query.collectionGroup,
      queryScope: query.scope === "DOCUMENT" ? "COLLECTION" : query.scope,
      fields,
    });
  }
  return specs;
}
