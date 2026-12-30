import path from 'node:path';

// Both commands must read the same inputs and enforce the same audio gates.
export function lessonArguments(argv = process.argv) {
  const args = argv.slice(2);
  const options = {};
  const paths = { '--bundle': 'bundle', '--baseline': 'baseline', '--voice-pack': 'voicePack' };
  const flags = { '--draft-unheard': 'draftUnheard', '--release': 'release' };
  let dir;
  function usage() {
    console.error(`Use: node tools/${path.basename(argv[1])} <lesson folder> [--bundle <game bundle folder>] [--baseline <Format 1 folder>] [--draft-unheard | --release] [--voice-pack <folder>]`);
    process.exit(2);
  }
  while (args.length) {
    const arg = args.shift();
    if (Object.hasOwn(paths, arg)) {
      if (!args[0] || args[0].startsWith('--') || options[paths[arg]]) usage();
      options[paths[arg]] = path.resolve(args.shift());
    } else if (Object.hasOwn(flags, arg)) {
      if (options.draftUnheard || options.release) usage();
      options[flags[arg]] = true;
    } else if (dir || !arg || arg.startsWith('--')) usage();
    else dir = path.resolve(arg);
  }
  if (!dir) usage();
  return { dir, options };
}
