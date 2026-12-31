# Broken Escalators

The Istanbul metro escalators that are not moving right now, drawn as one escalator: each step is a stopped one, and the higher you climb the longer it has been standing still. The site itself is in Turkish (*Yürümeyen Merdiven*, "the walking stairs that don't walk").

## Run

Requires Node 24.

```sh
npm install
npm run dev
npm test
npm run build
```

## Data

The page asks Metro İstanbul's public service directly from the visitor's browser, on load and every five minutes. There is no server and no API key. If the service cannot be reached, the page shows `src/snapshot.json` and says when it was taken. To refresh the snapshot, which also holds the station list used by the search:

```sh
node scripts/snapshot.ts
```

Source: İBB Open Data Portal, [Metro İstanbul faulty equipment](https://data.ibb.gov.tr/dataset/metro-istanbul-arizali-ekipmanlarin-detay-bilgi-listesi), under the [İBB Open Data Licence](https://data.ibb.gov.tr/license). Not affiliated with İBB or Metro İstanbul.

## Limitations

- "Stopped" counts all three reasons in the records: fault (*Arıza*), overhaul (*Revizyon*) and not in service (*Çalıştırılmıyor*). The service's own summary counts only faults, so its number is lower.
- The summary calls the total number of escalators `Active`. We read it as the total because it did not change when the number of faults did.
- Many old records are dated 1 January. The page shows only the year for those. Five at Hacıosman are dated 1 January 2011, before the station [opened on 29 April 2011](https://en.wikipedia.org/wiki/Hac%C4%B1osman_(Istanbul_Metro)), so that date is not exact.
- Escalators per station come from the snapshot and add up to slightly less than the total.
- Only the current state is published, so there is no history of past faults.
- Line colours are approximate.
