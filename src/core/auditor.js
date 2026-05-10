import puppeteer from 'puppeteer';
import lighthouse from 'lighthouse';
import { URL } from 'url';

export async function runAudit(targetUrl) {
    // 1. Launch a headless browser
    const browser = await puppeteer.launch({
        headless: "new",
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    // 2. Configure Lighthouse settings
    const options = {
        logLevel: 'silent',
        output: 'json',
        onlyCategories: ['performance'],
        port: (new URL(browser.wsEndpoint())).port,
        // Simulate a slow device
        settings: {
            formFactor: 'mobile',
            throttlingMethod: 'simulate',
            throttling: {
                rttMs: 150,
                throughputKbps: 1638.4,
                cpuSlowdownMultiplier: 4,
            },
        }
    };

    try {
        console.log(`\n🚀 Auditing: ${targetUrl}...`);
        
        // 3. Run the audit
        const runnerResult = await lighthouse(targetUrl, options);
        
        // 4. Close the browser
        await browser.close();

        // 5. Extract the "Bloat" data
        // We are specifically looking for "unused-javascript" and "unused-css-rules"
        const audits = runnerResult.lhr.audits;
        
        return {
            url: targetUrl,
            performanceScore: runnerResult.lhr.categories.performance.score * 100,
            unusedJs: audits['unused-javascript'] || {},
            unusedCss: audits['unused-css-rules'] || {},
            fullReport: runnerResult.lhr // We keep this for the final exporters
        };

    } catch (error) {
        await browser.close();
        throw new Error(`Audit failed for ${targetUrl}: ${error.message}`);
    }
}