import fs from 'fs';
import path from 'path';

export function exportToMarkdown(results, outputDir) {
    let md = `# Web Asset Triage Report\n\n`;
    md += `*Generated on: ${new Date().toLocaleString()}*\n\n`;

    results.forEach(page => {
        md += `## Page: ${page.url}\n`;
        md += `**Performance Score: ${page.score}**\n\n`;

        if (page.findings.length === 0) {
            md += `✅ No significant bloat detected on this page.\n\n`;
        } else {
            md += `| Asset | Plugin Source | Waste | Impact | Recommended Fix |\n`;
            md += `| :--- | :--- | :--- | :--- | :--- |\n`;

            page.findings.forEach(f => {
                md += `| \`${f.resource}\` | ${f.plugin} | ${f.waste} | ${f.impact} | \`${f.fix}\` |\n`;
            });
            md += `\n`;
        }
    });

    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
    const filePath = path.join(outputDir, `triage-report-${Date.now()}.md`);
    fs.writeFileSync(filePath, md);
    return filePath;
}