const ENDPOINT = process.env.NEXT_PUBLIC_APPSYNC_API_ENDPOINT;
const API_KEY = process.env.NEXT_PUBLIC_APPSYNC_API_KEY;

export async function graphql<T>(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T> {
  if (!ENDPOINT || !API_KEY) {
    throw new Error(
      "NEXT_PUBLIC_APPSYNC_API_ENDPOINT and NEXT_PUBLIC_APPSYNC_API_KEY must be set.",
    );
  }

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": API_KEY },
    body: JSON.stringify({ query, variables }),
  });
  const body = await response.json().catch(() => null);

  if (body?.errors?.length) throw new Error(body.errors[0].message);
  if (!response.ok || !body?.data) {
    throw new Error(`The server responded with status ${response.status}.`);
  }
  return body.data as T;
}
