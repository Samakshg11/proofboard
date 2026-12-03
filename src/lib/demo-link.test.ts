import { describe, expect, it } from "vitest";
import { findDemoLinkInReadme } from "./demo-link";

describe("findDemoLinkInReadme", () => {
  it("picks the link the developer labelled as the live demo", () => {
    const readme = [
      "# App",
      "**Live demo:** [oss-on-ramp.onrender.com](https://oss-on-ramp.onrender.com) · **Source:** [github.com/x/y](https://github.com/x/y)",
      "Local development: http://localhost:5173",
    ].join("\n");
    expect(findDemoLinkInReadme(readme)).toBe("https://oss-on-ramp.onrender.com/");
  });

  it("falls back to a deployment host when no link is labelled", () => {
    const readme = "Built with Next.js. Deployed at https://my-app.vercel.app. Docs: https://example.com/docs";
    expect(findDemoLinkInReadme(readme)).toBe("https://my-app.vercel.app/");
  });

  it("ignores github, localhost and generic docs links", () => {
    expect(findDemoLinkInReadme("Source: https://github.com/a/b\nRun: http://localhost:3000\nDocs: https://example.com/docs")).toBeNull();
  });

  it("returns null when there is no README content", () => {
    expect(findDemoLinkInReadme("")).toBeNull();
  });
});
