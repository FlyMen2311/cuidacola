/** In a browser the picked picture is an in-memory address that has to be read first. */
export async function sendPhoto(
  url: string,
  uri: string,
  mimeType: string,
  method: 'PUT' | 'POST' = 'PUT',
): Promise<{ status: number; json(): Promise<unknown> }> {
  const body = await (await fetch(uri)).blob();
  return fetch(url, {
    method,
    headers: { 'content-type': mimeType },
    credentials: 'include',
    body,
  });
}
