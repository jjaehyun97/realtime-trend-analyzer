import { promises as fs } from "node:fs";
import path from "node:path";
import { DashboardClient } from "@/components/DashboardClient";
import { GEMINI_DEEP_RESEARCH_REPORT } from "@/data/deepResearchReport";

async function loadReportMarkdown(): Promise<string> {
  try {
    const mdPath = path.join(
      process.cwd(),
      "reports",
      "gemini-deep-research-age-trends-2026.md"
    );
    return await fs.readFile(mdPath, "utf-8");
  } catch {
    return `# ${GEMINI_DEEP_RESEARCH_REPORT.metadata.title}\n\n${GEMINI_DEEP_RESEARCH_REPORT.executiveSummary}`;
  }
}

export default async function HomePage() {
  const markdown = await loadReportMarkdown();
  return (
    <DashboardClient
      report={GEMINI_DEEP_RESEARCH_REPORT}
      markdown={markdown}
    />
  );
}
