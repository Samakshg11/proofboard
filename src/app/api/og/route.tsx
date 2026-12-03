import { ImageResponse } from "next/og";

export const runtime = "edge";

const box = { display: "flex" } as const;

export function GET(request: Request) {
  const username = new URL(request.url).searchParams.get("username")?.slice(0, 39) || "proofboard";

  return new ImageResponse(
    (
      <div
        style={{
          ...box,
          height: "100%",
          width: "100%",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#000000",
          color: "#f5f5f7",
          padding: 64,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ ...box, alignItems: "center", gap: 14 }}>
          <div style={{ ...box, width: 18, height: 18, background: "#ffffff", transform: "rotate(45deg)", borderRadius: 3 }} />
          <div style={{ ...box, color: "#f5f5f7", fontSize: 30, fontWeight: 600, letterSpacing: -0.5 }}>ProofBoard</div>
          <div style={{ ...box, color: "#6e6e73", fontSize: 22 }}>proof, not claims</div>
        </div>

        <div style={{ ...box, flexDirection: "column", gap: 14 }}>
          <div style={{ ...box, fontSize: 76, fontWeight: 600, letterSpacing: -2 }}>@{username}</div>
          <div style={{ ...box, fontSize: 30, color: "#a1a1a6" }}>Live apps. Real commits. Merged PRs.</div>
        </div>

        <div style={{ ...box, gap: 10 }}>
          {[0.18, 0.42, 0.75, 0.34, 0.6, 1, 0.26].map((opacity, i) => (
            <div key={i} style={{ ...box, width: 70, height: 70, borderRadius: 12, background: `rgba(41,151,255,${opacity})` }} />
          ))}
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
