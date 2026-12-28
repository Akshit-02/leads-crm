import { promisify } from "node:util";
import { gunzip, gzip } from "node:zlib";
import { revalidateTag, unstable_cache } from "next/cache";
import { graphql } from "@/lib/graphql";
import { RECORDS, type RecordKind, type RecordsPage } from "@/lib/records";

const THREE_DAYS = 3 * 24 * 60 * 60;
/** A full page has to stay under the 2 MB that Next.js caches per entry. */
const PAGE_SIZE = 1000;

const zip = promisify(gzip);
const unzip = promisify(gunzip);

type Context = { params: Promise<{ kind: string }> };

const isKind = (kind: string): kind is RecordKind =>
  Object.hasOwn(RECORDS, kind);
const notFound = () => Response.json({ error: "Not found" }, { status: 404 });

/** One page as zipped JSON, as all pages together are over 100 MB. */
function readPage(kind: RecordKind, cursor: string | null) {
  const { field, fields } = RECORDS[kind];
  const query = `query List($limit: Int, $nextToken: String) {
    ${field}(limit: $limit, nextToken: $nextToken) {
      items { ${fields} }
      nextToken
    }
  }`;
  return unstable_cache(
    async (nextToken: string | null) => {
      const readAt = new Date().toISOString();
      // Throws on any error, so that errors are never cached.
      const data = await graphql<
        Record<string, Omit<RecordsPage<unknown>, "readAt">>
      >(query, { limit: PAGE_SIZE, nextToken });
      const page = JSON.stringify({ ...data[field], readAt });
      return (await zip(page)).toString("base64");
    },
    // Another database or other fields must not be served from this cache.
    [process.env.NEXT_PUBLIC_APPSYNC_API_ENDPOINT ?? "", query],
    { tags: [kind], revalidate: THREE_DAYS },
  )(cursor);
}

export async function GET(request: Request, { params }: Context) {
  const { kind } = await params;
  if (!isKind(kind)) return notFound();
  try {
    const cursor = new URL(request.url).searchParams.get("cursor");
    const page = await unzip(
      Buffer.from(await readPage(kind, cursor), "base64"),
    );
    return new Response(new Uint8Array(page), {
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
      },
    });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}

/** Drops the cached records, so that the next read is live. */
export async function POST(_request: Request, { params }: Context) {
  const { kind } = await params;
  if (!isKind(kind)) return notFound();
  revalidateTag(kind, { expire: 0 });
  return new Response(null, { status: 204 });
}
