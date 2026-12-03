import { ImageResponse } from "next/og";
import { fetchGitHubProfile } from "@/lib/github";
import { asciiText, getRepoReceipts, type PrReceipt } from "@/lib/receipts";
import { getSavedProfile } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const box = { display: "flex" } as const;

/** 1200×630 share card for a single project — the image a DM or post unfurls into. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const username = (params.get("username") || "proofboard").slice(0, 39);
  const repoKey = (params.get("repo") || "").slice(0, 100).toLowerCase();

  let repoName = repoKey || "project";
  let story = "";
  let demoUrl: string | null = null;
  let language: string | null = null;
  let stars = 0;
  let commits = 0;
  let heatmap: number[] = [];
  let fullName = "";
  let receipts: PrReceipt[] = [];

  try {
    const profile = await fetchGitHubProfile(username);
    heatmap = profile.heatmap ?? [];
    const repo = profile.repos.find(
      (item) => item.name.toLowerCase() === repoKey || item.fullName.toLowerCase() === repoKey,
    );
    const saved = await getSavedProfile(username).catch(() => null);
    const pin = saved?.pinned.find(
      (item) => item.fullName.toLowerCase() === repoKey || item.fullName.toLowerCase().endsWith(`/${repoKey}`),
    );

    if (repo) {
      repoName = repo.name;
      fullName = repo.fullName;
      language = repo.language;
      stars = repo.stars;
      commits = repo.commits ?? 0;
    }
    story = pin?.story || repo?.description || "Public project on GitHub.";
    demoUrl = pin?.demoUrl || repo?.homepage || null;
  } catch {
    // GitHub unavailable: the card still renders the identity of the link.
  }

  if (fullName) {
    // Only receipts with a real diff size earn space on the card.
    const result = await getRepoReceipts(username, fullName, 2).catch(() => ({ receipts: [], total: 0 }));
    receipts = result.receipts.filter((item) => item.additions !== null && item.deletions !== null);
  }

  // Sample the daily grid into 52 weekly-ish bars for a compact activity strip.
  const bars = Array.from({ length: 52 }, (_, index) =>
    heatmap.length ? heatmap[Math.min(heatmap.length - 1, Math.floor((index / 52) * heatmap.length))] : 0,
  );

  return new ImageResponse(
    (
      <div
        style={{
          ...box,
          height: "100%",
          width: "100%",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#050507",
          // Satori rejects a shorthand `background` containing both image and colour.
          backgroundImage:
            "radial-gradient(900px 420px at 12% -18%, rgba(41,151,255,0.22), transparent 70%)",
          color: "#f7f7fa",
          padding: 60,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ ...box, alignItems: "center", gap: 14 }}>
          <div style={{ ...box, width: 16, height: 16, background: "#ffffff", transform: "rotate(45deg)", borderRadius: 3 }} />
          <div style={{ ...box, fontSize: 28, fontWeight: 600, letterSpacing: -0.4 }}>ProofBoard</div>
          <div style={{ ...box, color: "#8e8e98", fontSize: 20 }}>proof, not claims</div>
          <div
            style={{
              ...box,
              marginLeft: "auto",
              alignItems: "center",
              gap: 8,
              border: "1px solid rgba(255,255,255,0.16)",
              borderRadius: 999,
              padding: "6px 14px",
              fontSize: 16,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: "#b6b6bf",
            }}
          >
            <div style={{ ...box, width: 7, height: 7, borderRadius: 999, background: "#2997ff" }} />
            Project receipt
          </div>
        </div>

        <div style={{ ...box, flexDirection: "column", gap: 16 }}>
          <div style={{ ...box, fontSize: 24, letterSpacing: 1.5, textTransform: "uppercase", color: "#7fbcff" }}>
            @{username}
          </div>
          <div style={{ ...box, fontSize: 68, fontWeight: 600, letterSpacing: -2.4, lineHeight: 1.05 }}>
            {repoName.length > 34 ? `${repoName.slice(0, 33)}...` : repoName}
          </div>
          <div style={{ ...box, fontSize: 26, color: "#a1a1a6", lineHeight: 1.35, maxWidth: 940 }}>
            {asciiText(story, receipts.length ? 118 : 150)}
          </div>
        </div>

        <div style={{ ...box, flexDirection: "column", gap: 18 }}>
          <div style={{ ...box, gap: 10 }}>
            {[
              `${commits} commits / yr`,
              `${stars} stars`,
              language ?? "mixed stack",
            ].map((label) => (
              <div
                key={label}
                style={{
                  ...box,
                  border: "1px solid rgba(255,255,255,0.14)",
                  borderRadius: 999,
                  padding: "8px 16px",
                  fontSize: 19,
                  color: "#d7d7dd",
                }}
              >
                {label}
              </div>
            ))}
            {demoUrl && (
              <div
                style={{
                  ...box,
                  marginLeft: "auto",
                  alignItems: "center",
                  gap: 8,
                  background: "#ffffff",
                  color: "#08080a",
                  borderRadius: 999,
                  padding: "8px 18px",
                  fontSize: 19,
                  fontWeight: 600,
                }}
              >
                Live demo
              </div>
            )}
          </div>

          {receipts.length > 0 && (
            <div style={{ ...box, flexDirection: "column", gap: 6 }}>
              <div
                style={{
                  ...box,
                  fontSize: 13,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  color: "#6f6f7a",
                }}
              >
                Merged pull requests
              </div>
              {receipts.map((receipt) => (
                <div
                  key={receipt.number}
                  style={{ ...box, alignItems: "center", gap: 12, fontSize: 20, color: "#d7d7dd" }}
                >
                  <div style={{ ...box, color: "#8e8e98" }}>#{receipt.number}</div>
                  <div style={{ ...box, whiteSpace: "nowrap", overflow: "hidden", maxWidth: 560 }}>
                    {asciiText(receipt.title, 44)}
                  </div>
                  <div style={{ ...box, marginLeft: "auto", gap: 10 }}>
                    <div style={{ ...box, color: "#63d59f" }}>+{receipt.additions}</div>
                    <div style={{ ...box, color: "#e08a94" }}>-{receipt.deletions}</div>
                    <div style={{ ...box, color: "#8e8e98", fontSize: 17 }}>
                      {receipt.reviews === 1 ? "1 review" : `${receipt.reviews ?? 0} reviews`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ ...box, alignItems: "flex-end", gap: 5, height: receipts.length ? 54 : 74 }}>
            {bars.map((level, index) => (
              <div
                key={index}
                style={{
                  ...box,
                  width: 14,
                  height: (receipts.length ? 12 : 18) + Math.min(4, Math.max(0, level)) * (receipts.length ? 9 : 13),
                  borderRadius: 4,
                  backgroundColor:
                    level > 0
                      ? `rgba(41,151,255,${0.28 + Math.min(4, level) * 0.18})`
                      : "rgba(255,255,255,0.07)",
                }}
              />
            ))}
          </div>

          <div style={{ ...box, alignItems: "center", justifyContent: "space-between", fontSize: 18, color: "#8e8e98" }}>
            <div style={{ ...box }}>Read from GitHub - not self-reported</div>
            <div style={{ ...box, whiteSpace: "nowrap" }}>
              proofboard.app/p/{username}/{repoName}
            </div>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
