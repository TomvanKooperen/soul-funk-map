"""Admin server for the Soul & funk map. Runs only on your own computer.

Start it from the project folder:
    python admin/server.py

Then open http://127.0.0.1:8000/admin/ to add and edit artists and links,
or http://127.0.0.1:8000/ for the site itself. Stop it with Ctrl+C.

It saves data/artists.json and data/links.json, and afterwards runs
scripts/build_collection.py so your records are matched to the new artists.
"""
import datetime
import json
import re
import subprocess
import sys
import unicodedata
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
HOSTS = {f'127.0.0.1:{PORT}', f'localhost:{PORT}'}
MBID = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')


class Problem(Exception):
    """A change that can't be saved; the message is shown on the admin page."""


def read_rows(name):
    return json.loads((DATA / f'{name}.json').read_text(encoding='utf-8'))['rows']


def write_rows(name, rows):
    # Same layout as before, so git only shows the lines that really changed.
    text = json.dumps({'rows': rows}, ensure_ascii=False, indent=0)
    (DATA / f'{name}.json').write_text(text, encoding='utf-8', newline='\n')


def plain(name):
    """'The J.B.'s' and 'J.B.'s' become the same text."""
    name = unicodedata.normalize('NFKD', name).encode('ascii', 'ignore').decode().lower()
    name = re.sub(r"['\"’.]", '', name.replace('&', ' and '))
    name = re.sub(r'\bthe\b', ' ', re.sub(r'[^a-z0-9]+', ' ', name))
    return ' '.join(name.split())


def my_list():
    """The names in data/original-list.txt. The first line is its title."""
    path = DATA / 'original-list.txt'
    if not path.exists():
        return []
    lines = [line.strip() for line in path.read_text(encoding='utf-8').splitlines()[1:]]
    return [line for line in lines if line and not line.startswith('#')]


def year(value, what):
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise Problem(f'{what} must be a year.') from None
    if not 1900 <= number <= datetime.date.today().year:
        raise Problem(f'{what} must be between 1900 and this year.')
    return number


def clean_artist(given, others):
    name = ' '.join(str(given.get('artist', '')).split())
    if not name:
        raise Problem('The artist needs a name.')
    if plain(name) in {plain(o) for o in others}:
        raise Problem(f'{name} is already on the map.')
    start = year(given.get('from'), 'The first year')
    active = given.get('to') == 'now'
    end = datetime.date.today().year if active else year(given.get('to'), 'The last year')
    if end < start:
        raise Problem('The last year is before the first year.')
    scenes = [' '.join(str(s).split()) for s in given.get('scenes', [])]
    scenes = list(dict.fromkeys(s for s in scenes if s))
    if not scenes:
        raise Problem('Choose at least one scene or label.')
    if any(';' in s for s in scenes):
        raise Problem('A scene name can\'t contain ";".')
    songs = [' '.join(str(s).split()) for s in given.get('songs', [])]
    songs = [s for s in songs if s]
    if any('·' in s for s in songs):
        raise Problem('A song title can\'t contain "·".')
    row = {'artist': name, 'from': start, 'to': 'now' if active else str(end), 'end_year': end,
           'active': 'yes' if active else 'no', 'scenes': '; '.join(scenes), 'songs': ' · '.join(songs)}
    mbid = str(given.get('mbid') or '').strip().lower()
    if mbid:
        if not MBID.match(mbid):
            raise Problem('That MusicBrainz ID doesn\'t look right.')
        row['mbid'] = mbid
    return row


def clean_links(name, given, names):
    links = []
    for link in given:
        other = str(link.get('other', '')).strip()
        kind = ' '.join(str(link.get('kind', '')).split())
        detail = ' '.join(str(link.get('detail', '')).split())
        if other not in names or other == name:
            raise Problem(f'Link to "{other}": choose another artist on the map.')
        if not kind:
            raise Problem(f'Link to {other}: say what kind of link it is.')
        ends = (name, other) if link.get('outgoing', True) else (other, name)
        links.append({'from': ends[0], 'to': ends[1], 'kind': kind, 'detail': detail})
    return links


def number_links(links):
    return [{'id': f'L{i + 1:02d}', **{k: link[k] for k in ('from', 'to', 'kind', 'detail')}}
            for i, link in enumerate(links)]


def keep_years_current(artists):
    """Active artists run to this year, so the timeline is right next year too."""
    this_year = datetime.date.today().year
    for artist in artists:
        if artist['active'] == 'yes':
            artist['end_year'] = this_year


def rebuild_collection():
    if not (DATA / 'raw' / 'discogs-collection.csv').exists():
        return 'Your records were not matched again: data/raw/discogs-collection.csv is missing.'
    done = subprocess.run([sys.executable, 'scripts/build_collection.py'], cwd=ROOT,
                          capture_output=True, text=True, encoding='utf-8', errors='replace')
    if done.returncode:
        raise Problem('Saved, but matching your records failed:\n' + done.stderr.strip()[-600:])
    count = len(read_rows('collection'))
    return f'Your records were matched again: {count} records by artists on the map.'


def save_artist(body):
    artists, links = read_rows('artists'), read_rows('links')
    old = body.get('original')  # None for a new artist
    if old is not None and old not in {a['artist'] for a in artists}:
        raise Problem(f'{old} is no longer on the map. Reload the page.')
    others = [a['artist'] for a in artists if a['artist'] != old]
    row = clean_artist(body.get('artist', {}), others)
    name = row['artist']
    new_links = clean_links(name, body.get('links', []), set(others))

    if old is None:
        artists.append(row)
    else:
        artists[[a['artist'] for a in artists].index(old)] = row
    # This artist's links are replaced; the others stay in their place.
    kept = [l for l in links if old is None or old not in (l['from'], l['to'])]
    keep_years_current(artists)
    write_rows('artists', artists)
    write_rows('links', number_links(kept + new_links))
    return f'Saved {name}. ' + rebuild_collection()


def delete_artist(body):
    name = body.get('name')
    artists, links = read_rows('artists'), read_rows('links')
    if name not in {a['artist'] for a in artists}:
        raise Problem(f'{name} is not on the map.')
    write_rows('artists', [a for a in artists if a['artist'] != name])
    write_rows('links', number_links([l for l in links if name not in (l['from'], l['to'])]))
    return f'Deleted {name} and its links. ' + rebuild_collection()


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def allowed(self):
        # Only pages from this server may use it: not other websites open in the same browser.
        if self.headers.get('Host') not in HOSTS:
            self.send_error(403)
            return False
        return True

    def answer(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if not self.allowed():
            return
        if self.path == '/api/status':
            self.answer(200, {'ok': True, 'list': my_list()})
        else:
            super().do_GET()

    def do_POST(self):
        if not self.allowed():
            return
        origin = self.headers.get('Origin', '')
        if origin.split('//', 1)[-1] not in HOSTS or self.headers.get('Content-Type') != 'application/json':
            self.send_error(403)
            return
        actions = {'/api/save-artist': save_artist, '/api/delete-artist': delete_artist}
        if self.path not in actions:
            self.send_error(404)
            return
        try:
            length = int(self.headers.get('Content-Length', 0))
            body = json.loads(self.rfile.read(length) or b'{}')
            self.answer(200, {'ok': True, 'message': actions[self.path](body)})
        except Problem as problem:
            self.answer(400, {'ok': False, 'message': str(problem)})
        except Exception as error:  # shown on the page instead of only in the terminal
            self.answer(500, {'ok': False, 'message': f'Something went wrong: {error}'})

    def log_message(self, *args):
        pass  # keep the terminal quiet


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', PORT), partial(Handler, directory=str(ROOT)))
    print(f'Admin page: http://127.0.0.1:{PORT}/admin/')
    print(f'The site:   http://127.0.0.1:{PORT}/')
    print('Press Ctrl+C to stop.')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('Stopped.')
