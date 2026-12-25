export interface BrandLinksConfig {
  githubUrl: string;
  issuesUrl: string;
  bountyUrl: string;
  contactEmail: string;
}

export const DEFAULT_BRAND_LINKS: BrandLinksConfig = {
  githubUrl: 'https://github.com/YOUR_ORG/humios',
  issuesUrl: 'https://github.com/YOUR_ORG/humios/issues/new/choose',
  bountyUrl: 'https://polar.sh/YOUR_ORG',
  contactEmail: 'team@yourcompany.com',
};

const STORAGE_KEY = 'humios_brand_links_v1';

export function loadBrandLinks(): BrandLinksConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BRAND_LINKS;
    const parsed = JSON.parse(raw) as Partial<BrandLinksConfig>;
    return {
      githubUrl: parsed.githubUrl?.trim() || DEFAULT_BRAND_LINKS.githubUrl,
      issuesUrl: parsed.issuesUrl?.trim() || DEFAULT_BRAND_LINKS.issuesUrl,
      bountyUrl: parsed.bountyUrl?.trim() || DEFAULT_BRAND_LINKS.bountyUrl,
      contactEmail: parsed.contactEmail?.trim() || DEFAULT_BRAND_LINKS.contactEmail,
    };
  } catch {
    return DEFAULT_BRAND_LINKS;
  }
}

export function saveBrandLinks(links: BrandLinksConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
  } catch {
    // Ignore storage errors
  }
}
