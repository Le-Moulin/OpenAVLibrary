"""Read-only comparison against pinned upstream metadata. No upstream code or YAML is executed."""
from pathlib import Path
import json
import re
import subprocess

ROOT=Path(__file__).resolve().parents[1]
REPO='netbox-community/devicetype-library'
def get(path):
    raw=subprocess.check_output(['gh','api','repos/'+REPO+'/'+path],timeout=45)
    return json.loads(raw)

def compare(lock,current):
    changes=[]
    for path in sorted(set(lock['paths'])|set(current)):
        before=lock['paths'].get(path)
        after=current.get(path)
        if before!=after:
            changes.append(dict(path=path,before=before,after=after,
                status='added' if not before else 'removed' if not after else 'modified'))
    return changes

def inspect():
    lock=json.loads((ROOT/'upstream/netbox.json').read_text())
    if lock['repository']!=REPO or not re.fullmatch('[a-f0-9]{40}',lock['revision']):
        raise ValueError('Unexpected upstream')
    revision=get('commits/master')['sha']
    current={}
    for path in ['LICENSE.txt','device-types/Blackmagicdesign','device-types/Netgear/m4250-26g4xf-poep-gsm4230p.yaml']:
        try:
            result=get('contents/'+path+'?ref='+revision)
        except subprocess.CalledProcessError:
            raise RuntimeError('Source unavailable. Keep the existing snapshot and inspect upstream.')
        for record in result if isinstance(result,list) else [result]:
            if record['type']=='file' and (record['path']=='LICENSE.txt' or record['path'].endswith('.yaml')):
                current[record['path']]=record['sha']
    changes=compare(lock,current)
    return dict(repository=REPO,baseline=lock['revision'],checkedRevision=revision,
                licenseReview=any(c['path']=='LICENSE.txt' for c in changes),changes=changes,
                comparison='https://github.com/'+REPO+'/compare/'+lock['revision']+'...'+revision)
if __name__=='__main__':
    print(json.dumps(inspect(),indent=2))
