import type { AddonCategory, HubAddon, ModLoader } from '../types/launcher';
import {
  isTauriRuntime,
  nativeModrinthInstallAddon,
  nativeModrinthSearch,
  type InstallAddonResult,
} from './tauriBridge';

const MODRINTH_API = 'https://api.modrinth.com/v2';

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function mapCategory(raw: string): AddonCategory {
  if (raw === 'shader') return 'shader';
  if (raw === 'resourcepack') return 'resourcepack';
  if (raw === 'modpack') return 'modpack';
  return 'mod';
}

function pickIconKey(cat: AddonCategory): HubAddon['iconKey'] {
  if (cat === 'shader') return 'sun';
  if (cat === 'resourcepack') return 'layers';
  if (cat === 'modpack') return 'shield';
  return 'zap';
}

function pickAccent(cat: AddonCategory): string {
  if (cat === 'shader') return '#F59E0B';
  if (cat === 'resourcepack') return '#10B981';
  if (cat === 'modpack') return '#A855F7';
  return '#06B6D4';
}

export async function searchModrinthProjects(opts: {
  query: string;
  category?: 'all' | AddonCategory;
  mcVersion?: string;
  limit?: number;
  installedSlugs?: Set<string>;
}): Promise<{ projects: HubAddon[]; source: 'live-tauri' | 'live-web' }> {
  const catParam = opts.category && opts.category !== 'all' ? opts.category : undefined;
  const installedSlugs = opts.installedSlugs ?? new Set<string>();

  if (isTauriRuntime()) {
    const hits = await nativeModrinthSearch({
      query: opts.query,
      category: catParam,
      mcVersion: opts.mcVersion,
      limit: opts.limit ?? 20,
    });
    return {
      source: 'live-tauri',
      projects: hits.map((h) => {
        const cat = mapCategory(h.category);
        return {
          id: `modrinth-${h.slug}`,
          slug: h.slug,
          name: h.title,
          author: h.author,
          category: cat,
          source: 'Modrinth',
          description: h.description,
          version: h.latestVersion || 'latest',
          mcVersions: opts.mcVersion ? [opts.mcVersion] : ['1.21.4'],
          loaders: ['Fabric', 'Forge', 'Custom'] as ModLoader[],
          downloads: formatCompact(h.downloads),
          followers: formatCompact(h.follows),
          updated: h.dateModified ? h.dateModified.slice(0, 10) : 'recent',
          installed: installedSlugs.has(h.slug),
          enabled: installedSlugs.has(h.slug),
          fpsImpact: cat === 'shader' ? 'Medium' : 'Low',
          accentColor: pickAccent(cat),
          iconUrl: h.iconUrl ?? undefined,
          iconKey: pickIconKey(cat),
        };
      }),
    };
  }

  // Browser preview direct Modrinth fetch (gracefully throws to fall back to curated catalog if sandbox blocks outbound hosts)
  const url = new URL(`${MODRINTH_API}/search`);
  url.searchParams.set('query', opts.query);
  url.searchParams.set('limit', String(opts.limit ?? 18));
  const facets: string[] = [];
  if (catParam) facets.push(`["project_type:${catParam}"]`);
  if (opts.mcVersion) facets.push(`["versions:${opts.mcVersion}"]`);
  if (facets.length > 0) url.searchParams.set('facets', `[${facets.join(',')}]`);

  const resp = await fetch(url.toString());
  if (!resp.ok) throw new Error(`Modrinth HTTP ${resp.status}`);
  const data = (await resp.json()) as {
    hits: Array<{
      project_id: string;
      slug: string;
      title: string;
      author: string;
      description: string;
      project_type: string;
      downloads: number;
      follows: number;
      latest_version?: string;
      icon_url?: string;
      date_modified?: string;
    }>;
  };

  return {
    source: 'live-web',
    projects: data.hits.map((h) => {
      const cat = mapCategory(h.project_type);
      return {
        id: `modrinth-${h.slug}`,
        slug: h.slug,
        name: h.title,
        author: h.author,
        category: cat,
        source: 'Modrinth',
        description: h.description,
        version: h.latest_version ?? 'latest',
        mcVersions: opts.mcVersion ? [opts.mcVersion] : ['1.21.4'],
        loaders: ['Fabric', 'Forge', 'Custom'] as ModLoader[],
        downloads: formatCompact(h.downloads),
        followers: formatCompact(h.follows),
        updated: h.date_modified ? h.date_modified.slice(0, 10) : 'recent',
        installed: installedSlugs.has(h.slug),
        enabled: installedSlugs.has(h.slug),
        fpsImpact: cat === 'shader' ? 'Medium' : 'Low',
        accentColor: pickAccent(cat),
        iconUrl: h.icon_url,
        iconKey: pickIconKey(cat),
      };
    }),
  };
}

export async function installAddonToInstance(opts: {
  slug: string;
  category: AddonCategory;
  profileId: string;
  mcVersion: string;
  loader?: ModLoader;
  gameDir?: string;
}): Promise<InstallAddonResult | null> {
  if (!isTauriRuntime()) return null;
  return nativeModrinthInstallAddon({
    slug: opts.slug,
    category: opts.category,
    profileId: opts.profileId,
    mcVersion: opts.mcVersion,
    loader: opts.loader,
    gameDir: opts.gameDir,
  });
}
