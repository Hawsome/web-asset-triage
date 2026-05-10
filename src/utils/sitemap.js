import SitemapperPkg from 'sitemapper';

// This line handles the "is not a constructor" error by checking 
// where the actual class is hiding.
const Sitemapper = SitemapperPkg.default || SitemapperPkg;

export async function getUrlsFromSitemap(sitemapUrl) {
    const sitemap = new Sitemapper({
        url: sitemapUrl,
        timeout: 15000
    });

    try {
        const { sites } = await sitemap.fetch();
        
        if (!sites || sites.length === 0) {
            throw new Error("No URLs found in this sitemap.");
        }
        
        return sites;
    } catch (error) {
        throw new Error(`Sitemap Fetch Error: ${error.message}`);
    }
}