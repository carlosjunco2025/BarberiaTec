import { z } from "zod";

const positive = (max: number) =>
  z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.number().int().max(max));

const listQuery = z.object({
  page: positive(1_000_000).default(1),
  limit: positive(100).default(25),
  q: z.string().trim().max(100).default(""),
});

export function parseListQuery(params: URLSearchParams) {
  return listQuery.safeParse({
    page: params.get("page") ?? undefined,
    limit: params.get("limit") ?? undefined,
    q: params.get("q") ?? undefined,
  });
}

export type ListQuery = z.infer<typeof listQuery>;

export function pageResult<T>(items: T[], query: ListQuery, total: number) {
  return { items, page: query.page, limit: query.limit, total,
    hasMore: query.page * query.limit < total };
}

export function invalidListQuery() {
  return Response.json({ error: "Paginación inválida." }, { status: 400 });
}
