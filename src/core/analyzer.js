export function analyzeResults(auditData) {
    const findings = [];

    // 1. Gather all "Opportunities" (JS, CSS, and Images)
    const audits = [
        { data: auditData.unusedJs, type: 'JS' },
        { data: auditData.unusedCss, type: 'CSS' },
        { data: auditData.fullReport.audits['modern-image-formats'], type: 'IMG' },
        { data: auditData.fullReport.audits['oversized-images'], type: 'IMG' }
    ];

    audits.forEach(audit => {
        const items = audit.data?.details?.items || [];
        
        items.forEach(item => {
            const wasteBytes = item.wastageBytes || item.overallSavingsBytes || 0;
            const unusedKb = (wasteBytes / 1024).toFixed(2);

            if (parseFloat(unusedKb) > 10) { // 10KB threshold
                const url = item.url || 'Inline Resource';
                const fileName = url.split('/').pop().split('?')[0] || 'unknown';
                
                let source = 'General / Theme';
                let handle = fileName.split('.')[0];
                let category = audit.type;

                // --- Intelligence Layer ---
                if (url.includes('/plugins/')) {
                    source = `WP Plugin: ${url.split('/plugins/')[1].split('/')[0]}`;
                } else if (url.includes('google-analytics') || url.includes('googletagmanager')) {
                    source = 'Google Marketing';
                } else if (url.includes('facebook.net')) {
                    source = 'Facebook Pixel';
                } else if (url.includes('cdn.')) {
                    source = 'External CDN';
                }

                // --- Surgical Fix Generator ---
                let fix = `Review asset: ${fileName}`;
                if (category === 'JS' && url.includes('/plugins/')) {
                    fix = `wp_dequeue_script('${handle}'); // Save ${unusedKb}KB`;
                } else if (category === 'IMG') {
                    fix = `Convert to WebP / Resize to container size.`;
                } else if (source.includes('Marketing')) {
                    fix = `Defer or move to GTM Server-Side to reduce TBT.`;
                }

                findings.push({
                    resource: fileName.substring(0, 30) + (fileName.length > 30 ? '...' : ''),
                    type: category,
                    source: source,
                    waste: `${unusedKb} KB`,
                    impact: parseFloat(unusedKb) > 100 ? 'HIGH' : 'MEDIUM',
                    fix: fix
                });
            }
        });
    });

    return findings.sort((a, b) => parseFloat(b.waste) - parseFloat(a.waste));
}