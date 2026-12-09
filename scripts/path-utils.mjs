import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const snapshotFile = '.kai-source.json';
const activeFile = '.kai-sync-active';
const stagePrefix = '.kai-sync-staging-';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const hashOrNull = bytes => bytes === undefined ? null : hash(bytes);
const isHash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const jsonBytes = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');

export function toPosixPath(p) {
  return p.replaceAll('\\', '/').replace(/^(?:\.\/)+/, '');
}

function isInside(parent, child) {
  const relative = path.relative(parent, child);
  return relative !== '' && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function lstat(file) {
  return fs.lstatSync(file, { throwIfNoEntry: false });
}

// Resolve any existing ancestor, including symlinks, before considering a new target.
function realPath(file) {
  if (lstat(file)) return fs.realpathSync.native(file);
  return path.join(realPath(path.dirname(file)), path.basename(file));
}

export function assertTargetOutsideSource(root, destination) {
  const target = realPath(path.resolve(destination));
  const source = fs.realpathSync.native(root);
  if (path.relative(target, source) === '' || isInside(target, source)) {
    throw new Error('Destination must not contain the source system');
  }
  for (const name of ['components', 'tokens', 'fonts', 'scripts']) {
    const asset = realPath(path.join(source, name));
    if (path.relative(asset, target) === '' || isInside(asset, target) || isInside(target, asset)) {
      throw new Error(`Destination overlaps the source ${name} directory`);
    }
  }
  return target;
}

export function assertSafeRelativePath(root, file) {
  const logical = toPosixPath(file);
  const parts = logical.split('/');
  if (parts.some(part => !part || /[. ]$|[<>:"|?*\x00-\x1f]/.test(part)) ||
      !isInside(root, path.resolve(root, logical))) {
    throw new Error(`Unsafe relative path: ${JSON.stringify(file)}`);
  }
  return logical;
}

export function readRegularFile(root, file) {
  const parts = assertSafeRelativePath(root, file).split('/');
  let current = root;
  for (const [index, part] of parts.entries()) {
    current = path.join(current, part);
    const stat = lstat(current);
    if (!stat) return undefined;
    const isLeaf = index === parts.length - 1;
    if (!(isLeaf ? stat.isFile() : stat.isDirectory())) {
      throw new Error(`Unsafe ${isLeaf ? 'file' : 'parent directory'} at ${parts.slice(0, index + 1).join('/')}`);
    }
  }
  return fs.readFileSync(current);
}

export function getRepository(pkg) {
  const url = pkg.repository?.url;
  if (typeof url !== 'string') return null;
  const remote = /^(?:git\+)?(?:https?|ssh|git):\/\/[^/]/i.test(url) || /^[^@:/\\\s]+@[^:/\\\s]+:[^/\\]/.test(url);
  return remote ? url.replace(/\.git$/, '') : null;
}

function sortedEntries(target, entries) {
  const normalized = new Map();
  for (const [file, value] of entries) {
    const logical = assertSafeRelativePath(target, file);
    const top = logical.split('/')[0].toLowerCase();
    if (top === snapshotFile || top === activeFile || top.startsWith(stagePrefix) || normalized.has(logical)) {
      throw new Error(`Reserved or duplicate managed path: ${file}`);
    }
    normalized.set(logical, value);
  }
  return new Map([...normalized.keys()].sort().map(file => [file, normalized.get(file)]));
}

function assertDistinctPaths(paths) {
  const portable = new Map();
  for (const file of paths) {
    // A case-only or Unicode spelling change can alias a retired file on another filesystem.
    const key = file.normalize('NFC').toLowerCase();
    const existing = portable.get(key);
    if (existing && existing !== file) throw new Error(`Managed path collision: ${existing}, ${file}`);
    portable.set(key, file);
  }
}

function parseSnapshot(target, bytes) {
  if (bytes === undefined) return { files: new Map() };
  const manifest = JSON.parse(bytes);
  const files = sortedEntries(target, Object.entries(manifest.files));
  assertDistinctPaths(files.keys());
  if ([...files.values()].some(value => !isHash(value))) throw new Error('Invalid managed snapshot file hash');
  return { manifest, files };
}

function inspectFile(target, file, issues) {
  try {
    return readRegularFile(target, file);
  } catch (error) {
    issues.push(`${file} (${error.message})`);
    return undefined;
  }
}

function verifyManaged(target, files) {
  const issues = [];
  for (const [file, expected] of files) {
    const issueCount = issues.length;
    const bytes = inspectFile(target, file, issues);
    if (issues.length === issueCount && hashOrNull(bytes) !== expected) issues.push(file);
  }
  if (issues.length) throw new Error(`Managed files changed locally or are missing: ${issues.join(', ')}`);
}

function preflight(target, previous, outputs, { canAdopt, collisionHint }) {
  verifyManaged(target, previous.files);
  assertDistinctPaths([...previous.files.keys(), ...outputs.keys()]);
  const before = new Map(previous.files);
  const collisions = [];
  for (const [file, planned] of outputs) {
    if (before.has(file)) continue;
    const bytes = inspectFile(target, file, collisions);
    before.set(file, hashOrNull(bytes));
    if (!bytes || bytes.equals(planned)) continue;
    try {
      if (previous.manifest || !canAdopt?.(file, bytes)) collisions.push(file);
    } catch (error) {
      collisions.push(`${file} (${error.message})`);
    }
  }
  if (collisions.length) {
    const hint = !previous.manifest && collisionHint ? `. ${collisionHint}` : '';
    throw new Error(`Unmanaged file collisions: ${collisions.join(', ')}${hint}`);
  }
  return before;
}

function verifyStaged(stage, file, expected) {
  if (hashOrNull(readRegularFile(stage, file)) !== expected) throw new Error(`Staged file missing or changed: ${file}`);
}

function stageWrites(stage, outputs, snapshot, journal) {
  for (const [file, bytes] of outputs) {
    const staged = path.join(stage, 'files', file);
    fs.mkdirSync(path.dirname(staged), { recursive: true });
    fs.writeFileSync(staged, bytes);
    verifyStaged(stage, `files/${file}`, snapshot.files[file]);
  }
  fs.writeFileSync(path.join(stage, 'snapshot.json'), jsonBytes(snapshot));
  verifyStaged(stage, 'snapshot.json', journal.next);
  fs.writeFileSync(path.join(stage, 'journal.json'), jsonBytes(journal));
}

function prepareCommit(target, stage, journal, recovering) {
  const tracked = readRegularFile(target, snapshotFile);
  const trackedHash = hashOrNull(tracked);
  if (trackedHash === journal.next) return [];
  if (trackedHash !== journal.previous) throw new Error('Managed snapshot changed locally during sync');

  const staged = readRegularFile(stage, 'snapshot.json');
  if (hashOrNull(staged) !== journal.next) throw new Error('Staged snapshot missing or changed');
  const { files } = parseSnapshot(target, staged);
  const previous = parseSnapshot(target, tracked).files;
  const before = sortedEntries(target, Object.entries(journal.before));
  const paths = [...new Set([...files.keys(), ...previous.keys()])].sort();
  assertDistinctPaths(paths);
  if (before.size !== paths.length || paths.some(file => !before.has(file) ||
    (previous.has(file) ? before.get(file) !== previous.get(file) : before.get(file) !== null && !isHash(before.get(file))))) {
    throw new Error('Invalid staged sync journal');
  }

  const changes = [];
  const issues = [];
  for (const file of paths) {
    const initial = before.get(file);
    const planned = files.get(file) ?? null;
    const issueCount = issues.length;
    const current = hashOrNull(inspectFile(target, file, issues));
    if (issues.length !== issueCount) continue;
    if (current !== initial && !(recovering && current === planned)) {
      issues.push(file);
    } else if (current !== planned) {
      if (planned !== null) verifyStaged(stage, `files/${file}`, planned);
      changes.push({ file, current, planned });
    }
  }
  if (issues.length) throw new Error(`Files changed locally during sync: ${issues.join(', ')}`);
  return changes;
}

function commit(target, stage, journal, changes) {
  // Apply writes before retirements. The snapshot remains the final atomic rename.
  for (const { file, current, planned } of changes.filter(change => change.planned !== null)) {
    const destination = path.join(target, file);
    if (hashOrNull(readRegularFile(target, file)) !== current) throw new Error(`File changed locally during sync: ${file}`);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    const staged = path.join(stage, 'files', file);
    if (current === null) fs.linkSync(staged, destination); // An unmanaged file may have appeared since preflight.
    else fs.renameSync(staged, destination);
  }
  for (const { file, current } of changes.filter(change => change.planned === null)) {
    if (hashOrNull(readRegularFile(target, file)) !== current) throw new Error(`File changed locally during sync: ${file}`);
    fs.unlinkSync(path.join(target, file));
  }
  const tracking = hashOrNull(readRegularFile(target, snapshotFile));
  if (tracking === journal.next) return;
  if (tracking !== journal.previous) throw new Error('Managed snapshot changed locally during sync');
  fs.renameSync(path.join(stage, 'snapshot.json'), path.join(target, snapshotFile));
}

function releaseStage(target, stage) {
  fs.unlinkSync(path.join(target, activeFile));
  fs.rmSync(stage, { recursive: true, force: true });
}

function isRunning(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) throw new Error('Invalid staged sync owner');
  if (pid === process.pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    if (error.code === 'ESRCH') return false;
    if (error.code === 'EPERM') return true;
    throw error;
  }
}

function claimRecovery(stage, initialPid) {
  // Numbered claims let another process continue if a recovery itself is interrupted.
  const last = Math.max(0, ...fs.readdirSync(stage).flatMap(name => {
    const match = /^owner-([1-9]\d*)$/.exec(name);
    return match ? [Number(match[1])] : [];
  }));
  const owner = last ? Number(readRegularFile(stage, `owner-${last}`)) : initialPid;
  if (isRunning(owner)) throw new Error('A KAI sync is already in progress for this destination');
  const claim = path.join(stage, `claim-${process.pid}`);
  fs.writeFileSync(claim, String(process.pid), { flag: 'wx' });
  try {
    fs.linkSync(claim, path.join(stage, `owner-${last + 1}`));
  } finally {
    fs.unlinkSync(claim);
  }
}

function recover(target) {
  const active = readRegularFile(target, activeFile);
  if (!active) return;
  const journal = JSON.parse(active);
  if (typeof journal.stage !== 'string' || !/^\.kai-sync-staging-[a-zA-Z0-9]+$/.test(journal.stage) ||
      !isHash(journal.next) || !(journal.previous === null || isHash(journal.previous)) ||
      !readRegularFile(target, `${journal.stage}/journal.json`)?.equals(active)) {
    throw new Error('Invalid active KAI sync journal');
  }
  const stage = path.join(target, journal.stage);
  claimRecovery(stage, journal.pid);
  if (!readRegularFile(target, activeFile)?.equals(active)) return;
  const changes = prepareCommit(target, stage, journal, true);
  commit(target, stage, journal, changes);
  releaseStage(target, stage);
}

export function syncManagedFiles({ target, outputs, identity, check, canAdopt, collisionHint }) {
  outputs = sortedEntries(target, outputs);
  assertDistinctPaths(outputs.keys());
  const entries = [...outputs].map(([file, bytes]) => [file, hash(bytes)]);
  const snapshot = { format: 2, ...identity, sourceHash: hash(JSON.stringify(entries)), files: Object.fromEntries(entries) };

  if (!check) recover(target);
  const tracking = readRegularFile(target, snapshotFile);
  const previous = parseSnapshot(target, tracking);
  if (check) {
    verifyManaged(target, previous.files);
    if (!previous.manifest || JSON.stringify([...previous.files]) !== JSON.stringify(entries)) {
      throw new Error('Snapshot content differs from source; run sync to update');
    }
    if (previous.manifest.format !== 2 || ['package', 'version', 'consumptionMode'].some(key => previous.manifest[key] !== snapshot[key])) {
      throw new Error('snapshot metadata/format migration needed; run sync to upgrade');
    }
    return;
  }

  const before = preflight(target, previous, outputs, { canAdopt, collisionHint });
  const next = hash(jsonBytes(snapshot));
  const previousHash = hashOrNull(tracking);
  if (next === previousHash) return;
  fs.mkdirSync(target, { recursive: true });
  const stage = fs.mkdtempSync(path.join(target, stagePrefix));
  const journal = { stage: path.basename(stage), pid: process.pid, previous: previousHash, next, before: Object.fromEntries(before) };
  let active = false;
  let committing = false;
  try {
    stageWrites(stage, outputs, snapshot, journal);
    // Publish a complete journal atomically and acquire exclusive ownership of the target.
    fs.linkSync(path.join(stage, 'journal.json'), path.join(target, activeFile));
    active = true;
    const changes = prepareCommit(target, stage, journal, false);
    committing = true;
    commit(target, stage, journal, changes);
    committing = false;
  } finally {
    if (!committing) {
      if (active) releaseStage(target, stage);
      else fs.rmSync(stage, { recursive: true, force: true });
    }
  }
}
