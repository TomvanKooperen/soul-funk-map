"""Match a Discogs collection export to the artists on the map.

Usage (from the project folder):
    python scripts/build_collection.py [path/to/discogs-export.csv]

Reads data/artists.json and the Discogs CSV (default: data/raw/discogs-collection.csv)
and writes data/collection.json with only the records by artists on the map.
"""
import sys
CSV = sys.argv[1] if len(sys.argv) > 1 else 'data/raw/discogs-collection.csv'
import pandas as pd,re,json,unicodedata
df=pd.read_csv(CSV,dtype=str).fillna('')
arts=json.load(open('data/artists.json',encoding='utf-8'))['rows']
def norm(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    s=re.sub(r'\(\d+\)','',s)
    s=s.replace('&',' and ').replace('"','').replace("'",'')
    s=re.sub(r'\bthe\b','',s)
    s=re.sub(r'[^a-z0-9]+',' ',s).strip()
    return s
alias={
 'Bobby "Blue" Bland':['bobby bland','bobby blue bland'],
 'Smokey Robinson & the Miracles':['smokey robinson and miracles','miracles'],
 'Gladys Knight & the Pips':['gladys knight and pips','gladys knight'],
 'Booker T. & the M.G.\'s':['booker t and mgs','booker t and m g s','booker t mgs'],
 'The J.B.\'s':['jbs','j b s','fred wesley and jbs','fred wesley and j b s'],
 'Charles Wright & the Watts 103rd Street Rhythm Band':['charles wright and watts 103rd street rhythm band','watts 103rd street rhythm band','charles wright'],
 'Jr. Walker & the All Stars':['jr walker and all stars','junior walker and all stars','jr walker'],
 'Rufus & Chaka Khan':['rufus and chaka khan','rufus','rufus featuring chaka khan'],  # not Chaka Khan solo
 'Evelyn "Champagne" King':['evelyn champagne king','evelyn king'],
 'Sharon Jones & the Dap-Kings':['sharon jones and dap kings'],
 'Martha & the Vandellas':['martha and vandellas','martha reeves and vandellas'],
 'Harold Melvin & the Blue Notes':['harold melvin and blue notes'],
 'Sly & the Family Stone':['sly and family stone'],
 'Peaches & Herb':['peaches and herb'],
 'McFadden & Whitehead':['mcfadden and whitehead'],
 'Sam & Dave':['sam and dave'],
 'Smokey Robinson':['smokey robinson'],
 'The James Hunter Six':['james hunter six','james hunter'],
 'Lee Fields & the Expressions':['lee fields and expressions'],
 'Saun & Starr':['saun and starr'],
 'The 5th Dimension':['5th dimension','fifth dimension'],
 'Commodores':['commodores'],
 'Esther Phillips':['esther phillips','little esther phillips'],
}
keys={}
for a in arts:
    n=a['artist']
    for k in [norm(n)]+alias.get(n,[]): keys[k]=n
def find(artist):
    parts=[artist]+re.split(r'\s*(?:,|/| & | And | Featuring | feat\. | Feat\. | With | Vs\.? )\s*',artist)
    out=[]
    full=norm(artist)
    if full in keys: return [keys[full]]
    for p in parts:
        k=norm(p)
        if k in keys and keys[k] not in out: out.append(keys[k])
    return out
rows=[]
seen=set()
for i,r in df.iterrows():
    m=find(r['Artist'])
    for a in m:
        # The same release listed twice in Discogs counts once.
        if (a,r['release_id']) in seen: continue
        seen.add((a,r['release_id']))
        rows.append(dict(artist=a,disc_artist=r['Artist'],title=r['Title'],label=r['Label'],format=r['Format'],released=r['Released'],folder=r['CollectionFolder'],added=r['Date Added'][:10],release_id=r['release_id'],catno=r['Catalog#'],media=r['Collection Media Condition'],sleeve=r['Collection Sleeve Condition'],notes=r['Collection Notes'],rating=r['Rating']))
m=pd.DataFrame(rows)
print(len(m), m.artist.nunique())
print(m.artist.value_counts().to_string())
print('Not in collection:', sorted(set(a['artist'] for a in arts)-set(m.artist)))

# ---- shape the matched rows ----
def kind(f):
    f=f or ''
    if f[:4] in ('2xLP','3xLP'): return f[:4]
    if 'LP' in f.split(',')[0]: return 'LP'
    if f.startswith('7"'): return '7"'
    if f.startswith('12"'): return '12"'
    return f.split(',')[0].strip()
def dedupe_label(l):
    out=[]
    for p in [x.strip() for x in l.split(',')]:
        p=re.sub(r'\s*\(\d+\)$','',p)
        if p and p not in out: out.append(p)
    return ', '.join(out)
rows=[]
for i,r in m.reset_index(drop=True).iterrows():
    f=r['format']; parts=[p.strip() for p in f.split(',')]
    y=int(r['released']) if str(r['released']).isdigit() and int(r['released'])>0 else None
    rows.append({
      'rid': f"R{i+1:03d}",
      'artist': r['artist'],
      'credited': r['disc_artist'],
      'title': r['title'],
      'year': y,
      'label': dedupe_label(r['label']),
      'kind': kind(f),
      'reissue': 'yes' if any(p in ('RE','RP','RM','Unofficial') for p in parts) else 'no',
      'format': f,
      'folder': r['folder'],
      'added': r['added'],
      'discogs_id': str(r['release_id']),
      'notes': r['notes'],
    })
rows.sort(key=lambda x:(x['artist'],x['year'] or 0))
json.dump({'rows':rows},open('data/collection.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
print(len(rows)); import collections; print(collections.Counter(r['kind'] for r in rows)); print(sum(r['reissue']=='yes' for r in rows))
