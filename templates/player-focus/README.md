# Spelarfokus-video (TikTok / YouTube Shorts)

24 s, 1080x1920, 30 fps, 6 scener: krok → matchen → match för match → ihopräknat → topp 5 → expectedhockey.se.
Allt innehåll ligger inom TikToks säkra zon (topp 260 px, botten 540 px, höger 160 px fria).

    npm i @fontsource/oswald          # i den här mappen
    python render.py cfg.json ut.mp4 <mapp med lagloggor>

Lagloggor: `public/logos/<Lag>.png` i shl-analytics-hub. Se `example-harenstam.json` för alla fält.
Regler: xG/GSAx vid 5 mot 5, skriv datum + motståndare (aldrig "i går"), "den här säsongen", inga spelarfoton,
vattenmärket EXPECTEDHOCKEY.SE alltid vitt.

Omslag: bildruta 0 är kroken färdig (omslag). I Buffer: sätt även video.metadata.thumbnailOffset = 2500 på TikTok-inlägget.
