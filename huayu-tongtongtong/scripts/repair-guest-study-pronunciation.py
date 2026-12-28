#!/usr/bin/env python3
"""Publish exact Azure zh-TW pronunciation references for the already-public lesson.

Caches are explicitly provided by the operator; no API calls, credentials, or
paths are written into the public manifest. Every declared clip's source text,
voice, provider, rate, size, SHA256 and file format must match. A missing
record never becomes an audio reference. Re-running is safe and idempotent.
"""
import argparse
import hashlib
import json
import pathlib
import re
import shutil
import uuid

ROOT = pathlib.Path(__file__).resolve().parents[1] / 'data' / 'guest-b1'
LESSON = ROOT / 'lesson.json'
EXPECTED = {'voice': 'female', 'voiceName': 'zh-TW-HsiaoChenNeural', 'rate': '-5%', 'provider': 'azure'}
ALLOWED = re.compile(r'^[0-9a-f]{24}\.mp3$')

def require(condition, message):
    if not condition:
        raise ValueError(message)

def digest(data):
    return hashlib.sha256(data).hexdigest()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=pathlib.Path, action='append', default=[], help='Explicitly selected Azure progress.json from approved synthesis, not credentials.')
    parser.add_argument('--requests', type=pathlib.Path, help='Write public exact-text missing-clip requests (no API call).')
    parser.add_argument('--apply', action='store_true', help='Copy validated clips and update public lesson pronunciation map.')
    args = parser.parse_args()
    lesson = json.loads(LESSON.read_text())
    texts = list(dict.fromkeys([v['w'] for v in lesson['reader']['vocab']] + [x for g in lesson['reader']['learningPlan'] for x in g['examples']]))
    require(all(isinstance(t,str) and t.strip() == t and 0 < len(t) <= 1000 for t in texts), 'Invalid public text')
    old = {r['text']:r for r in lesson['reader'].get('pronunciation', [])}
    ready = {}
    for txt in texts:
        row = old.get(txt)
        if not row:
            continue
        require(all(row.get(k)==v for k,v in EXPECTED.items()), 'Existing pronunciation provider mismatch')
        a = lesson['assets'][row['assetId']]
        data = (ROOT / a['path']).read_bytes()
        require(len(data) == a['bytes'] and digest(data) == a['sha256'] and a['mime']=='audio/mpeg', 'Existing pronunciation media invalid')
        ready[txt] = (row,a,None)
    for cache in args.cache:
        table = json.loads(cache.read_text())['voice']
        for v in table.values():
            txt = v.get('script')
            if txt not in texts or txt in ready or any(v.get(k)!=value for k,value in EXPECTED.items()):
                continue
            name = v.get('path','')
            require(ALLOWED.fullmatch(name), 'Unexpected clip path (expected content-hashed .mp3)')
            source = (cache.parent / name).resolve()
            require(source.parent == cache.parent.resolve() and source.is_file(), 'Clip does not exist inside approved cache')
            blob = source.read_bytes()
            sha = digest(blob)
            require(sha==v.get('sha256') and len(blob)==v.get('bytes') and len(blob)>500, 'Clip hash or size mismatch')
            require(blob.startswith(b'ID3') or (blob[0]==255 and blob[1]&224==224), 'Not an MP3 file')
            asset_id=str(uuid.UUID(v['publicId']))
            asset={'path':'media/'+sha[:24]+'.mp3','mime':'audio/mpeg','sha256':sha,'bytes':len(blob)}
            require(asset_id not in lesson['assets'] or lesson['assets'][asset_id]==asset, 'Existing asset ID collision')
            row={'text':txt,'assetId':asset_id,**EXPECTED}
            ready[txt]=(row,asset,source)
    missing=[{'script':t,'voice':'female'} for t in texts if t not in ready]
    if args.requests:
        args.requests.write_text(json.dumps(missing,ensure_ascii=False,indent=2)+'\n')
    if args.apply:
        for row,asset,source in ready.values():
            to=ROOT / asset['path']
            if source is not None and not to.exists():
                shutil.copyfile(source,to)
            require(to.is_file() and digest(to.read_bytes())==asset['sha256'], 'Destination hash mismatch')
            lesson['assets'][row['assetId']]=asset
        lesson['reader']['pronunciation']=[ready[t][0] for t in texts if t in ready]
        LESSON.write_text(json.dumps(lesson,ensure_ascii=False,indent=2)+'\n')
    print(f'Exact pronunciation clips: {len(ready)}/{len(texts)}, remaining {len(missing)}, {sum(len(x["script"]) for x in missing)} characters')

if __name__=='__main__':
    main()
