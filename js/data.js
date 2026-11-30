// Loads the JSON files and works out everything the page needs to count.

async function loadRows(name) {
  const response = await fetch(`data/${name}.json`);
  if (!response.ok) throw new Error(`data/${name}.json: ${response.status}`);
  return (await response.json()).rows;
}

export async function loadData() {
  const [artists, links, collection] = await Promise.all(
    ['artists', 'links', 'collection'].map(loadRows));
  return { artists, links, collection };
}

export const scenesOf = (artist) => artist.scenes.split('; ').filter(Boolean);

export function headlineCounts({ artists, links, collection }) {
  return {
    artists: artists.length,
    scenes: new Set(artists.flatMap(scenesOf)).size,
    links: links.length,
    active: artists.filter((a) => a.active === 'yes').length,
    first: Math.min(...artists.map((a) => a.from)),
    records: collection.length,
    owned: new Set(collection.map((r) => r.artist)).size,
  };
}
