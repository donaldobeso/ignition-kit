/**
 * HTML to Clean Markdown Converter & Doc Cleaner (Node.js Standard Library)
 * Preserves structured tables and code blocks; cleans documentation portals.
 */

function cleanDocBoilerplate(html, targetUrl = '') {
  let text = html;

  // General boilerplate tags
  text = text.replace(/<head\b[^<]*(?:(?!<\/head>)<[^<]*)*<\/head>/gi, '');
  text = text.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  text = text.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
  text = text.replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, '');
  text = text.replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, '');
  text = text.replace(/<!--[\s\S]*?-->/g, '');
  text = text.replace(/<(header|footer|nav)\b[^<]*(?:(?!<\/\1>)<[^<]*)*<\/\1>/gi, '');

  // Noise stripping: cookie banners, GDPR alerts, sponsor boxes, and social share wrappers
  text = text.replace(/<(aside|div|section)\b[^>]*(?:class|id)=['"][^'"]*(?:cookie|gdpr|banner|sponsor|disqus|social-share)[^'"]*['"][^>]*>[\s\S]*?<\/\1>/gi, '');

  // Domain-specific presets
  if (targetUrl.includes('docs.rs')) {
    text = text.replace(/<div\b[^>]*class=['"][^'"]*sidebar[^'"]*['"][^>]*>[\s\S]*?<\/div>/gi, '');
  } else if (targetUrl.includes('pkg.go.dev')) {
    text = text.replace(/<nav\b[^>]*class=['"][^'"]*Documentation-nav[^'"]*['"][^>]*>[\s\S]*?<\/nav>/gi, '');
  } else if (targetUrl.includes('docs.python.org')) {
    text = text.replace(/<div\b[^>]*class=['"][^'"]*sphinxsidebar[^'"]*['"][^>]*>[\s\S]*?<\/div>/gi, '');
  } else if (targetUrl.includes('postgresql.org')) {
    text = text.replace(/<div\b[^>]*id=['"]docNav['"][^>]*>[\s\S]*?<\/div>/gi, '');
  }

  return text;
}

function convertHtmlTables(html) {
  return html.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (_, tableContent) => {
    const rows = [];
    const rowMatches = tableContent.match(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi) || [];

    for (const rowHtml of rowMatches) {
      const cells = [];
      const cellMatches = rowHtml.match(/<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi) || [];
      for (const cell of cellMatches) {
        const text = cell.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().replace(/\|/g, '\\|');
        cells.push(text || ' ');
      }
      if (cells.length > 0) rows.push(cells);
    }

    if (rows.length === 0) return '';
    const colCount = Math.max(...rows.map(r => r.length));
    const pad = (r) => [...r, ...Array(colCount - r.length).fill(' ')];

    let md = '\n\n| ' + pad(rows[0]).join(' | ') + ' |\n';
    md += '| ' + Array(colCount).fill('---').join(' | ') + ' |\n';
    for (let i = 1; i < rows.length; i++) {
      md += '| ' + pad(rows[i]).join(' | ') + ' |\n';
    }
    return md + '\n';
  });
}

function cleanHtmlToMarkdown(html, targetUrl = '') {
  if (!html) return '';

  let text = cleanDocBoilerplate(html, targetUrl);

  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : '';

  // Extract structured tables before stripping tags
  text = convertHtmlTables(text);

  // Transform standard typography
  text = text.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n\n# $1\n\n');
  text = text.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n\n## $1\n\n');
  text = text.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n\n### $1\n\n');
  text = text.replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, '\n\n#### $1\n\n');
  text = text.replace(/<br\s*\/?>/gi, '\n');
  text = text.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '\n\n$1\n\n');

  // Links: <a href="url">text</a> -> [text](url)
  text = text.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, content) => {
    const cleanContent = content.replace(/<[^>]+>/g, '').trim();
    return cleanContent ? `[${cleanContent}](${href})` : '';
  });

  // Code blocks & inline code
  text = text.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, '\n\n```\n$1\n```\n\n');
  text = text.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`');
  text = text.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '\n* $1');

  // Strip remaining HTML tags & decode entities
  text = text.replace(/<[^>]+>/g, '')
             .replace(/&nbsp;/g, ' ')
             .replace(/&amp;/g, '&')
             .replace(/&lt;/g, '<')
             .replace(/&gt;/g, '>')
             .replace(/&quot;/g, '"')
             .replace(/&#39;/g, "'");

  // Normalize excessive spacing
  text = text.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim();

  return title ? `# ${title}\n\n${text}` : text;
}

module.exports = { cleanHtmlToMarkdown };
