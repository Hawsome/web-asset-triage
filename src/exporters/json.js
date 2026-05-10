import fs from 'fs';
import path from 'path';

export function exportToJson(results, outputDir) {
    const data = {
        scanTime: new Date().toISOString(),
        total_pages: results.length,
        results: results
    };

    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
    const filePath = path.join(outputDir, `triage-data-${Date.now()}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    return filePath;
}