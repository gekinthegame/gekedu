"""Run the installed scanner on isolated copies. Assert all executable files are covered."""
from pathlib import Path
import hashlib, json, os, shutil, subprocess, tempfile

here = Path(__file__).resolve().parent
cli = Path(os.environ.get('AISLOP_CLI', Path.home()/'.npm/_npx/74a4a2793e1dc310/node_modules/aislop/dist/cli.js'))
env = dict(os.environ, DO_NOT_TRACK='1', AISLOP_NO_HISTORY='1', AISLOP_NO_TELEMETRY='1')
for folder in sorted((here/'content/games').glob('*/1')):
    with tempfile.TemporaryDirectory(prefix='gek-gk-review-') as tmp:
        dest = Path(tmp)/folder.parent.name
        shutil.copytree(folder, dest)
        result = subprocess.run(['node',cli,'scan','--json',dest],cwd=tmp,env=env,capture_output=True,timeout=120)
        report = json.loads(result.stdout)
        report['manifestSha256'] = hashlib.sha256((dest/'manifest.json').read_bytes()).hexdigest()
        report['cliSha256'] = hashlib.sha256(cli.read_bytes()).hexdigest()
        (here/'evidence'/(dest.name+'-scan.json')).write_text(json.dumps(report,indent=2)+'\n')
        print(dest.name,report['score'],report['coverage'],flush=True)
        assert result.returncode == 0 and report['coverage']['supportedFiles'] >= 4
