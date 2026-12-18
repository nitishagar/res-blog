#!/usr/bin/env node
/**
 * Node.js test runner for the portfolio website
 * Usage: node test.js
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const { exec } = require('child_process');

// Colors for console output
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m'
};

// Test results
let testResults = {
    total: 0,
    passed: 0,
    failed: 0,
    warnings: 0
};

// Helper functions
function log(message, color = colors.reset) {
    console.log(color + message + colors.reset);
}

function pass(testName, message) {
    testResults.total++;
    testResults.passed++;
    log(`✓ ${testName}: ${message}`, colors.green);
}

function fail(testName, message) {
    testResults.total++;
    testResults.failed++;
    log(`✗ ${testName}: ${message}`, colors.red);
}

function warn(message) {
    testResults.warnings++;
    log(`⚠ Warning: ${message}`, colors.yellow);
}

function info(message) {
    log(`ℹ ${message}`, colors.cyan);
}

// Test functions
async function testFileExists(filename) {
    const filePath = path.join(__dirname, filename);
    try {
        await fs.promises.access(filePath, fs.constants.F_OK);
        pass(`File Check: ${filename}`, 'File exists');
        return true;
    } catch {
        fail(`File Check: ${filename}`, 'File not found');
        return false;
    }
}

async function testFileSize(filename, maxSizeKB) {
    const filePath = path.join(__dirname, filename);
    try {
        const stats = await fs.promises.stat(filePath);
        const sizeKB = stats.size / 1024;
        if (sizeKB <= maxSizeKB) {
            pass(`File Size: ${filename}`, `${sizeKB.toFixed(2)}KB (limit: ${maxSizeKB}KB)`);
        } else {
            fail(`File Size: ${filename}`, `${sizeKB.toFixed(2)}KB exceeds limit of ${maxSizeKB}KB`);
        }
        return sizeKB;
    } catch {
        return 0;
    }
}

async function testHTMLContent() {
    const filePath = path.join(__dirname, 'index.html');
    try {
        const content = await fs.promises.readFile(filePath, 'utf8');
        
        // Check for essential elements
        const checks = [
            { pattern: /<meta.*viewport/i, name: 'Viewport meta tag' },
            { pattern: /<nav/i, name: 'Navigation element' },
            { pattern: /id="about"/i, name: 'About section' },
            { pattern: /leadership-snapshot|leadership-card/i, name: 'Leadership snapshot (replaced Experience section in 4bd1e66)' },
            { pattern: /id="portfolio"/i, name: 'Portfolio section' },
            { pattern: /id="blog"/i, name: 'Blog section' },
            { pattern: /id="contact"/i, name: 'Contact section' },
            { pattern: /nitishagar\.medium\.com/i, name: 'Legacy Medium links intact' },
            { pattern: /BLOG-FEED-START[\s\S]*BLOG-FEED-END/, name: 'Publisher feed markers' },
            { pattern: /BLOG-CTA-START[\s\S]*BLOG-CTA-END/, name: 'Publisher CTA markers' },
            { pattern: /rel="canonical"/i, name: 'Canonical link' },
            { pattern: /href="\/blog"/, name: 'Blog index link' },
            { pattern: /class="hamburger"/, name: 'Mobile hamburger' },
            { pattern: /nitish\.agarwal@outlook\.com/i, name: 'Email contact' },
            { pattern: /lang="en"/i, name: 'Language attribute' },
            { pattern: /<title>/i, name: 'Page title' }
        ];
        
        checks.forEach(check => {
            if (check.pattern.test(content)) {
                pass(`HTML Content: ${check.name}`, 'Found');
            } else {
                fail(`HTML Content: ${check.name}`, 'Not found');
            }
        });
        
        // Check that phone number is NOT included
        if (!/\+91.*982.*120.*0201/i.test(content)) {
            pass('Privacy Check', 'Phone number properly excluded');
        } else {
            fail('Privacy Check', 'Phone number should be removed');
        }
        
    } catch (error) {
        fail('HTML Content Test', `Error reading file: ${error.message}`);
    }
}

async function testCSS() {
    const filePath = path.join(__dirname, 'styles.css');
    try {
        const content = await fs.promises.readFile(filePath, 'utf8');
        
        // Check for responsive design
        if (content.includes('@media')) {
            pass('CSS: Responsive Design', 'Media queries found');
        } else {
            warn('CSS: Responsive Design - No media queries found');
        }
        
        // Check for CSS variables
        if (content.includes(':root')) {
            pass('CSS: Modern Features', 'CSS variables used');
        } else {
            info('CSS: Consider using CSS variables for maintainability');
        }
        
    } catch (error) {
        fail('CSS Test', `Error reading file: ${error.message}`);
    }
}

async function testJavaScript() {
    const filePath = path.join(__dirname, 'script.js');
    try {
        const content = await fs.promises.readFile(filePath, 'utf8');
        
        // Check for key functionality
        const checks = [
            { pattern: /hamburger/i, name: 'Mobile menu functionality' },
            { pattern: /smooth.*scroll/i, name: 'Smooth scrolling' },
            { pattern: /addEventListener/i, name: 'Event listeners' }
        ];
        
        checks.forEach(check => {
            if (check.pattern.test(content)) {
                pass(`JavaScript: ${check.name}`, 'Implemented');
            } else {
                warn(`JavaScript: ${check.name} - Not found`);
            }
        });
        
    } catch (error) {
        fail('JavaScript Test', `Error reading file: ${error.message}`);
    }
}

async function testAmplifyConfig() {
    const filePath = path.join(__dirname, 'amplify.yml');
    try {
        const content = await fs.promises.readFile(filePath, 'utf8');
        
        if (content.includes('version: 1')) {
            pass('Amplify Config: Version', 'Valid version specified');
        } else {
            fail('Amplify Config: Version', 'Invalid version');
        }
        
        if (!content.includes('build:')) {
            pass('Amplify Config: Optimization', 'No build phase (optimized for static hosting)');
        } else {
            warn('Amplify Config: Build phase present - may incur additional costs');
        }
        
    } catch (error) {
        fail('Amplify Config Test', `Error reading file: ${error.message}`);
    }
}

async function testGitHubPagesCompatibility() {
    info('Testing GitHub Pages compatibility...');
    
    // Check for index.html
    const indexExists = await fs.promises.access(path.join(__dirname, 'index.html'))
        .then(() => true)
        .catch(() => false);
    
    if (indexExists) {
        pass('GitHub Pages: Entry Point', 'index.html exists');
    } else {
        fail('GitHub Pages: Entry Point', 'index.html required for GitHub Pages');
    }
    
    // Check for .nojekyll file (recommended for GitHub Pages)
    const nojekyllPath = path.join(__dirname, '.nojekyll');
    const nojekyllExists = await fs.promises.access(nojekyllPath)
        .then(() => true)
        .catch(() => false);
    
    if (!nojekyllExists) {
        info('Consider adding .nojekyll file for GitHub Pages');
        // Create it
        try {
            await fs.promises.writeFile(nojekyllPath, '');
            pass('GitHub Pages: .nojekyll', 'Created .nojekyll file');
        } catch (error) {
            warn('Could not create .nojekyll file');
        }
    } else {
        pass('GitHub Pages: .nojekyll', 'File exists');
    }
}

async function testPerformance() {
    info('Testing performance metrics...');
    
    const files = [
        { name: 'index.html', maxSize: 50 },
        { name: 'styles.css', maxSize: 20 },
        { name: 'script.js', maxSize: 10 }
    ];
    
    let totalSize = 0;
    for (const file of files) {
        const size = await testFileSize(file.name, file.maxSize);
        totalSize += size;
    }
    
    if (totalSize < 100) {
        pass('Performance: Total Size', `${totalSize.toFixed(2)}KB - Good for fast loading`);
    } else {
        warn(`Performance: Total Size - ${totalSize.toFixed(2)}KB may impact loading speed`);
    }
}

const SITE_URL = 'https://res-blog.nitishagar.workers.dev';

async function testCloudflareConfig() {
    info('Testing Cloudflare configuration...');

    try {
        const cfg = JSON.parse(await fs.promises.readFile(path.join(__dirname, 'wrangler.jsonc'), 'utf8'));
        if (cfg.name === 'res-blog' && cfg.assets && cfg.assets.directory === '.' && !cfg.main) {
            pass('Cloudflare: wrangler.jsonc', 'Assets-only worker, directory .');
        } else {
            fail('Cloudflare: wrangler.jsonc', 'Expected assets-only config with directory .');
        }
    } catch (error) {
        fail('Cloudflare: wrangler.jsonc', `Unreadable: ${error.message}`);
    }

    try {
        const headers = await fs.promises.readFile(path.join(__dirname, '_headers'), 'utf8');
        const checks = [
            { pattern: /Content-Security-Policy/, name: 'CSP present' },
            { pattern: /fonts\.googleapis\.com/, name: 'Google Fonts style-src' },
            { pattern: /fonts\.gstatic\.com/, name: 'Google Fonts font-src' },
            { pattern: /Strict-Transport-Security/, name: 'HSTS present' },
            { pattern: /^\/posts\/\*$/m, name: 'Posts header block' }
        ];
        checks.forEach(check => {
            if (check.pattern.test(headers)) {
                pass(`Cloudflare: _headers ${check.name}`, 'Found');
            } else {
                fail(`Cloudflare: _headers ${check.name}`, 'Not found');
            }
        });
    } catch (error) {
        fail('Cloudflare: _headers', `Error reading file: ${error.message}`);
    }

    try {
        const redirects = await fs.promises.readFile(path.join(__dirname, '_redirects'), 'utf8');
        if (redirects.includes('/index.html') && redirects.includes(' 301')) {
            pass('Cloudflare: _redirects', 'index.html canonical rule present');
        } else {
            fail('Cloudflare: _redirects', 'Missing /index.html rule');
        }
    } catch (error) {
        fail('Cloudflare: _redirects', `Error reading file: ${error.message}`);
    }

    try {
        const notFound = await fs.promises.readFile(path.join(__dirname, '404.html'), 'utf8');
        if (/noindex/i.test(notFound) && notFound.includes('/#blog') && notFound.includes('class="hamburger"')) {
            pass('Cloudflare: 404.html', 'noindex + writing link + hamburger');
        } else {
            fail('Cloudflare: 404.html', 'Missing noindex, writing link, or hamburger');
        }
    } catch (error) {
        fail('Cloudflare: 404.html', `Error reading file: ${error.message}`);
    }

    try {
        const ignore = await fs.promises.readFile(path.join(__dirname, '.assetsignore'), 'utf8');
        if (ignore.includes('.git/') && ignore.includes('server.js') && ignore.includes('scripts/')) {
            pass('Cloudflare: .assetsignore', 'Dev files and .git excluded');
        } else {
            fail('Cloudflare: .assetsignore', 'Missing exclusions (.git/, server.js, scripts/)');
        }
    } catch (error) {
        fail('Cloudflare: .assetsignore', `Error reading file: ${error.message}`);
    }
}

async function testBlogSystem() {
    info('Testing blog system...');

    const TOKENS = ['TITLE', 'DEK', 'DATE', 'DATE_ISO', 'SERIES_TAG', 'CANONICAL_URL',
        'COVER_URL', 'HERO_FIGURE', 'TAGS_HTML', 'READ_TIME', 'CONTENT_HTML',
        'JSON_LD', 'PREV_LINK', 'NEXT_LINK', 'EA_PUBLISHER'];

    try {
        const template = await fs.promises.readFile(path.join(__dirname, 'scripts/post-template.html'), 'utf8');
        const missing = TOKENS.filter(t => !template.includes(`{{${t}}}`));
        if (missing.length === 0) {
            pass('Blog: post template tokens', `${TOKENS.length} tokens present`);
        } else {
            fail('Blog: post template tokens', `Missing: ${missing.join(', ')}`);
        }
        if (/data-ea-publisher="\{\{EA_PUBLISHER\}\}"/.test(template)) {
            pass('Blog: ad slot in template', 'Publisher-gated div present');
        } else {
            fail('Blog: ad slot in template', 'Missing gated ad-slot div');
        }
        if ((template.match(/href="\/blog"/g) || []).length >= 2) {
            pass('Blog: template index links', 'All-writing + nav point at /blog');
        } else {
            fail('Blog: template index links', 'Template should link /blog twice');
        }
        if (template.includes('class="hamburger"')) {
            pass('Blog: template hamburger', 'Mobile menu button present (script.js queries it)');
        } else {
            fail('Blog: template hamburger', 'Missing .hamburger crashes script.js reveals');
        }
    } catch (error) {
        fail('Blog: post template', `Error reading file: ${error.message}`);
    }

    try {
        const backfill = JSON.parse(await fs.promises.readFile(path.join(__dirname, 'posts/medium-backfill.json'), 'utf8'));
        if (backfill.featured && backfill.featured.title && Array.isArray(backfill.archive) && backfill.archive.length === 4) {
            pass('Blog: medium backfill', 'Featured + 4 archive entries');
        } else {
            fail('Blog: medium backfill', 'Expected featured + 4 archive entries');
        }
    } catch (error) {
        fail('Blog: medium backfill', `Unreadable: ${error.message}`);
    }

    let postSlugs = [];
    try {
        postSlugs = (await fs.promises.readdir(path.join(__dirname, 'posts')))
            .filter(f => f.endsWith('.html')).map(f => f.replace(/\.html$/, ''));
        info(`Found ${postSlugs.length} published post(s).`);
    } catch (error) {
        fail('Blog: posts dir', `Unreadable: ${error.message}`);
    }

    try {
        const sitemap = await fs.promises.readFile(path.join(__dirname, 'sitemap.xml'), 'utf8');
        const missing = postSlugs.filter(s => !sitemap.includes(`/posts/${s}`));
        if (sitemap.includes(SITE_URL) && missing.length === 0) {
            pass('Blog: sitemap.xml', `Site URL + ${postSlugs.length} post(s) listed`);
        } else {
            fail('Blog: sitemap.xml', missing.length ? `Missing slugs: ${missing.join(', ')}` : 'Missing site URL');
        }
    } catch (error) {
        fail('Blog: sitemap.xml', `Error reading file: ${error.message}`);
    }

    try {
        const feed = await fs.promises.readFile(path.join(__dirname, 'feed.xml'), 'utf8');
        const missing = postSlugs.filter(s => !feed.includes(`/posts/${s}`));
        if (feed.includes('<rss') && feed.includes(SITE_URL) && missing.length === 0) {
            pass('Blog: feed.xml', `Valid channel + ${postSlugs.length} post(s) listed`);
        } else {
            fail('Blog: feed.xml', missing.length ? `Missing slugs: ${missing.join(', ')}` : 'Invalid channel');
        }
    } catch (error) {
        fail('Blog: feed.xml', `Error reading file: ${error.message}`);
    }

    for (const slug of postSlugs) {
        try {
            const html = await fs.promises.readFile(path.join(__dirname, 'posts', `${slug}.html`), 'utf8');
            const checks = [
                { pattern: /<title>[^<]+<\/title>/i, name: 'title' },
                { pattern: /rel="canonical"/i, name: 'canonical' },
                { pattern: /"@type":\s*"BlogPosting"/, name: 'BlogPosting JSON-LD' },
                { pattern: /data-ea-publisher=""/, name: 'inert ad slot' }
            ];
            const missing = checks.filter(c => !c.pattern.test(html)).map(c => c.name);
            const titleText = (html.match(/<title>([^<]*) — Nitish Agarwal<\/title>/) || [])[1] || '';
            const h2dupe = titleText !== '' && html.includes(`<h2>${titleText}</h2>`);
            const leftover = /\{\{[A-Z_]+\}\}/.test(html);
            const problems = [...missing.map(m => `missing ${m}`),
                ...(leftover ? ['leftover template tokens'] : []),
                ...(h2dupe ? ['body heading duplicates page title'] : [])];
            if (problems.length === 0) {
                pass(`Blog: post ${slug}`, 'SEO + inert slot + no dupes/tokens');
            } else {
                fail(`Blog: post ${slug}`, problems.join('; '));
            }
            if (!/\+91.*982.*120.*0201/i.test(html)) {
                pass(`Blog: post ${slug} privacy`, 'Phone number excluded');
            } else {
                fail(`Blog: post ${slug} privacy`, 'Phone number leaked into post');
            }
        } catch (error) {
            fail(`Blog: post ${slug}`, `Error reading file: ${error.message}`);
        }
    }

    try {
        const index = await fs.promises.readFile(path.join(__dirname, 'index.html'), 'utf8');
        const links = [...index.matchAll(/href="(\/posts\/[^"]+)"/g)].map(m => m[1]);
        const missing = links.filter(href => {
            const file = href.replace(/^\//, '');
            // Extensionless post URLs resolve to sibling .html files on Cloudflare.
            return !fs.existsSync(path.join(__dirname, file)) && !fs.existsSync(path.join(__dirname, `${file}.html`));
        });
        if (missing.length === 0) {
            pass('Blog: index post links', `${links.length} link(s), all resolve`);
        } else {
            fail('Blog: index post links', `Broken: ${missing.join(', ')}`);
        }
    } catch (error) {
        fail('Blog: index post links', `Error reading file: ${error.message}`);
    }

    try {
        const blog = await fs.promises.readFile(path.join(__dirname, 'blog.html'), 'utf8');
        const checks = [
            { pattern: /rel="canonical" href="[^"]*\/blog"/, name: 'canonical /blog' },
            { pattern: /<h2 class="section-title">All posts\.<\/h2>/, name: 'full archive' },
            { pattern: /class="hamburger"/, name: 'mobile hamburger' }
        ];
        const missing = checks.filter(c => !c.pattern.test(blog)).map(c => c.name);
        const slugsMissing = postSlugs.filter(s => !blog.includes(`/posts/${s}`));
        const links = [...blog.matchAll(/href="(\/posts\/[^"]+)"/g)].map(m => m[1]);
        const broken = links.filter(href => {
            const file = href.replace(/^\//, '');
            return !fs.existsSync(path.join(__dirname, file)) && !fs.existsSync(path.join(__dirname, `${file}.html`));
        });
        const problems = [...missing.map(m => `missing ${m}`),
            ...slugsMissing.map(s => `slug absent: ${s}`),
            ...broken.map(b => `broken link: ${b}`)];
        if (problems.length === 0) {
            pass('Blog: blog.html index', `Canonical + full archive (${postSlugs.length} post(s), ${links.length} link(s))`);
        } else {
            fail('Blog: blog.html index', problems.join('; '));
        }
    } catch (error) {
        fail('Blog: blog.html index', `Error reading file: ${error.message}`);
    }

    try {
        const queue = JSON.parse(await fs.promises.readFile(path.join(__dirname, 'posts/queue.json'), 'utf8'));
        const badShape = queue.posts.filter(p => p.no == null && !p.tag).map(p => p.slug);
        if (badShape.length === 0) {
            pass('Blog: queue shape', 'Every entry has a series no. or a tag');
        } else {
            fail('Blog: queue shape', `Missing no/tag: ${badShape.join(', ')}`);
        }
        const pubs = queue.posts.filter(p => p.status === 'published')
            .sort((a, b) => (a.date < b.date ? 1 : -1));
        if (pubs.length > 0) {
            const newest = pubs.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))[0];
            const cover = ['.jpg', '.png']
                .map(ext => `posts/covers/${newest.slug}${ext}`)
                .find(f => fs.existsSync(path.join(__dirname, f)));
            const index = await fs.promises.readFile(path.join(__dirname, 'index.html'), 'utf8');
            const feedRegion = index.split('BLOG-FEED-START')[1].split('BLOG-FEED-END')[0];
            const firstLink = (feedRegion.match(/href="(\/posts\/[^"]+)"/) || [])[1] || '';
            if (firstLink === `/posts/${newest.slug}`) {
                pass('Blog: featured is newest', `${newest.slug} leads the feed`);
            } else {
                fail('Blog: featured is newest', `Feed leads with ${firstLink}, newest is ${newest.slug}`);
            }
            const backfill = JSON.parse(await fs.promises.readFile(path.join(__dirname, 'posts/medium-backfill.json'), 'utf8'));
            const hasCover = slug => ['.jpg', '.png', '.svg']
                .some(ext => fs.existsSync(path.join(__dirname, `posts/covers/${slug}${ext}`)));
            const seriesPubs = pubs.filter(p => p.no != null && hasCover(p.slug));
            const backfillSlides = [backfill.featured, ...backfill.archive].filter(e => e.slug && hasCover(e.slug));
            const expectedSlides = seriesPubs.length + backfillSlides.length;
            const carouselJson = (feedRegion.match(/<script type="application\/json" class="carousel-data">([\s\S]*?)<\/script>/) || [])[1];
            try {
                const slides = JSON.parse(carouselJson);
                const missing = slides.filter(s => !fs.existsSync(path.join(__dirname, s.cover)));
                const newestSeries = pubs.filter(p => p.no != null)
                    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))[0];
                const controls = feedRegion.includes('carousel-btn prev') && feedRegion.includes('carousel-btn next')
                    && feedRegion.includes(`1 / ${slides.length}`);
                if (slides.length === expectedSlides && missing.length === 0
                    && slides[0].url === `/posts/${newestSeries.slug}` && controls) {
                    pass('Blog: carousel slides', `${slides.length} slides, newest first, all covers on disk`);
                } else {
                    fail('Blog: carousel slides', `Got ${slides.length}/${expectedSlides} slides, ${missing.length} missing covers, first=${slides[0] && slides[0].url}, controls=${controls}`);
                }
            } catch (error) {
                fail('Blog: carousel slides', `Carousel JSON unparsable: ${error.message}`);
            }
            const archiveItems = (feedRegion.match(/<li><span class="mono-tag">/g) || []).length;
            if (feedRegion.includes('No. 7') && archiveItems <= 7 && feedRegion.includes('↗')) {
                pass('Blog: archive merged', `Backfill merged chronologically (${archiveItems} items, No. 7 present)`);
            } else {
                fail('Blog: archive merged', `No. 7 present=${feedRegion.includes('No. 7')}, items=${archiveItems}, ext-marker=${feedRegion.includes('↗')}`);
            }
        } else {
            pass('Blog: carousel slides', 'Nothing published yet');
        }
    } catch (error) {
        fail('Blog: carousel slides', `Error reading queue: ${error.message}`);
    }
}

async function testSeoCrawlAndWorkflow() {
    info('Testing sitemap, crawl directives and workflow parity...');
    const root = __dirname;
    const queue = JSON.parse(await fs.promises.readFile(path.join(root, 'posts/queue.json'), 'utf8'));
    const published = queue.posts.filter(p => p.status === 'published');
    const newestIso = published.map(p => p.date).sort().slice(-1)[0];

    try {
        const sitemap = await fs.promises.readFile(path.join(root, 'sitemap.xml'), 'utf8');
        const blocks = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => m[1]);
        const locs = blocks.map(b => (b.match(/<loc>([\s\S]*?)<\/loc>/) || [])[1] || '');
        const expectedLocs = [`${queue.site}/`, `${queue.site}/blog`,
            ...published.map(p => `${queue.site}/posts/${p.slug}`)];
        const sameSet = locs.length === expectedLocs.length
            && [...locs].sort().every((l, i) => l === [...expectedLocs].sort()[i]);
        const rawAmp = sitemap.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, '').includes('&');
        const balanced = ['url', 'loc', 'lastmod'].every(t =>
            (sitemap.match(new RegExp(`<${t}>`, 'g')) || []).length === (sitemap.match(new RegExp(`</${t}>`, 'g')) || []).length);
        const structureOk = sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
            && sitemap.trimEnd().endsWith('</urlset>')
            && !/<(?:changefreq|priority)>/.test(sitemap)
            && !/\{\{[A-Z_]+\}\}/.test(sitemap)
            && !rawAmp && balanced;
        if (structureOk) {
            pass('SEO: sitemap XML structure', 'urlset 0.9, balanced tags, no ignored tags/tokens');
        } else {
            fail('SEO: sitemap XML structure', `balanced=${balanced}, rawAmp=${rawAmp}, ignored=${/<(?:changefreq|priority)>/.test(sitemap)}, tokens=${/\{\{\w+\}\}/.test(sitemap)}`);
        }
        if (sameSet) {
            pass('SEO: sitemap exact locs', `${locs.length} canonical URL(s), queued/external excluded`);
        } else {
            fail('SEO: sitemap exact locs', `got [${locs.join(', ')}], expected [${expectedLocs.join(', ')}]`);
        }
        const lastmodProblems = blocks.map((b, i) => {
            const loc = locs[i];
            const lm = (b.match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1] || '';
            if (!/^\d{4}-\d{2}-\d{2}$/.test(lm)) return `${loc} missing/bad lastmod (${lm})`;
            const post = published.find(p => loc === `${queue.site}/posts/${p.slug}`);
            const want = post ? post.date : newestIso;
            return lm === want ? null : `${loc} lastmod ${lm} != ${want}`;
        }).filter(Boolean);
        if (lastmodProblems.length === 0) {
            pass('SEO: sitemap lastmod', `every URL dated; home/blog = ${newestIso}`);
        } else {
            fail('SEO: sitemap lastmod', lastmodProblems.join('; '));
        }
    } catch (error) {
        fail('SEO: sitemap', `Error reading sitemap: ${error.message}`);
    }

    try {
        const src = await fs.promises.readFile(path.join(root, 'scripts/publish.js'), 'utf8');
        const guarded = /if\s*\(\s*require\.main\s*===\s*module\s*\)/.test(src);
        const mod = require(path.join(root, 'scripts/publish.js'));
        const hasHelpers = typeof mod.escXml === 'function' && typeof mod.renderSitemap === 'function';
        if (!hasHelpers || !guarded) {
            fail('SEO: sitemap render helpers', `escXml/renderSitemap exported=${hasHelpers}, CLI guarded=${guarded}`);
        } else {
            const xml = mod.renderSitemap('https://example.test/?a=1&b=<x>',
                [{ url: '/posts/a&b<c', iso: '2026-02-03' }]);
            const escaped = xml.includes('https://example.test/?a=1&amp;b=&lt;x&gt;/')
                && xml.includes('/posts/a&amp;b&lt;c')
                && !xml.includes('<x>') && !xml.includes('&b')
                && !/<(?:changefreq|priority)>/.test(xml);
            const empty = mod.renderSitemap('https://example.test', []);
            const emptyOk = !empty.includes('<lastmod>') && (empty.match(/<url>/g) || []).length === 2
                && empty.includes('<loc>https://example.test/</loc>') && empty.includes('<loc>https://example.test/blog</loc>');
            if (escaped && emptyOk && mod.escXml('a&b<c>d') === 'a&amp;b&lt;c&gt;d') {
                pass('SEO: sitemap render helpers', 'escapes &/<, non-default origin, empty set omits lastmod');
            } else {
                fail('SEO: sitemap render helpers', `escaped=${escaped}, emptyOk=${emptyOk}`);
            }
        }
    } catch (error) {
        fail('SEO: sitemap render helpers', `Error requiring publish.js: ${error.message}`);
    }

    try {
        const robots = await fs.promises.readFile(path.join(root, 'robots.txt'), 'utf8');
        if (/User-agent:\s*\*/.test(robots) && /Allow:\s*\//.test(robots) && !/Disallow:/i.test(robots)
            && robots.includes(`Sitemap: ${queue.site}/sitemap.xml`)) {
            pass('Crawl: robots.txt', 'allows crawling, points at absolute sitemap');
        } else {
            fail('Crawl: robots.txt', 'missing Allow / or absolute Sitemap or has Disallow');
        }
    } catch (error) {
        fail('Crawl: robots.txt', `Error reading file: ${error.message}`);
    }

    try {
        const notFound = await fs.promises.readFile(path.join(root, '404.html'), 'utf8');
        const ok = /<meta name="robots" content="noindex, follow">/.test(notFound)
            && !/rel="canonical"/.test(notFound) && !/property="og:/.test(notFound);
        if (ok) {
            pass('Crawl: 404 directives', 'noindex, follow without canonical/OG');
        } else {
            fail('Crawl: 404 directives', 'expected noindex, follow and no canonical/OG');
        }
    } catch (error) {
        fail('Crawl: 404 directives', `Error reading file: ${error.message}`);
    }

    try {
        const headers = await fs.promises.readFile(path.join(root, '_headers'), 'utf8');
        const blocks = {};
        let cur = null;
        for (const line of headers.split(/\r?\n/)) {
            if (!line.trim()) continue;
            if (!/^\s/.test(line)) cur = line.trim();
            else if (cur) blocks[cur] = (blocks[cur] || '') + line + '\n';
        }
        const robotsTag = 'X-Robots-Tag: index, follow, max-image-preview:large';
        const missing = ['/*.html', '/', '/posts/*'].filter(p => {
            const b = blocks[p] || '';
            return !b.includes(robotsTag) || !b.includes("connect-src 'self'")
                || /noindex/i.test(b) || !b.includes('Content-Security-Policy');
        });
        if (missing.length === 0 && !/noindex/i.test(headers)) {
            pass('Crawl: _headers directives', 'indexable blocks keep index/follow + CSP connect-src self');
        } else {
            fail('Crawl: _headers directives', `bad or missing blocks: ${missing.join(', ') || 'stray noindex'}`);
        }
    } catch (error) {
        fail('Crawl: _headers directives', `Error reading file: ${error.message}`);
    }

    try {
        const redirects = await fs.promises.readFile(path.join(root, '_redirects'), 'utf8');
        const legacyOk = redirects.split(/\r?\n/).some(l => /^\/index\.html\s+\/\s+301$/.test(l.trim()));
        const blogOk = redirects.split(/\r?\n/).some(l => /^\/blog\.html\s+\/blog\s+301$/.test(l.trim()));
        if (legacyOk && blogOk) {
            pass('Crawl: _redirects', '/index.html -> / and /blog.html -> /blog are 301');
        } else {
            fail('Crawl: _redirects', `index.html rule=${legacyOk}, blog.html rule=${blogOk}`);
        }
    } catch (error) {
        fail('Crawl: _redirects', `Error reading file: ${error.message}`);
    }

    try {
        const ignore = await fs.promises.readFile(path.join(root, '.assetsignore'), 'utf8');
        const lines = ignore.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
        const mustExclude = ['server.js', 'test.js', 'test.html', 'scripts/', '.git/', '.gitignore',
            '.github/', '.nojekyll', '.assetsignore', 'README.md', 'CLAUDE.md', 'package.json', 'amplify.yml',
            'wrangler.jsonc', 'posts/queue.json', 'posts/medium-backfill.json', 'posts/covers/STYLE.md', 'posts/drafts/'];
        const missing = mustExclude.filter(x => !lines.includes(x));
        if (missing.length === 0) {
            pass('Crawl: .assetsignore non-content', `${mustExclude.length} dev/docs/queue paths excluded from upload`);
        } else {
            fail('Crawl: .assetsignore non-content', `Missing exclusions: ${missing.join(', ')}`);
        }
    } catch (error) {
        fail('Crawl: .assetsignore non-content', `Error reading file: ${error.message}`);
    }

    try {
        const wf = await fs.promises.readFile(path.join(root, '.github/workflows/publish.yml'), 'utf8');
        const addLine = (wf.match(/git add ([^\n]+)/) || [])[1] || '';
        const tokens = addLine.split(/\s+/).filter(Boolean);
        const mustCommit = ['index.html', 'blog.html', 'sitemap.xml', 'feed.xml',
            'posts/queue.json', 'posts/*.html', 'posts/covers/'];
        const missing = mustCommit.filter(t => !tokens.includes(t));
        if (missing.length === 0) {
            pass('Workflow: commit parity', 'git add covers every published artifact incl. blog.html');
        } else {
            fail('Workflow: commit parity', `git add missing: ${missing.join(', ')}`);
        }
    } catch (error) {
        fail('Workflow: commit parity', `Error reading workflow: ${error.message}`);
    }
}


async function testSeoHeadsAndStructuredData() {
    info('Testing page heads, social tags and structured data...');
    const root = __dirname;
    const queue = JSON.parse(await fs.promises.readFile(path.join(root, 'posts/queue.json'), 'utf8'));
    const site = queue.site;
    const published = queue.posts.filter(p => p.status === 'published');
    const postFiles = (await fs.promises.readdir(path.join(root, 'posts')))
        .filter(f => f.endsWith('.html')).sort();
    const pages = [
        { name: 'index.html', file: path.join(root, 'index.html'), canonical: `${site}/` },
        { name: 'blog.html', file: path.join(root, 'blog.html'), canonical: `${site}/blog` },
        ...postFiles.map(f => ({
            name: `posts/${f}`, file: path.join(root, 'posts', f),
            canonical: `${site}/posts/${f.replace(/\.html$/, '')}`
        }))
    ];
    const contents = {};
    try {
        for (const p of pages) contents[p.name] = await fs.promises.readFile(p.file, 'utf8');
    } catch (error) {
        fail('SEO: head metadata', `Error reading pages: ${error.message}`);
        return;
    }

    const metaContent = (html, key) => {
        for (const m of html.matchAll(/<meta\s+([^>]+)>/gi)) {
            const attrs = m[1];
            const k = (attrs.match(/(?:name|property)="([^"]+)"/) || [])[1];
            if (k === key) return (attrs.match(/content="([^"]*)"/) || [])[1] || '';
        }
        return undefined;
    };
    const canonicalOf = html => (html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/) || [])[1];
    const titleOf = html => (html.match(/<title>([^<]*)<\/title>/i) || [])[1];

    {
        const titles = pages.map(p => titleOf(contents[p.name]) || '');
        const descs = pages.map(p => metaContent(contents[p.name], 'description') || '');
        const problems = [];
        if (pages.length !== 2 + published.length) {
            problems.push(`page count ${pages.length} != ${2 + published.length}`);
        }
        if (new Set(titles).size !== titles.length || titles.some(t => !t.trim())) {
            problems.push('titles not unique/non-empty');
        }
        if (new Set(descs).size !== descs.length || descs.some(d => !d.trim())) {
            problems.push('descriptions not unique/non-empty');
        }
        if (problems.length === 0) {
            pass('SEO: unique titles and descriptions', `${pages.length} pages each unique/non-empty`);
        } else {
            fail('SEO: unique titles and descriptions', problems.join('; '));
        }
    }

    {
        const problems = [];
        for (const p of pages) {
            const html = contents[p.name];
            const c = canonicalOf(html);
            if (c !== p.canonical) problems.push(`${p.name} canonical ${c} != ${p.canonical}`);
            if (metaContent(html, 'og:url') !== c) problems.push(`${p.name} og:url != canonical`);
            if (!String(c).startsWith(`${site}/`)) problems.push(`${p.name} canonical off-origin`);
        }
        if (problems.length === 0) {
            pass('SEO: canonical and og:url', `all ${pages.length} self-referencing on ${site}`);
        } else {
            fail('SEO: canonical and og:url', problems.join('; '));
        }
    }

    {
        const required = ['og:title', 'og:description', 'og:site_name', 'og:type', 'og:image',
            'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image'];
        const problems = [];
        for (const p of pages) {
            const html = contents[p.name];
            const missing = required.filter(k => !(metaContent(html, k) || '').trim());
            if (missing.length) problems.push(`${p.name} missing ${missing.join(', ')}`);
            if (metaContent(html, 'twitter:card') !== 'summary_large_image') {
                problems.push(`${p.name} twitter:card != summary_large_image`);
            }
            const ogImage = metaContent(html, 'og:image') || '';
            const twImage = metaContent(html, 'twitter:image') || '';
            if (!/^https:\/\//.test(ogImage)) problems.push(`${p.name} og:image not absolute https`);
            if (ogImage !== twImage) problems.push(`${p.name} twitter:image != og:image`);
            if (ogImage.startsWith(site)) {
                const asset = path.join(root, new URL(ogImage).pathname);
                if (!fs.existsSync(asset)) problems.push(`${p.name} og:image missing on disk: ${asset}`);
            } else if (ogImage) {
                problems.push(`${p.name} og:image off-origin`);
            }
        }
        if (problems.length === 0) {
            pass('SEO: OG/Twitter tags + images', `${pages.length} pages have full tags, large card, existing absolute images`);
        } else {
            fail('SEO: OG/Twitter tags + images', problems.join('; '));
        }
    }

    {
        const problems = [];
        for (const p of pages) {
            const html = contents[p.name];
            const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
            if (blocks.length !== 1) { problems.push(`${p.name} ld+json blocks=${blocks.length}`); continue; }
            let data;
            try {
                data = JSON.parse(blocks[0]);
            } catch (error) {
                problems.push(`${p.name} invalid JSON-LD: ${error.message}`);
                continue;
            }
            const nodes = Array.isArray(data['@graph']) ? data['@graph'] : [data];
            const types = nodes.map(n => n['@type']);
            if (p.name === 'index.html') {
                if (!types.includes('WebSite') || !types.includes('Person')) {
                    problems.push('index @graph missing WebSite/Person');
                }
                const ws = nodes.find(n => n['@type'] === 'WebSite') || {};
                const person = nodes.find(n => n['@type'] === 'Person') || {};
                if (ws.url !== `${site}/` || !ws.name) problems.push('index WebSite url/name');
                if (person.name !== 'Nitish Agarwal' || person.url !== `${site}/`) problems.push('index Person name/url');
            } else if (p.name === 'blog.html') {
                const blog = nodes.find(n => n['@type'] === 'Blog');
                if (!blog) problems.push('blog missing Blog JSON-LD');
                else {
                    if (blog.url !== `${site}/blog`) problems.push('blog url off-origin');
                    if (!Array.isArray(blog.blogPost) || blog.blogPost.length !== published.length) {
                        problems.push(`blog.blogPost length ${blog.blogPost && blog.blogPost.length} != ${published.length}`);
                    } else {
                        const urls = blog.blogPost.map(b => b.url);
                        for (const pub of published) {
                            if (!urls.includes(`${site}/posts/${pub.slug}`)) problems.push(`blog.blogPost missing ${pub.slug}`);
                        }
                        if (blog.blogPost.some(b => b['@type'] !== 'BlogPosting' || !b.headline || !b.datePublished)) {
                            problems.push('blog.blogPost entries missing BlogPosting fields');
                        }
                    }
                }
            } else {
                const slug = p.name.replace(/^posts\//, '').replace(/\.html$/, '');
                const pub = published.find(x => x.slug === slug);
                const post = nodes.find(n => n['@type'] === 'BlogPosting');
                if (!post) { problems.push(`${slug} missing BlogPosting`); continue; }
                const req = [
                    ['headline', post.headline === (pub && pub.title)],
                    ['description', !!post.description],
                    ['url', post.url === p.canonical],
                    ['datePublished', post.datePublished === (pub && pub.date)],
                    ['dateModified', post.dateModified === post.datePublished && !!post.dateModified],
                    ['author.name', !!(post.author && post.author.name === 'Nitish Agarwal')],
                    ['author.url', !!(post.author && post.author.url === `${site}/`)],
                    ['publisher', !!(post.publisher && post.publisher.name)],
                    ['image', typeof post.image === 'string' && post.image.startsWith(`${site}/`)],
                    ['mainEntityOfPage', !!(post.mainEntityOfPage && (post.mainEntityOfPage === p.canonical || post.mainEntityOfPage['@id'] === p.canonical))]
                ];
                for (const [field, ok] of req) if (!ok) problems.push(`${slug} JSON-LD ${field}`);
                if (typeof post.image === 'string' && post.image.startsWith(site)) {
                    if (!fs.existsSync(path.join(root, new URL(post.image).pathname))) problems.push(`${slug} JSON-LD image missing on disk`);
                }
            }
        }
        if (problems.length === 0) {
            pass('SEO: JSON-LD per page', `index WebSite+Person, blog Blog (${published.length} posts), posts BlogPosting complete`);
        } else {
            fail('SEO: JSON-LD per page', problems.join('; '));
        }
    }

    {
        const leftover = pages.filter(p => /\{\{[A-Z_]+\}\}/.test(contents[p.name])).map(p => p.name);
        if (leftover.length === 0) {
            pass('SEO: no template tokens', `all ${pages.length} pages resolved`);
        } else {
            fail('SEO: no template tokens', `leftover in ${leftover.join(', ')}`);
        }
    }

    try {
        const template = await fs.promises.readFile(path.join(root, 'scripts/post-template.html'), 'utf8');
        const publishSrc = await fs.promises.readFile(path.join(root, 'scripts/publish.js'), 'utf8');
        const checkSrc = (publishSrc.match(/function check\(\) \{[\s\S]*?\n\}/) || [''])[0];
        const problems = [];
        if (!template.includes('{{JSON_LD}}')) problems.push('template missing {{JSON_LD}}');
        if (template.includes('{{SITE_URL}}')) problems.push('template has {{SITE_URL}}');
        if (template.includes('res-blog.nitishagar.workers.dev')) problems.push('template has literal origin');
        if (!checkSrc.includes("'JSON_LD'")) problems.push('check() does not require JSON_LD');
        const { spawnSync } = require('child_process');
        const res = spawnSync(process.execPath, [path.join(root, 'scripts/publish.js'), '--check'], { encoding: 'utf8' });
        if (res.status !== 0) problems.push(`--check exit ${res.status}: ${(res.stderr || res.stdout || '').trim()}`);
        if (problems.length === 0) {
            pass('SEO: template/check parity', 'JSON_LD required by check(), no literal origin or SITE_URL');
        } else {
            fail('SEO: template/check parity', problems.join('; '));
        }
    } catch (error) {
        fail('SEO: template/check parity', `Error: ${error.message}`);
    }

    try {
        const mod = require(path.join(root, 'scripts/publish.js'));
        if (typeof mod.renderPostPage !== 'function') {
            fail('SEO: renderPostPage escaping/origin', 'renderPostPage not exported');
        } else {
            const queueT = {
                site: 'https://example.test', series: 'Test series', posts: [
                    { slug: 'prev-post', no: 10, source: 'x', status: 'published', date: '2026-01-01', title: 'Prev' },
                    { slug: 'new-post', no: 11, source: 'y', status: 'published', date: '2026-01-02', title: 'Old' }
                ]
            };
            const entryT = queueT.posts[1];
            const nasty = 'He said "hi" & <b>\\slash</b> </script>';
            const nastyDek = 'Dek with "quotes", \\slash & <tag> </script>';
            const fm = { title: nasty, dek: nastyDek, tags: ['A&B'], cover: 'posts/covers/new.jpg' };
            const html = mod.renderPostPage(queueT, entryT, fm, '# Body\n\nWords here.', '2026-01-02');
            const problems = [];
            if (html.includes('res-blog.nitishagar.workers.dev')) problems.push('leaked default origin');
            if (!html.includes('https://example.test/posts/new-post')) problems.push('missing custom origin URL');
            if (/\{\{[A-Z_]+\}\}/.test(html)) problems.push('unresolved token');
            const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
            if (blocks.length !== 1) problems.push(`ld+json blocks=${blocks.length}`);
            else {
                const raw = blocks[0];
                if (raw.includes('</script>')) problems.push('raw </script> in JSON-LD');
                try {
                    const data = JSON.parse(raw);
                    if (data.headline !== nasty) problems.push('headline round-trip mismatch');
                    if (data.description !== nastyDek) problems.push('description round-trip mismatch');
                    if (data['@type'] !== 'BlogPosting') problems.push('not BlogPosting');
                    if (!data.author || data.author.url !== 'https://example.test/') {
                        problems.push('author.url not derived from queue.site');
                    }
                } catch (error) {
                    problems.push(`JSON.parse failed: ${error.message}`);
                }
            }
            if (!html.includes('<title>He said &quot;hi&quot; &amp; &lt;b&gt;\\slash&lt;/b&gt; &lt;/script&gt; — Nitish Agarwal</title>')) {
                problems.push('title not HTML-escaped');
            }
            if (problems.length === 0) {
                pass('SEO: renderPostPage escaping/origin', 'special chars + </script> safe, custom-origin JSON-LD');
            } else {
                fail('SEO: renderPostPage escaping/origin', problems.join('; '));
            }
        }
    } catch (error) {
        fail('SEO: renderPostPage escaping/origin', `Error: ${error.message}`);
    }
}


async function testSeoAudit() {
    info('Testing cross-page origin, internal links, trackers and tokens...');
    const root = __dirname;
    const queue = JSON.parse(await fs.promises.readFile(path.join(root, 'posts/queue.json'), 'utf8'));
    const site = queue.site;
    const published = queue.posts.filter(p => p.status === 'published');
    const postFiles = (await fs.promises.readdir(path.join(root, 'posts')))
        .filter(f => f.endsWith('.html')).sort();
    const seoPages = ['index.html', 'blog.html', ...postFiles.map(f => `posts/${f}`)];
    const allPages = [...seoPages, '404.html'];
    const contents = {};
    for (const name of allPages) contents[name] = await fs.promises.readFile(path.join(root, name), 'utf8');

    const metaContent = (html, key) => {
        for (const m of html.matchAll(/<meta\s+([^>]+)>/gi)) {
            const attrs = m[1];
            const k = (attrs.match(/(?:name|property)="([^"]+)"/) || [])[1];
            if (k === key) return (attrs.match(/content="([^"]*)"/) || [])[1] || '';
        }
        return undefined;
    };
    const canonicalOf = html => (html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/) || [])[1] || '';

    try {
        const problems = [];
        if (site !== SITE_URL) problems.push(`queue.site ${site} != SITE_URL ${SITE_URL}`);
        const checkSiteUrl = (label, value) => {
            if (typeof value !== 'string' || !value.startsWith(`${site}`)) {
                problems.push(`${label} off-origin: ${String(value)}`);
            }
        };
        for (const name of seoPages) {
            const html = contents[name];
            const c = canonicalOf(html);
            checkSiteUrl(`${name} canonical`, c);
            checkSiteUrl(`${name} og:url`, metaContent(html, 'og:url'));
            checkSiteUrl(`${name} og:image`, metaContent(html, 'og:image'));
            checkSiteUrl(`${name} twitter:image`, metaContent(html, 'twitter:image'));
            const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
            for (const raw of blocks) {
                let data;
                try { data = JSON.parse(raw); } catch { problems.push(`${name} JSON-LD unparsable`); continue; }
                const walk = (node, path) => {
                    if (Array.isArray(node)) return node.forEach((v, i) => walk(v, `${path}[${i}]`));
                    if (!node || typeof node !== 'object') return;
                    for (const [k, v] of Object.entries(node)) {
                        if (['url', 'image', '@id'].includes(k) && typeof v === 'string') {
                            checkSiteUrl(`${name} JSON-LD ${path}.${k}`, v);
                        } else if (k === 'mainEntityOfPage') {
                            if (typeof v === 'string') checkSiteUrl(`${name} JSON-LD ${path}.mainEntityOfPage`, v);
                            else walk(v, `${path}.${k}`);
                        } else {
                            walk(v, `${path}.${k}`);
                        }
                    }
                };
                walk(data, '$');
            }
        }
        const sitemap = await fs.promises.readFile(path.join(root, 'sitemap.xml'), 'utf8');
        const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
        if (locs.length === 0) problems.push('sitemap has no locs');
        for (const loc of locs) checkSiteUrl('sitemap loc', loc);
        const robots = await fs.promises.readFile(path.join(root, 'robots.txt'), 'utf8');
        if (!robots.includes(`Sitemap: ${site}/sitemap.xml`)) problems.push('robots sitemap URL off-origin');
        for (const m of robots.matchAll(/https?:\/\/[^\s]+/g)) checkSiteUrl('robots URL', m[0]);
        const feed = await fs.promises.readFile(path.join(root, 'feed.xml'), 'utf8');
        const feedLinks = [...feed.matchAll(/<(?:link|guid)>([^<]+)<\/(?:link|guid)>/g)].map(m => m[1]);
        if (feedLinks.length < 2 + published.length) problems.push(`feed links too few (${feedLinks.length})`);
        for (const u of feedLinks) checkSiteUrl('feed link/guid', u);
        const channelTitle = (feed.match(/<channel>[\s\S]*?<title>[^<]+<\/title>\s*<link>([^<]+)<\/link>/) || [])[1];
        if (channelTitle !== `${site}/`) problems.push(`feed channel link ${channelTitle} != ${site}/`);
        if (problems.length === 0) {
            pass('SEO: cross-page origin', `head/JSON-LD/sitemap/robots/feed all on ${site}`);
        } else {
            fail('SEO: cross-page origin', problems.join('; '));
        }
    } catch (error) {
        fail('SEO: cross-page origin', `Error: ${error.message}`);
    }

    try {
        const problems = [];
        let checked = 0;
        for (const name of allPages) {
            const pageAbs = path.join(root, name);
            const html = contents[name];
            for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
                const rawUrl = m[1].trim();
                if (!rawUrl || rawUrl.startsWith('#') || /^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(rawUrl)) continue;
                const urlPath = rawUrl.split(/[?#]/)[0];
                if (!urlPath) continue;
                checked++;
                if (/\.html$/i.test(urlPath)) problems.push(`${name} links to html URL ${rawUrl}`);
                const target = urlPath.startsWith('/')
                    ? path.join(root, urlPath)
                    : path.join(path.dirname(pageAbs), urlPath);
                let resolved = target;
                if (resolved === root) resolved = path.join(root, 'index.html');
                if (!fs.existsSync(resolved)) {
                    if (!path.extname(resolved) && fs.existsSync(`${resolved}.html`)) resolved = `${resolved}.html`;
                    else if (fs.existsSync(target) && fs.statSync(target).isDirectory()
                        && fs.existsSync(path.join(target, 'index.html'))) resolved = path.join(target, 'index.html');
                }
                if (!fs.existsSync(resolved)) problems.push(`${name} broken ${rawUrl}`);
            }
            if (/\{\{[A-Z_]+\}\}/.test(html)) problems.push(`${name} leftover template token`);
        }
        if (problems.length === 0) {
            pass('SEO: internal links resolve', `${checked} internal href/src across ${allPages.length} pages, no .html links/tokens`);
        } else {
            fail('SEO: internal links resolve', problems.join('; '));
        }
    } catch (error) {
        fail('SEO: internal links resolve', `Error: ${error.message}`);
    }

    try {
        const problems = [];
        const headers = await fs.promises.readFile(path.join(root, '_headers'), 'utf8');
        for (const name of allPages) {
            const html = contents[name];
            if (!html.includes('Static site · No trackers')) problems.push(`${name} missing no-trackers footer`);
            if (/<script\b[^>]*\bsrc="https?:\/\//i.test(html)) problems.push(`${name} external script tag`);
            if (/(googletagmanager|google-analytics|gtag\(|adsbygoogle)/i.test(html)) problems.push(`${name} tracker reference`);
        }
        const directives = [...headers.matchAll(/connect-src ([^;]+)/g)].map(m => m[1].trim());
        if (directives.length < 3 || directives.some(d => d !== "'self'")) {
            problems.push(`connect-src directives: ${directives.join(' | ')}`);
        }
        if (/(googletagmanager|google-analytics|gtag\(|adsbygoogle)/i.test(headers)) problems.push('_headers tracker reference');
        if (problems.length === 0) {
            pass('SEO: no trackers/CSP intact', `footer string present, connect-src self on ${directives.length} blocks, no third-party scripts`);
        } else {
            fail('SEO: no trackers/CSP intact', problems.join('; '));
        }
    } catch (error) {
        fail('SEO: no trackers/CSP intact', `Error: ${error.message}`);
    }

    try {
        const problems = [];
        const blogDesc = 'Posts on what breaks when agents meet production — each one from a real incident, each with a checklist.';
        const blogHtml = contents['blog.html'];
        const fields = {
            'meta description': metaContent(blogHtml, 'description'),
            'og:description': metaContent(blogHtml, 'og:description'),
            'twitter:description': metaContent(blogHtml, 'twitter:description')
        };
        for (const [label, value] of Object.entries(fields)) {
            if (value !== blogDesc) problems.push(`blog ${label} = ${JSON.stringify(value)}`);
            if (/\b(?:\d+|One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Eleven|Twelve)\s+posts\s+on what breaks/i.test(value || '')) {
                problems.push(`blog ${label} has numeric post count`);
            }
        }
        const blogLdRaw = (blogHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [])[1] || '';
        try {
            const blogLd = JSON.parse(blogLdRaw);
            if (blogLd.description !== blogDesc) problems.push(`blog Blog JSON-LD description = ${JSON.stringify(blogLd.description)}`);
        } catch (error) {
            problems.push(`blog Blog JSON-LD unparsable: ${error.message}`);
        }
        const indexFeed = contents['index.html'].split('BLOG-FEED-START')[1].split('BLOG-FEED-END')[0];
        const lede = (indexFeed.match(/<p class="section-lede reveal">([^<]+)<\/p>/) || [])[1] || '';
        if (lede !== `${blogDesc} Newest first.`) problems.push(`index #blog lede = ${JSON.stringify(lede)}`);
        if (/\b(?:\d+|One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Eleven|Twelve)\s+posts\s+on what breaks/i.test(lede)) {
            problems.push('index #blog lede has numeric post count');
        }
        if (problems.length === 0) {
            pass('SEO: count-free blog wording', 'blog meta/OG/Twitter/JSON-LD + index #blog lede use "Posts on what breaks…" with no number');
        } else {
            fail('SEO: count-free blog wording', problems.join('; '));
        }
    } catch (error) {
        fail('SEO: count-free blog wording', `Error: ${error.message}`);
    }
}

async function testDevServerCleanUrls() {
    const { spawn } = require('child_process');
    const TEST_PORT = '8123';
    const get = urlPath => new Promise((resolve, reject) => {
        http.get({ host: '127.0.0.1', port: TEST_PORT, path: urlPath }, res => {
            res.resume();
            res.on('end', () => resolve({ status: res.statusCode, type: res.headers['content-type'] }));
        }).on('error', reject);
    });
    const server = spawn('node', ['server.js'], {
        env: { ...process.env, PORT: TEST_PORT },
        stdio: 'ignore'
    });
    try {
        let ready = false;
        for (let i = 0; i < 50 && !ready; i++) {
            try { await get('/'); ready = true; } catch { await new Promise(r => setTimeout(r, 100)); }
        }
        if (!ready) {
            fail('Dev server: clean URLs', 'server.js did not start on the test port');
            return;
        }
        const queue = JSON.parse(fs.readFileSync(path.join(__dirname, 'posts/queue.json'), 'utf8'));
        const slug = queue.posts.find(p => p.status === 'published').slug;
        const results = [];
        for (const urlPath of ['/blog', `/posts/${slug}`]) {
            results.push([urlPath, await get(urlPath)]);
        }
        const bad = results.filter(([, r]) => r.status !== 200 || !String(r.type).includes('text/html'));
        if (bad.length === 0) {
            pass('Dev server: clean URLs', '/blog and extensionless post URLs serve HTML like production');
        } else {
            fail('Dev server: clean URLs', bad.map(([c, r]) => `${c} -> ${r.status}`).join(', '));
        }
    } catch (error) {
        fail('Dev server: clean URLs', error.message);
    } finally {
        server.kill();
    }
}

// Generate coverage report
function generateCoverageReport() {
    console.log('\n' + colors.blue + '═══════════════════════════════════════════════════' + colors.reset);
    console.log(colors.blue + '                 COVERAGE REPORT                    ' + colors.reset);
    console.log(colors.blue + '═══════════════════════════════════════════════════' + colors.reset);
    
    const passRate = testResults.total > 0 
        ? ((testResults.passed / testResults.total) * 100).toFixed(1) 
        : 0;
    
    console.log(`\nTotal Tests: ${testResults.total}`);
    console.log(colors.green + `Passed: ${testResults.passed}` + colors.reset);
    console.log(colors.red + `Failed: ${testResults.failed}` + colors.reset);
    console.log(colors.yellow + `Warnings: ${testResults.warnings}` + colors.reset);
    console.log(`\nPass Rate: ${passRate}%`);
    
    // Visual progress bar
    const barLength = 40;
    const filledLength = Math.round((testResults.passed / testResults.total) * barLength);
    const emptyLength = barLength - filledLength;
    const progressBar = colors.green + '█'.repeat(filledLength) + colors.reset + '░'.repeat(emptyLength);
    console.log(`\nProgress: [${progressBar}] ${passRate}%`);
    
    // Deployment readiness
    console.log('\n' + colors.cyan + 'Deployment Readiness:' + colors.reset);
    if (testResults.failed === 0) {
        console.log(colors.green + '✓ Ready for deployment!' + colors.reset);
        console.log(colors.green + '✓ GitHub Pages compatible' + colors.reset);
        console.log(colors.green + '✓ AWS Amplify compatible' + colors.reset);
        console.log(colors.green + '✓ Cloudflare Workers compatible' + colors.reset);
    } else {
        console.log(colors.red + '✗ Fix failed tests before deployment' + colors.reset);
    }
    
    console.log('\n' + colors.blue + '═══════════════════════════════════════════════════' + colors.reset);
}

// Main test runner
async function runTests() {
    console.log(colors.blue + '\n🧪 Portfolio Website Test Suite\n' + colors.reset);
    console.log('Running tests...\n');
    
    // Test 1: Check required files
    info('Checking required files...');
    const requiredFiles = ['index.html', 'styles.css', 'script.js', 'amplify.yml', 'server.js', 'package.json',
        'wrangler.jsonc', '_headers', '_redirects', '404.html', '.assetsignore',
        'sitemap.xml', 'robots.txt', 'feed.xml', 'blog.html',
        'scripts/post-template.html', 'posts/medium-backfill.json'];
    for (const file of requiredFiles) {
        await testFileExists(file);
    }
    
    console.log('');
    
    // Test 2: HTML content tests
    info('Testing HTML content...');
    await testHTMLContent();
    
    console.log('');
    
    // Test 3: CSS tests
    info('Testing CSS...');
    await testCSS();
    
    console.log('');
    
    // Test 4: JavaScript tests
    info('Testing JavaScript...');
    await testJavaScript();
    
    console.log('');
    
    // Test 5: Performance tests
    await testPerformance();
    
    console.log('');
    
    // Test 6: AWS Amplify configuration
    info('Testing AWS Amplify configuration...');
    await testAmplifyConfig();
    
    console.log('');
    
    // Test 7: GitHub Pages compatibility
    await testGitHubPagesCompatibility();

    console.log('');

    // Test 8: Cloudflare configuration
    await testCloudflareConfig();

    console.log('');

    // Test 9: Blog system
    await testBlogSystem();

    console.log('');

    // Test 9b: Sitemap, crawl directives, workflow parity
    await testSeoCrawlAndWorkflow();

    console.log('');

    // Test 9c: Page heads and structured data
    await testSeoHeadsAndStructuredData();

    console.log('');

    // Test 9d: Cross-page audit
    await testSeoAudit();

    console.log('');

    // Test 10: Dev server clean URLs
    await testDevServerCleanUrls();

    // Generate report
    generateCoverageReport();
    
    // Exit with appropriate code
    process.exit(testResults.failed > 0 ? 1 : 0);
}

// Run tests
runTests().catch(error => {
    console.error(colors.red + 'Test runner error: ' + error.message + colors.reset);
    process.exit(1);
});