import { Guide, type GuideInput } from "../../lib/guide-schema";
import metaAds from "./meta-ads";
import gmail from "./gmail";
import github from "./github";
import notion from "./notion";
import slack from "./slack";
import hubspot from "./hubspot";
import outlook from "./outlook";
import salesforce from "./salesforce";
import zoom from "./zoom";
import dropbox from "./dropbox";
import twitter from "./twitter";

const RAW: GuideInput[] = [metaAds, gmail, github, notion, slack, hubspot, outlook, salesforce, zoom, dropbox, twitter];

/** Library guides, validated once when the module loads. tests/library.test.ts fails on any bad file. */
export const LIBRARY: Guide[] = RAW.map((g) => Guide.parse(g));

/**
 * Names and domains that open a library guide instead of running the live agent.
 * A domain may carry a path ("developers.facebook.com/docs/marketing-api") when the host also
 * documents other apps: WhatsApp and Instagram docs on developers.facebook.com are not Meta Ads.
 */
export const ALIASES: Record<string, { names: string[]; domains: string[] }> = {
  "meta-ads": {
    names: ["meta ads", "meta", "facebook ads", "facebook", "instagram ads", "meta marketing api", "marketing api", "metaads", "fb ads"],
    domains: [
      "developers.facebook.com/docs/marketing-api",
      "business.facebook.com",
      "adsmanager.facebook.com",
      "facebook.com/business",
    ],
  },
  gmail: {
    names: ["gmail", "google mail", "gmail api"],
    domains: ["gmail.com", "mail.google.com", "developers.google.com/gmail"],
  },
  github: { names: ["github", "git hub"], domains: ["github.com", "docs.github.com"] },
  notion: { names: ["notion", "notion api"], domains: ["notion.so", "notion.com", "developers.notion.com"] },
  slack: { names: ["slack", "slack api"], domains: ["slack.com", "api.slack.com", "slack.dev"] },
  hubspot: { names: ["hubspot", "hub spot", "hubspot crm"], domains: ["hubspot.com", "developers.hubspot.com"] },
  outlook: {
    names: ["outlook", "microsoft outlook", "outlook mail", "outlook calendar", "office 365 mail"],
    domains: ["outlook.com", "outlook.office.com", "outlook.live.com", "learn.microsoft.com/en-us/graph/outlook"],
  },
  salesforce: { names: ["salesforce", "sfdc", "salesforce crm", "sales cloud"], domains: ["salesforce.com", "developer.salesforce.com"] },
  zoom: { names: ["zoom", "zoom meetings", "zoom us"], domains: ["zoom.us", "zoom.com", "developers.zoom.us", "marketplace.zoom.us"] },
  dropbox: { names: ["dropbox"], domains: ["dropbox.com", "dropbox.tech"] },
  twitter: {
    names: ["x", "twitter", "x twitter", "x (twitter)", "twitter api", "x api"],
    domains: ["x.com", "twitter.com", "developer.x.com", "developer.twitter.com", "docs.x.com"],
  },
};

export function getLibraryGuide(id: string): Guide | undefined {
  return LIBRARY.find((g) => g.id === id);
}
