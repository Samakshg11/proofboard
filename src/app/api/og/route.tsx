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
          background: "#0a0a0a",
          color: "#f5f5f5",
          padding: 64,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ ...box, alignItems: "center", gap: 16 }}>
          <div style={{ ...box, color: "#a3e635", fontSize: 34, fontWeight: 700 }}>proofboard</div>
          <div style={{ ...box, color: "#737373", fontSize: 22 }}>proof, not claims</div>
        </div>
        <div style={{ ...box, flexDirection: "column", gap: 12 }}>
          <div style={{ ...box, fontSize: 76, fontWeight: 700, letterSpacing: -2 }}>@{username}</div>
          <div style={{ ...box, fontSize: 30, color: "#a3a3a3" }}>Live apps. Real commits. Merged PRs.</div>
        </div>
        <div style={{ ...box, gap: 10 }}>
          {[0.2, 0.5, 0.9, 0.4, 0.7, 1, 0.3].map((opacity, i) => (
            <div key={i} style={{ ...box, width: 70, height: 70, borderRadius: 10, background: `rgba(163,230,53,${opacity})` }} />
          ))}
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
