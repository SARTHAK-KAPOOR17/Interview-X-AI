import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Finished pages only change with a new version of the app, so they are uploaded with it and need no storage of their own.
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
