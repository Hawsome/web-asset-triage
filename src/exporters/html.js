import fs from 'fs';
import path from 'path';
import ejs from 'ejs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function exportToHtml(results, outputDir) {
    const templatePath = path.join(__dirname, '../../templates/report.ejs');
    const template = fs.readFileSync(templatePath, 'utf-8');
    
    const html = ejs.render(template, { results });

    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
    const filePath = path.join(outputDir, `triage-report-${Date.now()}.html`);
    fs.writeFileSync(filePath, html);
    return filePath;
}