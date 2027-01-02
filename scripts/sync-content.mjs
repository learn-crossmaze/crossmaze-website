#!/usr/bin/env node
// Keeps content/*.json (what the site is built from) in step with the admin panel (Firestore).
//
//   node scripts/sync-content.mjs                 pull Firestore content + photos into the repo files
//   node scripts/sync-content.mjs --seed-if-empty first copy the repo content into Firestore if it's empty, then pull
//   node scripts/sync-content.mjs --seed          only copy the repo content into Firestore (overwrites!)
//   … --add-missing                               also store content fields that are new in the repo (e.g. a new
//                                                 page section) in Firestore, so the admin panel can edit them,
//                                                 and save pending content updates (content/updates/, see below)
//   ADMIN_EMAILS=a@x.com,b@y.com …                also makes sure these people can sign in to /admin
//
// Photos: Firestore stores Cloud Storage paths ("site/…"). When pulling, a photo that is unchanged from the
// copy in src/assets/ keeps its repo path; anything new or changed is downloaded to src/assets/cms/.
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FieldValue } from 'firebase-admin/firestore';
import { connect, hasCredentials } from './firebase.mjs';

// The Storage client attaches a listener per request to a shared stream; dozens of photos is expected.
EventEmitter.defaultMaxListeners = 100;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = path.join(root, 'content');
const assetsDir = path.join(root, 'src', 'assets');
const cmsDir = path.join(assetsDir, 'cms');

const COLLECTIONS = ['branches', 'programs', 'jobs', 'testimonials', 'posts'];
// Collections that Firestore was first seeded with. Ones added later (the blog) are copied in from the
// repository the first time a deploy finds them empty, then left to the admin panel; see pull().
const FIRST_COLLECTIONS = ['branches', 'programs', 'jobs', 'testimonials'];
const SINGLETONS = ['site', 'sections'];

const args = new Set(process.argv.slice(2));

const updatesDir = path.join(contentDir, 'updates');

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(contentDir, `${name}.json`), 'utf8'));
const writeJson = (name, data) =>
  fs.writeFileSync(path.join(contentDir, `${name}.json`), `${JSON.stringify(data, null, 2)}\n`);
const md5 = (file) => crypto.createHash('md5').update(fs.readFileSync(file)).digest('base64');

/** Applies `fn` to every image path in a piece of content and returns the updated copy. */
async function mapImages(kind, item, fn) {
  const copy = structuredClone(item);
  const photo = async (p) => (p?.image ? { ...p, image: await fn(p.image) } : p);
  // One at a time: keeps Cloud Storage requests (and log output) calm.
  const each = async (list, map) => {
    const out = [];
    for (const entry of list ?? []) out.push(await map(entry));
    return out;
  };
  if (kind === 'site') {
    copy.logo = await fn(copy.logo);
    copy.hero.photos = await each(copy.hero.photos, photo);
    copy.aboutPhoto = await photo(copy.aboutPhoto);
    copy.daycarePhoto = await photo(copy.daycarePhoto);
    copy.moments = await each(copy.moments, photo);
    // Founders stored as just a name (text) have no photo.
    copy.founders = await each(copy.founders, async (f) => (f?.photo ? { ...f, photo: await fn(f.photo) } : f));
    // Festival greeting cards with the admin's own picture ("diwali-2026": { photo }).
    if (copy.greetings?.picks) {
      for (const [key, pick] of Object.entries(copy.greetings.picks)) {
        if (pick?.photo) copy.greetings.picks[key] = { ...pick, photo: await fn(pick.photo) };
      }
    }
  } else if (kind === 'sections') {
    copy.facilities = await each(copy.facilities, async (f) => (f?.image ? { ...f, image: await fn(f.image) } : f));
  } else if (kind === 'programs') {
    copy.photo = await fn(copy.photo);
  } else if (kind === 'branches') {
    copy.photos = await each(copy.photos, fn);
    if (copy.centerHead?.photo) copy.centerHead.photo = await fn(copy.centerHead.photo);
  } else if (kind === 'posts') {
    copy.cover = await fn(copy.cover);
    copy.sections = await each(copy.sections, async (s) => (s?.photo ? { ...s, photo: await fn(s.photo) } : s));
    if (copy.author?.photo) copy.author.photo = await fn(copy.author.photo);
  }
  return copy;
}

// ---------------------------------------------------------------- seed: repo -> Firestore

/** Copies a photo from src/assets/ to Cloud Storage (once) and returns its Storage path, "site/…". */
async function uploadPhoto(bucket, localPath) {
  if (!localPath) return '';
  const file = path.join(assetsDir, localPath);
  const dest = `site/${localPath.replace(/^cms\//, '')}`;
  const [exists] = await bucket.file(dest).exists();
  if (!exists) await bucket.upload(file, { destination: dest, metadata: { cacheControl: 'public, max-age=3600' } });
  return dest;
}

/** Copies one collection from the repository into Firestore (photos to Storage) and records it as seeded. */
async function seedCollection(db, bucket, name) {
  const batch = db.batch();
  for (const [order, item] of readJson(name).entries()) {
    const data = await mapImages(name, item, (localPath) => uploadPhoto(bucket, localPath));
    batch.set(db.doc(`${name}/${item.slug}`), { ...data, order });
  }
  // FIRST_COLLECTIONS too: older Firestore copies don't list them, and an empty list would make an
  // emptied collection (say, every testimonial deleted) look new and be refilled from the repository.
  batch.set(db.doc('meta/content'), { seededCollections: FieldValue.arrayUnion(...FIRST_COLLECTIONS, name) }, { merge: true });
  await batch.commit();
  console.log(`Added ${name} to Firestore from the repository (${readJson(name).length} items).`);
}

async function seed(db, bucket) {
  const upload = (localPath) => uploadPhoto(bucket, localPath);

  const batch = db.batch();
  for (const name of SINGLETONS) {
    const data = await mapImages(name, readJson(name), upload);
    batch.set(db.doc(`content/${name}`), data);
  }
  for (const name of COLLECTIONS) {
    const items = readJson(name);
    for (const [order, item] of items.entries()) {
      const data = await mapImages(name, item, upload);
      const id = name === 'testimonials' ? `t${String(order + 1).padStart(3, '0')}` : item.slug;
      batch.set(db.doc(`${name}/${id}`), { ...data, order });
    }
  }
  batch.set(db.doc('meta/content'), {
    seededAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    seededCollections: COLLECTIONS,
  });
  // The repository copy just written already contains every content update.
  const included = ContentUpdates.files().map((u) => [u.id, { appliedAt: FieldValue.serverTimestamp(), changed: 0, seeded: true }]);
  if (included.length) batch.set(db.doc('meta/contentUpdates'), { applied: Object.fromEntries(included) }, { merge: true });
  await batch.commit();
  console.log('Seeded Firestore and Storage from the content in this repository.');
}

// ---------------------------------------------------------------- pull: Firestore -> repo

/** Fills in anything an editor left empty so a half-finished entry can't break the build. */
const list = (value) => (Array.isArray(value) ? value.filter((v) => v !== null && v !== undefined && v !== '') : []);
const text = (value) => (typeof value === 'string' ? value : value == null ? '' : String(value));
/**
 * The founders with a name, each with every field (src/data/founders.ts). Older entries are just a name
 * (text), and the admin panel saves a founder without the fields left empty.
 */
const founders = (value) =>
  list(value)
    .map((f) => (f && typeof f === 'object' ? f : { name: f }))
    .map((f) => ({ name: text(f.name).trim(), role: text(f.role).trim(), photo: text(f.photo).trim(), photoAlt: text(f.photoAlt).trim(), about: text(f.about).trim() }))
    .filter((f) => f.name);

const normalize = {
  site: (s) => ({
    ...s,
    address: list(s.address),
    about: list(s.about),
    stats: list(s.stats),
    social: list(s.social),
    events: list(s.events),
    founders: founders(s.founders),
    showFounders: s.showFounders === true,
    moments: list(s.moments).filter((m) => m.image),
    hero: { ...s.hero, photos: list(s.hero?.photos).filter((p) => p.image) },
  }),
  sections: (s) =>
    Object.fromEntries(
      ['coreValues', 'approach', 'daycareHighlights', 'extracurricular', 'facilities', 'perks', 'faqs', 'dayRoutine', 'admissionSteps'].map(
        (k) => [k, list(s[k])],
      ),
    ),
  // Older entries still hold the number of children a centre has room for, which the school no longer shows.
  branches: ({ capacity, ...b }) => ({
    ...b,
    description: list(b.description),
    address: list(b.address),
    amenities: list(b.amenities),
    programs: list(b.programs),
    batches: list(b.batches),
    photos: list(b.photos),
    centerHead: b.centerHead?.name ? { ...b.centerHead, bio: list(b.centerHead.bio) } : undefined,
  }),
  programs: (p) => ({ ...p, paragraphs: list(p.paragraphs), focus: list(p.focus) }),
  jobs: (j) => ({ ...j, timings: list(j.timings), responsibilities: list(j.responsibilities).filter((r) => r.text) }),
  testimonials: (t) => t,
  posts: (p) => ({
    ...p,
    title: text(p.title),
    date: /^\d{4}-\d{2}-\d{2}$/.test(text(p.date)) ? p.date : '',
    category: text(p.category) || 'news',
    template: text(p.template) || 'classic',
    summary: text(p.summary),
    cover: text(p.cover),
    coverAlt: text(p.coverAlt),
    intro: text(p.intro),
    sections: list(p.sections)
      .map((s) => ({ heading: text(s.heading), text: text(s.text), photo: text(s.photo), caption: text(s.caption) }))
      .filter((s) => s.heading || s.text || s.photo),
    quote: { text: text(p.quote?.text), by: text(p.quote?.by) },
    takeaways: list(p.takeaways).map(text),
    author: { name: text(p.author?.name), role: text(p.author?.role), photo: text(p.author?.photo) },
    cta: { label: text(p.cta?.label), link: text(p.cta?.link) },
  }),
};

const required = {
  site: ['name', 'fullName', 'phone', 'logo'],
  branches: ['slug', 'name'],
  programs: ['slug', 'name', 'photo'],
  jobs: ['slug', 'title'],
  testimonials: ['quote', 'name'],
  posts: ['slug', 'title'],
};

function check(kind, item, label) {
  for (const key of required[kind] ?? []) {
    if (!text(item[key]).trim()) throw new Error(`${label} is missing "${key}". Fill it in on the admin panel and publish again.`);
  }
  if (kind === 'branches' && !/^[a-z0-9-]+$/.test(item.slug)) throw new Error(`Branch "${item.name}" has an invalid web address.`);
  if (kind === 'posts' && !/^[a-z0-9-]+$/.test(item.slug)) throw new Error(`Blog post "${item.title}" has an invalid web address.`);
}

/**
 * Content fields added to the site after Firestore was seeded (such as a new page section) aren't in
 * Firestore yet. Build them from the repository's copy, and with --add-missing also store them in
 * Firestore so they appear in the admin panel. Fields an editor emptied are left alone.
 */
async function withNewFields(db, name, data) {
  const repo = readJson(name);
  const missing = Object.keys(repo).filter((key) => !(key in data));
  if (!missing.length) return data;
  const added = Object.fromEntries(missing.map((key) => [key, repo[key]]));
  if (args.has('--add-missing')) {
    await db.doc(`content/${name}`).set(added, { merge: true });
    console.log(`Added new content to Firestore (content/${name}): ${missing.join(', ')}`);
  } else {
    console.log(`Firestore content/${name} has no ${missing.join(', ')} yet; using the repository's copy.`);
  }
  return { ...data, ...added };
}

// ---------------------------------------------------------------- content updates
// content/updates/*.json carry copy changes made in the repository after Firestore was seeded (e.g. a
// rewrite of the page text or corrected branch details), written by scripts/content-update.mjs. Each change
// names a document, a field (dotted for nested ones) and its old and new value. A field is only updated
// while Firestore still holds the old value, so anything an editor changed in the admin panel is kept.
// Previews apply updates in memory only; deploys from main (--add-missing) also save them to Firestore and
// record each update in meta/contentUpdates so it is applied once.
//
// A change can also add a new item to a collection: { doc: "posts/<slug>", add: { …the whole item } }. It is added
// only while no item has that id, so a post written in the repository (as a hidden draft) reaches the admin panel
// once, and deleting it there later is final. Its photos are copied to Cloud Storage like any other.
// With `request: "<id>"` beside `add`, the post answers an "Ask for a draft" request from the admin panel
// (blogRequests/<id>), which is marked ready once the post is saved.

const PHOTO = /\.(jpe?g|png|webp|gif|avif)$/i;
const canonical = (v) =>
  Array.isArray(v)
    ? v.map(canonical)
    : v && typeof v === 'object'
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonical(v[k])]))
      : v;
const same = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
/** Like `same`, but a photo counts as unchanged whether it is a repo path or its Storage copy ("site/…"). */
const unstored = (v) =>
  typeof v === 'string' && v.startsWith('site/') && PHOTO.test(v)
    ? v.slice('site/'.length)
    : Array.isArray(v)
      ? v.map(unstored)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unstored(x)]))
        : v;
const samePhotos = (a, b) => same(unstored(a), unstored(b));
/**
 * Fields stored in more than one shape, compared as the site reads them: an update made from the
 * repository's copy (founders with every field) must still find the live value it was made from (names, or
 * founders saved by the admin panel without their empty fields).
 */
const comparable = { 'content/site founders': (v) => (Array.isArray(v) ? founders(v) : v) };
const getPath = (obj, dotted) => dotted.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
function setPath(obj, dotted, value) {
  const keys = dotted.split('.');
  const last = keys.pop();
  let o = obj;
  for (const k of keys) o = o[k] && typeof o[k] === 'object' ? o[k] : (o[k] = {});
  o[last] = value;
}

/** Replaces every repo photo path inside a value (however deeply nested) with what `store` returns. */
async function withStoredPhotos(value, store) {
  if (typeof value === 'string') {
    return PHOTO.test(value) && !value.startsWith('site/') && fs.existsSync(path.join(assetsDir, value)) ? store(value) : value;
  }
  if (Array.isArray(value)) return Promise.all(value.map((v) => withStoredPhotos(v, store)));
  if (value && typeof value === 'object') {
    return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k, v]) => [k, await withStoredPhotos(v, store)])));
  }
  return value;
}

class ContentUpdates {
  constructor(list, applied) {
    this.pending = list.filter((u) => !applied[u.id]);
    /** @type {Map<string, Record<string, unknown>>} document path -> fields to save */
    this.writes = new Map();
    /** @type {Map<string, Record<string, unknown>>} document path -> new item to create */
    this.creates = new Map();
    /** @type {Map<string, string>} new item's document path -> the "Ask for a draft" request it answers */
    this.requests = new Map();
    this.report = Object.fromEntries(this.pending.map((u) => [u.id, { changed: 0, added: 0, current: 0, kept: [], seen: new Set() }]));
  }

  /** The content updates in content/updates/, oldest first. */
  static files() {
    return fs.existsSync(updatesDir)
      ? fs
          .readdirSync(updatesDir)
          .filter((f) => f.endsWith('.json'))
          .sort()
          .map((f) => JSON.parse(fs.readFileSync(path.join(updatesDir, f), 'utf8')))
      : [];
  }

  static async load(db) {
    const list = ContentUpdates.files();
    const applied = list.length ? ((await db.doc('meta/contentUpdates').get()).data()?.applied ?? {}) : {};
    return new ContentUpdates(list, applied);
  }

  /** Applies the pending changes for one document to its data (in place). */
  apply(docPath, data) {
    for (const update of this.pending) {
      const report = this.report[update.id];
      update.changes.forEach((change, i) => {
        if (change.doc !== docPath) return;
        report.seen.add(i);
        // A new item that is already there (added by an earlier deploy, or made in the admin panel).
        if (change.add) return void (report.current += 1);
        const as = comparable[`${docPath} ${change.field}`] ?? ((v) => v);
        const now = as(getPath(data, change.field) ?? null);
        if (samePhotos(now, as(change.to))) report.current += 1;
        else if (samePhotos(now, as(change.from))) {
          setPath(data, change.field, change.to);
          const fields = this.writes.get(docPath) ?? {};
          fields[change.field] = change.to;
          this.writes.set(docPath, fields);
          report.changed += 1;
        } else report.kept.push(`${docPath} ${change.field}`);
      });
    }
    return data;
  }

  /**
   * The new items the pending updates add to a collection that has none with their id yet, numbered after the
   * items it has (`order`).
   */
  additions(collection, docs) {
    const ids = new Set(docs.map((d) => d.id));
    let order = Math.max(-1, ...docs.map((d) => Number(d.order) || 0));
    const out = [];
    for (const update of this.pending) {
      update.changes.forEach((change, i) => {
        const [name, id, ...rest] = String(change.doc).split('/');
        if (!change.add || name !== collection || !id || rest.length || ids.has(id)) return;
        this.report[update.id].seen.add(i);
        this.report[update.id].added += 1;
        ids.add(id);
        const item = { ...structuredClone(change.add), order: (order += 1) };
        // A post from the repository always starts as a hidden draft, whatever its file says: only an admin
        // publishes it (the admin panel, or the review email's button).
        if (collection === 'posts') item.hidden = true;
        this.creates.set(change.doc, item);
        if (typeof change.request === 'string' && /^[A-Za-z0-9]{16,32}$/.test(change.request)) this.requests.set(change.doc, change.request);
        out.push({ id, ...item });
      });
    }
    return out;
  }

  /**
   * Logs what happened and, when `save` is set, writes the changes and marks the updates as applied.
   * Photos in the new values (repo paths such as "facilities/fire-safe.jpg") are first copied to
   * Cloud Storage, so the admin panel can show and replace them, just as seeding does.
   */
  async finish(db, save, bucket) {
    for (const update of this.pending) {
      const r = this.report[update.id];
      const missing = update.changes.filter((_, i) => !r.seen.has(i)).map((c) => c.doc);
      console.log(
        `Content update ${update.id}: ${r.changed} field(s) ${save ? 'updated' : 'updated for this preview only'}` +
          `${r.added ? `, ${r.added} new item(s) ${save ? 'added' : 'added for this preview only'}` : ''}` +
          `${r.current ? `, ${r.current} already up to date` : ''}` +
          `${r.kept.length ? `, ${r.kept.length} kept as edited in the admin panel (${r.kept.join('; ')})` : ''}` +
          `${missing.length ? `, ${missing.length} skipped because the item no longer exists (${[...new Set(missing)].join(', ')})` : ''}.`,
      );
    }
    if (!save || !this.pending.length) return;
    for (const [docPath, fields] of this.writes) {
      for (const [field, value] of Object.entries(fields)) fields[field] = await withStoredPhotos(value, (p) => uploadPhoto(bucket, p));
      await db.doc(docPath).update(fields);
    }
    for (const [docPath, item] of this.creates) {
      const [name] = docPath.split('/');
      const data = await mapImages(name, item, (p) => uploadPhoto(bucket, p));
      // A hidden post from the repository asks for review: the admins get an email with a link to publish it
      // (announceDraft in functions/index.js).
      if (name === 'posts' && data.hidden === true) data.reviewRequested = true;
      // create() refuses an id that appeared since the pull, so nothing made in the admin panel is overwritten.
      await db.doc(docPath).create(data);
      // The admin panel's "Ask for a draft" list shows the request as ready, with links to the draft.
      const request = this.requests.get(docPath);
      if (request) {
        await db
          .doc(`blogRequests/${request}`)
          .update({ status: 'ready', slug: docPath.split('/')[1], previewKey: data.previewKey ?? '', readyAt: FieldValue.serverTimestamp() })
          .catch((e) => console.warn(`Could not mark draft request ${request} as ready (${e.message}).`));
      }
    }
    const applied = Object.fromEntries(
      this.pending.map((u) => [u.id, { appliedAt: FieldValue.serverTimestamp(), changed: this.report[u.id].changed, kept: this.report[u.id].kept }]),
    );
    await db.doc('meta/contentUpdates').set({ applied }, { merge: true });
  }
}

/**
 * A short Google Maps share link (maps.app.goo.gl/…) carries no pin, so it is opened into the full link it stands
 * for, which does (src/data/maps.ts reads it). Only the copy the site is built from changes; if Google can't be
 * reached the short link is kept, and the page's map falls back to the centre's address.
 */
async function openShortMapLink(field) {
  let link = String(field ?? '').trim();
  if (!/^https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(link)) return field;
  try {
    for (let hop = 0; hop < 5 && /goo\.gl/i.test(new URL(link).host + new URL(link).pathname); hop++) {
      const res = await fetch(link, { redirect: 'manual', signal: AbortSignal.timeout(10000) });
      const next = res.headers.get('location');
      if (!next) break;
      link = new URL(next, link).href;
    }
    if (/goo\.gl/i.test(new URL(link).host)) throw new Error('still a short link');
    console.log(`Opened the short Google Maps link ${field} as ${link.slice(0, 80)}…`);
    return link;
  } catch (e) {
    console.warn(`Could not open the Google Maps link ${field} (${e.message}); keeping it as it is.`);
    return field;
  }
}

async function pull(db, bucket) {
  const download = async (storagePath) => {
    if (!storagePath) return '';
    if (!storagePath.startsWith('site/')) return storagePath; // already a repo path
    const relative = storagePath.slice('site/'.length);
    const file = bucket.file(storagePath);
    const [meta] = await file.getMetadata();
    const local = path.join(assetsDir, relative);
    if (fs.existsSync(local) && md5(local) === meta.md5Hash) return relative;
    const dest = path.join(cmsDir, relative);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await file.download({ destination: dest });
    return `cms/${relative}`;
  };

  fs.rmSync(cmsDir, { recursive: true, force: true });
  const out = {};
  const updates = await ContentUpdates.load(db);
  const seeded = new Set((await db.doc('meta/content').get()).data()?.seededCollections ?? FIRST_COLLECTIONS);

  for (const name of SINGLETONS) {
    const snap = await db.doc(`content/${name}`).get();
    if (!snap.exists) throw new Error(`Firestore has no content/${name}. Run with --seed-if-empty first.`);
    const data = normalize[name](updates.apply(`content/${name}`, await withNewFields(db, name, snap.data())));
    check(name, data, name === 'site' ? 'Site settings' : 'Page sections');
    out[name] = await mapImages(name, data, download);
  }
  for (const name of COLLECTIONS) {
    let snap = await db.collection(name).get();
    let docs;
    if (snap.empty && !seeded.has(name)) {
      // A collection added to the site after Firestore was seeded (the blog): start it from the
      // repository's copy. Deploys from main store it in Firestore; previews only build from it.
      if (args.has('--add-missing')) {
        await seedCollection(db, bucket, name);
        snap = await db.collection(name).get();
      } else {
        console.log(`Firestore has no ${name} yet; using the repository's copy.`);
        docs = readJson(name).map((item, order) => ({ id: item.slug, ...item, order }));
      }
    }
    docs ??= snap.docs.map((d) => ({ id: d.id, ...updates.apply(`${name}/${d.id}`, d.data()) }));
    docs.push(...updates.additions(name, docs));
    docs = docs
      // Hidden blog posts are kept as drafts: they are built only at their private preview address.
      .filter((d) => d.hidden !== true || name === 'posts')
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    out[name] = [];
    for (const doc of docs) {
      const { id, order, hidden, updatedAt, reviewRequested, ...rest } = doc;
      const item = normalize[name](name === 'testimonials' ? rest : { ...rest, slug: rest.slug || id });
      if (name === 'posts' && hidden === true) item.hidden = true;
      check(name, item, `${name.replace(/s$/, '')} "${item.name ?? item.title ?? id}"`);
      if (name === 'branches') item.mapQuery = await openShortMapLink(item.mapQuery);
      out[name].push(await mapImages(name, item, download));
    }
  }

  for (const [name, data] of Object.entries(out)) writeJson(name, data);
  await updates.finish(db, args.has('--add-missing'), bucket);
  const downloaded = fs.existsSync(cmsDir) ? fs.readdirSync(cmsDir, { recursive: true }).filter((f) => /\.\w+$/.test(f)).length : 0;
  console.log(
    `Pulled content from Firestore: ${out.branches.length} branches, ${out.programs.length} programs, ${out.jobs.length} jobs, ${out.testimonials.length} testimonials, ${out.posts.filter((p) => !p.hidden).length} blog posts (+${out.posts.filter((p) => p.hidden).length} drafts); ${downloaded} new photos downloaded.`,
  );
}

async function ensureAdmins(db) {
  const emails = (process.env.ADMIN_EMAILS ?? '')
    .split(/[,\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  for (const email of emails) {
    const ref = db.doc(`admins/${email}`);
    if (!(await ref.get()).exists) {
      await ref.set({ email, addedBy: 'ADMIN_EMAILS', addedAt: FieldValue.serverTimestamp() });
      console.log(`Added admin ${email}`);
    }
  }
}

if (!hasCredentials()) {
  console.log('No Firebase credentials found; building from the content already in the repository.');
  process.exit(0);
}

const { db, bucket } = connect();
await ensureAdmins(db);
if (args.has('--seed')) {
  await seed(db, bucket);
} else {
  const empty = !(await db.doc('content/site').get()).exists;
  if (empty && args.has('--seed-if-empty')) {
    await seed(db, bucket);
  } else if (empty) {
    // e.g. a pull-request preview before the first deploy to main has filled Firestore.
    console.log('Firestore has no content yet; building from the content already in the repository.');
    process.exit(0);
  }
  await pull(db, bucket);
}
