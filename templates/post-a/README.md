# Vanligt inlägg (A): 3 bilder 1080x1350 + 14 s video 1080x1920

    ln -s ../player-focus/node_modules node_modules; cp ../player-focus/common.css .; mkdir logos; cp <shl-analytics-hub>/public/logos/*.png logos/
    python render_post.py ut kelleher,lindberg all     # img = bara bilder, video = bara video, frames = kontrollbildrutor

Innehållet ligger i posts.py. site.png = skärmdump av expectedhockey.se (startsidan).
Kroken: siffran syns direkt, slår in 1,3 -> 1 med skak, röd blixt 0,2 s, loggan stark första 0,5 s. Bildruta 0 = omslag (t=2,0).
