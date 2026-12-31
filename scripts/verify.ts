export function checkText(value: string, owner: string) {
  let t = value.normalize("NFKC");
  for (let i = 0; i < 4; i++) {
    try {
      t = decodeURIComponent(t);
    } catch {
      break;
    }
  }
  const normalized = t.replace(/[\u200B-\u200D]/g, "").replace(/[。．｡]/g, ".");
  if (
    /wiki(?:pedia|data|media|source|books|quote|tionary|voyage|how)|fandom\s*\.|\w*wiki\s*\.|(?:^|[./])wiki\w*\.|miraheze\.|wikia\.|conservapedia\./i.test(
      normalized,
    )
  )
    throw Error("Blocked source in " + owner);
}
async function statusOf(url: string) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(url, {
        headers: { "User-Agent": "IsraelAtlasLinkAudit/2.0" },
        signal: AbortSignal.timeout(18000),
      });
      await r.body?.cancel();
      if (r.status >= 200 && r.status < 400) return true;
      if ((r.status < 500 && r.status !== 429) || attempt === 1) {
        console.warn("HTTP", r.status, url);
        return false;
      }
      if (r.status === 429) {
        await new Promise((resolve) => setTimeout(resolve, 4000));
        continue;
      }
    } catch (error) {
      if (attempt === 1) {
        console.warn(String(error), url);
        return false;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }
  return false;
}
export async function checkLinks(links: Map<string, string | undefined>) {
  const jobs = [...links],
    failed: string[] = [];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (jobs.length) {
        const [url] = jobs.pop()!;
        if (!(await statusOf(url))) failed.push(url);
      }
    }),
  );
  for (const url of failed) {
    const backup = links.get(url);
    if (backup) {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      if (await statusOf(backup)) {
        console.log("Verified archived copy for", url);
        continue;
      }
    }
    console.error("Unavailable:", url);
    process.exitCode = 1;
  }
  console.log("Checked", links.size, "distinct links");
}
