import * as fs from 'node:fs';
import { skeleton } from '@sen/core/templates';
import { skeletonHash, templateId } from './ids';

/**
 * The preview's fixture templates (B09, D87): the golden file's active Touch 'n Go wordings, which a preview person's
 * seeded notifications read. They are for testing only and never ship: production's seed doesn't call this.
 * The source is `fixtures/parse/golden.json`, the file both engines' tests read, read here at seed time (the
 * repo is on the Vercel build, as the deploy script's own imports are). Each template's id is derived for the
 * person, the way the server and the phone derive it, and its skeleton hash is checked against the engine's.
 */
/** The app whose fixture wordings the preview seeds. */
const PREVIEW_PACKAGE = 'my.com.tngdigital.ewallet';

export interface SeedTemplate {
  id: string;
  package: string;
  kind: string;
  ignoreReason: string | null;
  direction: string | null;
  status: 'active';
  title: string;
  text: string;
  skeletonHash: string;
}

interface Golden {
  templates: {
    key: string;
    package: string;
    kind: string;
    ignoreReason: string | null;
    direction: string | null;
    status: string;
    title: string;
    text: string;
    skeletonHash: string;
  }[];
}

/** One person's preview templates: the golden file's active wordings of the preview app, with their ids. */
export function previewTemplates(userId: string): SeedTemplate[] {
  const file = new URL('../../../fixtures/parse/golden.json', import.meta.url);
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- a fixed path, from this file's own location in the repo; no input reaches it
  const golden = JSON.parse(fs.readFileSync(file, 'utf8')) as Golden;
  return golden.templates
    .filter((t) => t.package === PREVIEW_PACKAGE && t.status === 'active')
    .map((t) => {
      const computed = skeletonHash(skeleton(t.title, t.text));
      if (computed !== t.skeletonHash)
        throw new Error(`golden template ${t.key}: its skeleton hash isn't the engine's`);
      return {
        id: templateId(userId, t.package, computed),
        package: t.package,
        kind: t.kind,
        ignoreReason: t.ignoreReason,
        direction: t.direction,
        status: 'active',
        title: t.title,
        text: t.text,
        skeletonHash: computed,
      };
    });
}
