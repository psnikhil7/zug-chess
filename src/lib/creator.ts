export const CREATOR_INFO = {
  name: 'P S NIKHIL PRABHAKARAN',
  handle: 'psnikhil7',
  githubUrl: 'https://github.com/psnikhil7',
  repoUrl: 'https://github.com/psnikhil7/zug-chess',
  tagline: 'Architect & Creator of ZUG \'84',
};

export function formatBrandedPgn(rawPgn: string): string {
  const cleanMoves = rawPgn.trim();
  if (!cleanMoves) return '';
  if (cleanMoves.includes('[Creator "')) return cleanMoves;
  const headers = [
    '[Event "ZUG \'84 Rated Match"]',
    '[Site "ZUG \'84 // Luxury Synth Chess"]',
    `[Date "${new Date().toISOString().slice(0, 10).replace(/-/g, '.')}"]`,
    `[Creator "${CREATOR_INFO.name} (@${CREATOR_INFO.handle})"]`,
  ].join('\n');
  return `${headers}\n\n${cleanMoves}`;
}
