#! /usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import fs from 'fs';
import path from 'path';
import { getUrlsFromSitemap } from '../src/utils/sitemap.js';
import { runAudit } from '../src/core/auditor.js';
import { analyzeResults } from '../src/core/analyzer.js';
import { exportToMarkdown } from '../src/exporters/markdown.js';
import { exportToJson } from '../src/exporters/json.js';
import { exportToHtml } from '../src/exporters/html.js';

// Global error handler to prevent silent deaths
process.on('unhandledRejection', (reason) => {
    console.error(chalk.red('\nFATAL ERROR (Unhandled Rejection):'), reason);
});

const program = new Command();

program
  .name('triage')
  .description('Web Asset Triage: Surgical Performance Auditing')
  .version('1.0.0')
  .option('-u, --url <string>', 'A single URL to audit')
  .option('-s, --sitemap <string>', 'A sitemap URL to audit multiple pages')
  .option('-f, --format <string>', 'Output format: json, md, html, or all', 'md')
  .option('-o, --output <string>', 'Output directory', './reports')
  .option('-l, --limit <number>', 'Maximum pages to audit from a sitemap', 10);

program.parse();
const options = program.opts();

async function main() {
    console.log(chalk.blue.bold('\n Web Asset Triage Initiated...'));

    // 1. Input Validation
    if (!options.url && !options.sitemap) {
        console.error(chalk.red('\nError: You must provide either a --url or a --sitemap.'));
        program.help();
        return;
    }

    try {
        // 2. Prepare Targets
        let targets = [];
        if (options.url) targets.push(options.url);
        
        if (options.sitemap) {
            const sitemapSpinner = ora(`Fetching sitemap: ${options.sitemap}`).start();
            try {
                const urls = await getUrlsFromSitemap(options.sitemap);
                const limit = parseInt(options.limit);
                targets = [...targets, ...urls.slice(0, limit)];
                
                sitemapSpinner.succeed(`Sitemap loaded. Targeting ${targets.length} pages (Limit: ${limit}).`);
            } catch (err) {
                sitemapSpinner.fail(`Sitemap error: ${err.message}`);
                return;
            }
        }

        console.log(chalk.green(`✅ Target list prepared. Running audits...\n`));

        const allResults = [];
        let completedCount = 0;

        // 3. Execution Loop
        for (const url of targets) {
            completedCount++;
            const auditSpinner = ora(`[${completedCount}/${targets.length}] Triaging: ${url}`).start();
            
            try {
                // Add a 1.5s delay to avoid being flagged as a bot on high-security sites
                await new Promise(resolve => setTimeout(resolve, 1500));

                const rawResult = await runAudit(url);
                const triageFindings = analyzeResults(rawResult);
                
                allResults.push({
                    url: url,
                    score: rawResult.performanceScore.toFixed(0),
                    findings: triageFindings
                });

                auditSpinner.succeed(`Done: ${url} (Score: ${rawResult.performanceScore.toFixed(0)})`);
                
                if (triageFindings.length > 0) {
                    console.log(chalk.gray(`   └─ Found ${triageFindings.length} surgical optimization opportunities.`));
                } else {
                    console.log(chalk.gray(`   └─ No significant bloat detected.`));
                }

            } catch (err) {
                auditSpinner.fail(`Skipped: ${url} - Error: ${err.message.substring(0, 60)}...`);
                // Continue to next URL even if one fails
            }
        }

        // 4. Report Generation
        if (allResults.length > 0) {
            const outputDir = path.resolve(options.output || './reports');
            const format = options.format.toLowerCase();

            console.log(chalk.blue.bold('\n✨ Triage Complete. Generating Reports...'));

            const generateReport = async (type) => {
                let reportPath;
                switch(type) {
                    case 'md':
                        reportPath = exportToMarkdown(allResults, outputDir);
                        break;
                    case 'json':
                        reportPath = exportToJson(allResults, outputDir);
                        break;
                    case 'html':
                        reportPath = await exportToHtml(allResults, outputDir);
                        break;
                }
                if (reportPath) {
                    const absolutePath = path.resolve(reportPath);
                    console.log(chalk.green(`📝 ${type.toUpperCase()} Report: `) + chalk.cyan(absolutePath));
                }
            };

            if (format === 'all') {
                await generateReport('md');
                await generateReport('json');
                await generateReport('html');
            } else {
                await generateReport(format);
            }

            console.log(chalk.yellow.bold(`\nAll requested reports have been saved to the location(s) above.`));
        } else {
            console.log(chalk.red('\nNo audits were successfully completed. No reports generated.'));
        }

    } catch (error) {
        console.error(chalk.red(`\nCRITICAL SYSTEM ERROR: ${error.message}`));
    }
}

main();