#!/usr/bin/env python3
"""CL-08 removal checks: take one part of the repair out, and a test must fail.

Run from the working copy: python3 cl08-removals-r2.py . > cl08-removals-r2.log
Each removal is one text replacement in one file. The focused tests are run; the
removal counts as noticed only when the build succeeds and a test fails. The file
is put back after each one, and at the end the control run must pass and every
file must hash as it did at the start.
"""
import hashlib
import os
import subprocess
import sys

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
ENV = dict(os.environ, CARGO_INCREMENTAL="0", CARGO_PROFILE_DEV_DEBUG="0",
           CARGO_PROFILE_TEST_DEBUG="0")
WALK = "crates/core/src/binding/room_walk.rs"
THREAD = "crates/core/src/binding/messaging_binding.rs"
VECTOR = "crates/core/src/vector.rs"
RETRIEVAL = "crates/core/src/retrieval.rs"
STATE = "crates/kernel/src/state.rs"
CORE = ["cargo", "test", "-p", "concierge-core", "--lib", "--", "room_walk", "vector::",
        "retrieval::"]
KERNEL = ["cargo", "test", "-p", "concierge-kernel", "--bins"]

DIGEST_CHECK = (
    "        if sidecar.get(INDEX_DIGEST)?.as_str()? != file_digest(&tvim).ok()? {\n"
    "            return None;\n        }\n")
# What the second freeze did: the digest is compared only when the mapping has one.
DIGEST_IF_NAMED = (
    "        if let Some(named) = sidecar.get(INDEX_DIGEST) {\n"
    "            if named.as_str()? != file_digest(&tvim).ok()? {\n"
    "                return None;\n            }\n        }\n")

REMOVALS = [
    ("room: a remembered message is used though its block is gone", WALK, CORE,
     "        if !blocks.is_kept(&block) {\n            return None;\n        }\n",
     ""),
    ("room: nothing is remembered (every message read anew)", WALK, CORE,
     "        if let Some(known) = kept.get(&cid.0) {\n"
     "            return Some(Arc::clone(known));\n        }\n",
     ""),
    ("room: a message with a bad signature is shown", WALK, CORE,
     "            if message.shown {\n", "            if true {\n"),
    ("room: a link is followed to the block id it names, not through the names", WALK, CORE,
     "            found.unwrap_or_else(|| Cid(entry.to_string()))\n",
     "            let _ = found;\n            Cid(entry.to_string())\n"),
    ("room: muted authors are shown", THREAD, CORE,
     "        out.retain(|(_, env)| !book.is_muted(room, &env.key));\n", ""),
    ("room: a room with no newest message keeps the earlier room's messages", THREAD, CORE,
     "            None => {\n                self.forget_room_walk(room);\n"
     "                Vec::new()\n            }\n",
     "            None => self.room_walk_kept_shown(room),\n"),
    ("index: an index and a mapping with different counts are loaded together", VECTOR, CORE,
     "        if !counts_agree || !ids_agree {\n", "        if !ids_agree {\n"),
    ("index: a mapping whose ids the index does not hold is loaded", VECTOR, CORE,
     "        if !counts_agree || !ids_agree {\n", "        if !counts_agree {\n"),
    ("index: the mapping does not name its index file", VECTOR, CORE,
     "            INDEX_DIGEST: digest,\n", ""),
    ("index: an index file other than the one the mapping names is loaded", VECTOR, CORE,
     DIGEST_CHECK, ""),
    ("index: a mapping that names no index file is loaded (core test)", VECTOR, CORE,
     DIGEST_CHECK, DIGEST_IF_NAMED),
    ("index: a mapping that names no index file is loaded (kernel test)", VECTOR, KERNEL,
     DIGEST_CHECK, DIGEST_IF_NAMED),
    ("index: a long build never saves on the way", RETRIEVAL, CORE,
     "                self.save_snapshot(mem);\n                since_save = 0;\n",
     "                since_save = 0;\n"),
    ("index: a save on the way does not wait for a batch", RETRIEVAL, CORE,
     "            if since_save >= checkpoints.batch && (checkpoints.due)() {\n",
     "            if (checkpoints.due)() {\n"),
    ("index: the kernel never finds a save due during indexing", STATE, KERNEL,
     "                let due = last.elapsed() >= every;\n",
     "                let due = last.elapsed() > every + Duration::from_secs(3600);\n"),
    ("index: the kernel's first build is made in one piece", STATE, KERNEL,
     "                            Librarian::index_all_persistent_saving(&self.mem, embedder, saving)?;\n",
     "                            Librarian::index_all_persistent(&self.mem, embedder)?;\n"
     "                        let _ = saving;\n"),
    ("index: an entry with no vector stays an entry", RETRIEVAL, CORE,
     "        entries.retain(|entry| vectors.contains(&entry.cid));\n", ""),
    ("index: a save that failed is reported as made", RETRIEVAL, KERNEL,
     "        written && std::fs::rename(&tmp, &path).is_ok()\n",
     "        let _ = written && std::fs::rename(&tmp, &path).is_ok();\n        true\n"),
    ("index: a capture of many records never saves on the way", STATE, KERNEL,
     "            .append_records_saving(&self.mem, cids, &mut self.checkpoints());\n",
     "            .append_records(&self.mem, cids);\n"),
    ("index: a record added by capture is not counted as a change", STATE, KERNEL,
     "        guard.unsaved |= added.as_ref().map_or(true, |added| *added > 0);\n"
     "        let added = added?;\n",
     "        let added = added?;\n"),
    ("index: a record indexed by a search is not counted as a change", STATE, KERNEL,
     "                    let added = librarian.reconcile_saving(&self.mem, &mut self.checkpoints());\n"
     "                    guard.unsaved |= added.as_ref().map_or(true, |added| *added > 0);\n",
     "                    let added = librarian.reconcile_saving(&self.mem, &mut self.checkpoints());\n"),
    ("index: an unchanged index is saved again", STATE, KERNEL,
     "        if !guard.unsaved {\n            return false;\n        }\n", ""),
    ("index: a save is not remembered as made", STATE, KERNEL,
     "        guard.unsaved = !saved;\n", ""),
]

# The sixth removal needs a way to show what is remembered; it exists only here.
SHOWN = '''
impl MemCli {
    pub(super) fn room_walk_kept_shown(&self, room: &str) -> Vec<(Cid, MessageEnvelope)> {
        let kept = self.room_walk_kept(room);
        kept.iter()
            .filter(|(_, message)| message.shown)
            .map(|(cid, message)| (Cid(cid.clone()), message.env.clone()))
            .collect()
    }
}
'''


def digest(path):
    with open(os.path.join(ROOT, path), "rb") as handle:
        return hashlib.sha256(handle.read()).hexdigest()


def run(command):
    done = subprocess.run(command, cwd=ROOT, env=ENV, capture_output=True, text=True)
    text = done.stdout + done.stderr
    built = "error: could not compile" not in text and "error[" not in text
    failed = [line for line in text.splitlines() if line.endswith("... FAILED")]
    return done.returncode, built, failed


def main():
    files = sorted({removal[1] for removal in REMOVALS} | {WALK})
    before = {path: digest(path) for path in files}
    noticed = 0
    for what, path, command, old, new in REMOVALS:
        full = os.path.join(ROOT, path)
        with open(full) as handle:
            source = handle.read()
        if source.count(old) != 1:
            print(f"NOT RUN  {what}: the text to remove is there {source.count(old)} times")
            continue
        extra = {}
        try:
            with open(full, "w") as handle:
                handle.write(source.replace(old, new))
            if "room_walk_kept_shown" in new:
                walk = os.path.join(ROOT, WALK)
                with open(walk) as handle:
                    extra[walk] = handle.read()
                marker = "\n#[cfg(test)]\nmod tests {"
                with open(walk, "w") as handle:
                    handle.write(extra[walk].replace(marker, SHOWN + marker, 1))
            code, built, failed = run(command)
        finally:
            with open(full, "w") as handle:
                handle.write(source)
            for other, text in extra.items():
                with open(other, "w") as handle:
                    handle.write(text)
        if built and code != 0 and failed:
            noticed += 1
            print(f"NOTICED  {what}")
            for line in failed:
                print(f"           {line.strip()}")
        elif not built:
            print(f"NO BUILD {what}: the removal does not compile, so it shows nothing")
        else:
            print(f"MISSED   {what}: every test passed")
    print(f"{noticed} of {len(REMOVALS)} removals noticed")
    control = [run(CORE), run(KERNEL)]
    print("control:", "passes" if all(code == 0 for code, _, _ in control) else "FAILS")
    after = {path: digest(path) for path in files}
    print("files put back:", "yes" if after == before else "NO")
    return 0 if noticed == len(REMOVALS) and after == before else 1


if __name__ == "__main__":
    sys.exit(main())
