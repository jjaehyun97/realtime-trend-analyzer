import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { GEMINI_DEEP_RESEARCH_REPORT } from "@/data/deepResearchReport";

export const dynamic = "force-dynamic";

export async function GET() {
  let markdown = "";
  try {
    const mdPath = path.join(
      process.cwd(),
      "reports",
      "gemini-deep-research-age-trends-2026.md"
    );
    markdown = await fs.readFile(mdPath, "utf-8");
  } catch {
    markdown = `# ${GEMINI_DEEP_RESEARCH_REPORT.metadata.title}\n\n${GEMINI_DEEP_RESEARCH_REPORT.executiveSummary}`;
  }

  return NextResponse.json({
    report: GEMINI_DEEP_RESEARCH_REPORT,
    markdown,
  });
}
