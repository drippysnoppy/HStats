# Spelarfokus v2 med skottkarta (17 s video + skottkartebild)

Scener: krok → skottkarta (skotten regnar in, målen smäller in, värme) → match för match → topp 5 → expectedhockey.se. Ingen "senaste matchen"-scen.

    python render.py cfg-fagemo.json ut.mp4 <mapp med lagloggor>            # video
    python render.py cfg-fagemo.json karta.png <mapp med lagloggor> img     # bild 1080x1350
    python render.py cfg-fagemo.json rutor.jpg <mapp med lagloggor> frames  # kontrollbildrutor

Skotten ligger i shots.py (team_shots, skott på mål). Mål i tom bur från egen zon hamnar utanför kartan men räknas i siffrorna.
Kräver node_modules och synth.py i ../player-focus.
