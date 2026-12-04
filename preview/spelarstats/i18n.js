'use strict';
(function () {
  const params = new URLSearchParams(location.search);
  let lang = params.get('lang') === 'en' ? 'en' : 'sv';
  const originals = new WeakMap();
  const attrs = ['placeholder', 'title', 'aria-label'];
  const dictionary = {
    'xG/60 & 5v5-SOG': 'xG/60 & 5v5 SOG',
    'Skott på mål (5v5)': 'Shots on goal (5v5)',
    'Skott på mål och individuellt xG': 'Shots on goal and individual xG',
    'X-axeln visar spelarens registrerade skott på mål i 5v5. Y-axeln visar individuellt xG per 60 minuter i 5v5. Högt upp och långt till höger kombinerar skottvolym med skapade chanser. Minst 30 registrerade 5v5-minuter krävs.': 'The X axis shows recorded shots on goal at 5v5. The Y axis shows individual xG per 60 minutes at 5v5. Higher and farther right combines shot volume with chance creation. At least 30 recorded 5v5 minutes are required.',
    'Poäng, prestation och platserna som avgör.': 'Points, performance and the areas that decide games.',
    'SPELAR': 'PLAYER', 'SÄSONG 2026/27': 'SEASON 2026/27',
    'På sidan': 'On this page', 'SKOTTFÖRSÖK': 'SHOT ATTEMPTS', 'Spelare i zonen': 'Players in zone', 'TOPPLISTOR 2026/27': 'LEADERBOARDS 2026/27', 'Poängligan': 'Points leaders', 'POÄNGLIGAN': 'POINTS LEADERS',
    'Vem äger zonen?': 'Who owns the zone?', 'VEM ÄGER ZONEN?': 'WHO OWNS THE ZONE?',
    'VILKET LAG ÄGER ZONEN?': 'WHICH TEAM OWNS THE ZONE?', 'Spelaranalys': 'Player analysis',
    'SPELARANALYS': 'PLAYER ANALYSIS', 'Målvakter': 'Goalies', 'MÅLVAKTER': 'GOALIES',
    'Formtrend': 'Form trend', 'TOTALT': 'TOTAL', '5V5 POÄNG': '5V5 POINTS', 'PP POÄNG': 'PP POINTS',
    'PER 60': 'PER 60', 'PERCENTIL': 'PERCENTILE', 'FÖRS.': 'ATT.', 'FÖRS./60': 'ATT./60', 'FÖRS. %': 'ATT. %',
    'Uppgift saknas i underlaget': 'Unavailable in the data',
    'Minst SOG + skott utanför; täckta försök saknas': 'At least SOG + missed shots; blocked attempts unavailable',
    'P / MATCH': 'P / GAME', 'Sök spelare': 'Search players', 'Sök spelare…': 'Search players…',
    'Position': 'Position', 'Alla positioner': 'All positions', 'Backar': 'Defensemen', 'Målvakt': 'Goalie',
    'MÅLVAKT': 'GOALIE', 'Lag': 'Team', 'Alla lag': 'All teams', 'Alla lag · zonledare': 'All teams · zone leaders',
    'Alla lag i diagrammet': 'All teams in chart', 'Minsta 5v5-istid': 'Minimum 5v5 ice time', 'Minsta 5v5-istid i minuter': 'Minimum 5v5 ice time in minutes', 'SPELARE': 'PLAYER', 'GP': 'GP',
    'GS TOTAL': 'GS TOTAL', 'GS/M': 'GS/G', 'MATCHER': 'GAMES', 'Poäng': 'Points', 'POÄNG': 'POINTS', 'Mål': 'Goals', 'MÅL': 'GOALS', 'ASSIST': 'ASSISTS',
    'SKOTT': 'SHOTS', 'SKOTT %': 'SHOOTING %', 'TOTALA MÅL': 'TOTAL GOALS', 'TOTALA SKOTT': 'TOTAL SHOTS',
    'TOTAL SKOTT %': 'TOTAL SHOOTING %', 'TOTALT · ALLA SPELFORMER': 'TOTAL · ALL SITUATIONS',
    'Min skott för %': 'Minimum shots for %', 'Minsta antal skott för spelare': 'Minimum player shots',
    'Minsta antal skott för lag': 'Minimum team shots', 'Minsta antal skott för målvakter': 'Minimum goalie shots',
    'Klicka på en zon · topp 3 totalt': 'Select a zone · overall top 3',
    'Minst 5 registrerade skott': 'At least 5 recorded shots',
    'Välj en zon för att se totala skott och mål.': 'Select a zone to see total shots and goals.',
    'Välj en zon för att jämföra samtliga lag.': 'Select a zone to compare every team.',
    'Välj en zon för topp 3. Riktiga namn och värden från zonstatistiken.': 'Select a zone for the top 3. Names and values come from the zone data.',
    'Välj en zon för alla lag, mål/skott och faktisk skottprocent.': 'Select a zone for every team, goals/shots and actual shooting percentage.',
    'Välj en zon för uppdaterade detaljer.': 'Select a zone for updated details.',
    'Välj en zon för uppdaterad topplista.': 'Select a zone for an updated leaderboard.',
    'Välj en zon för uppdaterad laglista.': 'Select a zone for an updated team list.',
    'Zonledare i offensiv zon': 'Offensive-zone leaders', 'ZONLEDARE': 'ZONE LEADERS',
    'Lag i zonjämförelse': 'Team in zone comparison', 'LAGLEDARE': 'TEAM LEADERS',
    'Lagets skottprocent jämfört med ligasnittet': 'Team shooting percentage compared with league average',
    'Totalt': 'Total', 'totala mål / totala skott': 'total goals / total shots', 'Klicka för alla lag': 'Select for every team',
    'KOPIERA': 'COPY', 'KOPIERAR…': 'COPYING…', 'KOPIERAD': 'COPIED', 'PNG SPARAD': 'PNG SAVED', 'FÖRSÖK IGEN': 'TRY AGAIN',
    'ANSIKTENA BAKOM MÅLEN': 'THE FACES BEHIND THE GOALS', 'MEDLEM · 39 KR/MÅN': 'MEMBER · SEK 39/MONTH',
    'xG/60 & ISTID': 'xG/60 & ICE TIME', 'xGF MOT xGA': 'xGF VS xGA', 'xGF% & MÅL%': 'xGF% & GOAL%',
    'MÅL & SKOTT %': 'GOALS & SHOOTING %', 'DOLDA GULDKORN': 'HIDDEN GEMS',
    'TEKNINGAR': 'FACEOFFS', 'Tekning % (defensiv zon)': 'Faceoff % (defensive zone)', 'Tekning % (offensiv zon)': 'Faceoff % (offensive zone)',
    'Tekningar i offensiv och defensiv zon': 'Faceoffs in the offensive and defensive zone',
    'Y-axeln visar andelen vunna tekningar i offensiv zon och X-axeln andelen vunna tekningar i defensiv zon, enligt ligans officiella statistik (alla spelformer). Referenslinjerna ligger på 50 procent, så övre högra hörnet vinner tekningar i båda zonerna. Topp 10 namnges efter total tekningsprocent. Minst 50 tekningar totalt krävs.': 'The Y-axis shows the share of faceoffs won in the offensive zone and the X-axis the share won in the defensive zone, from the league’s official statistics (all strengths). Reference lines sit at 50 percent, so the top-right corner wins faceoffs in both zones. The top 10 by total faceoff percentage are labelled. At least 50 total faceoffs are required.',
    '+ OFFENSIV ZON': '+ OFFENSIVE ZONE', '− OFFENSIV ZON': '− OFFENSIVE ZONE', '+ DEFENSIV ZON': '+ DEFENSIVE ZONE', '− DEFENSIV ZON': '− DEFENSIVE ZONE',
    'Position i scatterdiagrammet': 'Position in scatter chart', 'Lag i scatterdiagrammet': 'Team in scatter chart',
    'Välj lag för namn · hovra för spelarnamn': 'Select team for labels · hover for player names',
    'Spridningsdiagram för spelare': 'Player scatter chart',
    'Alla spelare i vald position visas på sin exakta dataposition. Klicka på en logga för att fokusera på spelaren.': 'Every player at the selected position is shown at their exact data point. Select a logo to focus on that player.',
    'Varje punkt är en spelare. Välj en spelare för spelarstatistik.': 'Every point is a player. Select one for player stats.',
    'LÄS SPELET': 'READ THE GAME', 'URVAL': 'SELECTION', 'hela ligan': 'entire league',
    'ALLA SPELARE · TOPP 10 NAMNGES': 'ALL PLAYERS · TOP 10 LABELLED', 'LAGET MARKERAT · LIGAN KVAR': 'TEAM HIGHLIGHTED · LEAGUE REMAINS',
    'JÄMFÖR 2 SPELARE': 'COMPARE 2 PLAYERS', 'VALD SPELARE · CTRL+KLICK FÖR ATT JÄMFÖRA': 'SELECTED PLAYER · CTRL+CLICK TO COMPARE',
    'VISA ALLA': 'SHOW ALL', 'ISTID/MATCH': 'ICE TIME/GAME',
    '5v5-istid / match (min)': '5v5 ice time / game (min)', 'Individuellt xG / 60': 'Individual xG / 60',
    'Individuellt xG per 60 minuter': 'Individual xG per 60 minutes',
    'Y-axeln är spelarens eget förväntade målutfall per 60 minuter i 5v5. X-axeln visar 5v5-istid per match. Minst fem minuter per match och tio registrerade 5v5-minuter krävs.': 'The Y-axis shows the player’s individual expected goals per 60 minutes at 5v5. The X-axis shows 5v5 ice time per game. At least five minutes per game and ten recorded 5v5 minutes are required.',
    'xGA / 60 min (5v5)': 'xGA / 60 min (5v5)', 'xGF / 60 min (5v5)': 'xGF / 60 min (5v5)',
    'Förväntade mål för och emot': 'Expected goals for and against',
    'On-ice xGF och xGA per 60 minuter i 5v5. Lägre xGA ligger åt höger, så övre högra hörnet kombinerar stark offensiv och defensiv. Minst 20 registrerade 5v5-minuter krävs.': 'On-ice xGF and xGA per 60 minutes at 5v5. Lower xGA is shown farther right, so the upper-right corner combines strong offense and defense. At least 20 recorded 5v5 minutes are required.',
    '+ OFFENSIV': '+ OFFENSE', '− OFFENSIV': '− OFFENSE', '+ DEFENSIV': '+ DEFENSE', '− DEFENSIV': '− DEFENSE',
    '+ MÅL %': '+ GOAL %', '− MÅL %': '− GOAL %',
    'Goal Share mot förväntad målandel': 'Goal share vs expected goal share',
    'Goal Share % visar andelen faktiska mål för när spelaren är på isen. xGF % visar motsvarande andel utifrån skottkvalitet. Referenslinjerna ligger på 50 procent. Minst 20 registrerade 5v5-minuter krävs.': 'Goal Share % is the share of actual goals scored while the player is on the ice. xGF % is the corresponding share based on shot quality. Reference lines are set at 50 percent. At least 20 recorded 5v5 minutes are required.',
    'Skottprocent': 'Shooting percentage', 'Mål och skotteffektivitet': 'Goals and shooting efficiency',
    'Y-axeln visar antal mål och X-axeln spelarens skottprocent. Högt upp betyder fler mål; längre åt höger betyder bättre utdelning på registrerade skott.': 'The Y-axis shows goals and the X-axis shows the player’s shooting percentage. Higher means more goals; farther right means better results on recorded shots.',
    'CORSI EMOT / 60 min (5v5)': 'CORSI AGAINST / 60 min (5v5)', 'CORSI FÖR / 60 min (5v5)': 'CORSI FOR / 60 min (5v5)', 'CORSI FÖR & EMOT': 'CORSI FOR & AGAINST',
    'Y-axeln visar Corsi för: lagets skottförsök framåt när spelaren är på isen, per 60 spelade minuter i 5v5. X-axeln visar Corsi emot: motståndarnas skottförsök under samma istid, per 60 minuter. X-axeln är omvänd: färre skottförsök emot ligger åt höger. Övre högra hörnet kombinerar fler försök framåt och färre emot. Minst 20 registrerade 5v5-minuter krävs.': 'The Y-axis shows Corsi For: team shot attempts while the player is on the ice, per 60 minutes played at 5v5. The X-axis shows Corsi Against: opponent shot attempts during the same ice time, per 60 minutes. The X-axis is reversed: fewer attempts against are farther right. The upper-right corner combines more attempts for and fewer against. At least 20 recorded 5v5 minutes are required.',
    'Istid / match (min)': 'Ice time / game (min)', 'Poäng / 60 min': 'Points / 60 min', 'Produktion per spelad minut': 'Production per minute played',
    'Högt upp betyder hög produktion per minut. Minst 10 minuters total istid; små matchunderlag är fortsatt osäkra.': 'Higher means more production per minute. At least 10 total minutes are required; small game samples remain uncertain.',
    'VEM STÄNGER ZONEN?': 'WHO SHUTS DOWN THE ZONE?', 'Filtrera målvakter efter lag': 'Filter goalies by team',
    'Välj målvakt': 'Select goalie', 'Alla målvakter · zonledare': 'All goalies · zone leaders', 'Målvaktsmått': 'Goalie metric',
    'Räddnings %': 'Save %', 'RÄDDN. %': 'SAVE %', 'SV%': 'SV%', 'PP SV%': 'PP SV%', '5V5 SV%': '5V5 SV%',
    'RÄDDNINGAR': 'SAVES', 'SKOTT EMOT': 'SHOTS AGAINST', 'SKOTT MOT MÅLVAKTEN': 'SHOTS AGAINST GOALIE',
    'Totala räddningar / totala skott på mål': 'Total saves / total shots on goal', 'Välj zon för hela topplistan': 'Select a zone for the full leaderboard',
    'Målvakternas räddningsprocent per skottzon': 'Goalie save percentage by shot zone',
    'Total räddningsprocent i alla spelformer': 'Overall save percentage in all situations',
    'Räddningsprocent när motståndarlaget spelar powerplay': 'Save percentage while the opposing team is on the power play',
    'Räddningsprocent vid spel fem mot fem': 'Save percentage at five-on-five',
    'Räddnings% = totala räddningar / totala skott på mål (alla spelformer). Varje skott kopplas till målvakten som stod i mål vid skottillfället. Lagfiltret visar endast lagets målvakter medan ligasnittet ligger kvar som jämförelse.': 'Save % = total saves / total shots on goal (all situations). Every shot is assigned to the goalie who was in net at that moment. The team filter shows only that team’s goalies while the league average remains for comparison.',
    'MÅLVAKTER I ZONEN': 'GOALIES IN THE ZONE', 'Sortera': 'Sort', 'Sortera målvakterna i zonen': 'Sort goalies in the zone',
    'Målvakt': 'Goalie', 'Räddn. / skott': 'Saves / shots', 'Inga målvakter matchar filtren.': 'No goalies match the filters.',
    'JÄMFÖRELSE': 'COMPARISON', 'GAME SCORE ÖVER SÄSONGEN': 'GAME SCORE OVER THE SEASON',
    'SE FLER JÄMFÖRELSER': 'SEE MORE COMPARISONS', 'Laddar Jämför spelare …': 'Loading Compare Players…',
    'Jämför spelare Game Score': 'Compare Players Game Score', 'Datakällor, täckning och definitioner': 'Data sources, coverage and definitions',
    'LÅS UPP RESTEN AV SPELARSTATS': 'UNLOCK THE REST OF PLAYER STATS',
    'Välj medlemskap och få mer av ExpectedHockey.': 'Choose a membership and get more from ExpectedHockey.',
    'ANDRA KEDJAN': 'SECOND LINE', 'FÖRSTA KEDJAN': 'FIRST LINE', 'VÄLJ ANDRA KEDJAN →': 'CHOOSE SECOND LINE →', 'VÄLJ FÖRSTA KEDJAN →': 'CHOOSE FIRST LINE →',
    'Allt i SpelarStats': 'Everything in Player Stats', 'Alla matchrapporter': 'Every game report',
    'Lagdata och lagens xG': 'Team data and team xG', 'Alla spelarkort': 'Every player card',
    'Allt i Andra kedjan': 'Everything in Second Line', 'Realtids-xG i Live Hub': 'Live xG in Live Hub',
    'Full xG-analys efter matchen': 'Full post-game xG analysis', 'Spelare, kedjor och backpar': 'Players, lines and defense pairs',
    'Medlemskap': 'Membership', 'Framför mål': 'Net front', 'Vänster djup ficka': 'Left low pocket',
    'Höger djup ficka': 'Right low pocket', 'Inre slottet': 'Inner slot', 'Vänster cirkel': 'Left circle',
    'Höger cirkel': 'Right circle', 'Höga slottet': 'High slot', 'Vänster blålinje': 'Left point',
    'Mitt blålinje': 'Center point', 'Höger blålinje': 'Right point', 'OFFENSIV ZON': 'OFFENSIVE ZONE',
    'kr/mån': 'SEK/month', 'Underlag saknas': 'No data available', 'position saknas': 'position unavailable', 'Skott saknas': 'No shots',
    'För få skott': 'Too few shots', 'Inget underlag': 'No data', 'Inget kvalificerat lag': 'No eligible team',
    'GameScore / match': 'GameScore / game',
    'TOPPLISTOR →': 'LEADERBOARDS →',
    'A1 = första assist · A2 = andra assist.': 'A1 = primary assist · A2 = secondary assist.',
    'POÄNG ↓': 'POINTS ↓',
    'ISTID/M': 'TOI/G',
    'GAMESCORE': 'GAMESCORE',
    'Visa hela listan': 'Show full list',
    'Visa topp 15': 'Show top 15',
    'VILKET LAG SLÄPPER TILL MEST?': 'WHICH TEAM ALLOWS THE MOST?',
    'Mål, skottförsök och skott på mål som motståndarna skapar från varje zon. Skott % emot = insläppta mål / skott på mål emot.': 'Goals, shot attempts and shots on goal opponents create from each zone. Shooting % against = goals allowed / shots on goal against.',
    'MÅL EMOT': 'GOALS AGAINST',
    'SKOTTFÖRSÖK EMOT': 'ATTEMPTS AGAINST',
    'SOG EMOT': 'SOG AGAINST',
    'SKOTT % EMOT': 'SHOOTING % AGAINST',
    'Klicka på zonen för alla lag': 'Click a zone for all teams',
    'Inga zondata emot finns ännu.': 'No zone data against yet.',
    '🔒 SPELARANALYS KRÄVER MEDLEMSKAP': '🔒 PLAYER ANALYSIS REQUIRES MEMBERSHIP',
    'xG, xGF/xGA, Corsi och percentiler för alla spelare – välj ett medlemskap för att låsa upp.': 'xG, xGF/xGA, Corsi and percentiles for every player – choose a membership to unlock.',
    'Skott emot': 'Shots against',
    'Räddningar': 'Saves',
    'Räddnings %': 'Save %',
    'Per match': 'Per game',
    'Minst': 'Minimum',
    'per zon': 'per zone',
    'Räddn. %': 'Save %',
    'Räddn. / skott': 'Saves / shots',
    'FORM ÖVER SÄSONGEN': 'FORM OVER THE SEASON',
    'Laddar GameScore-grafen …': 'Loading the GameScore chart …',
    '🔒 Välj egna spelare, lag och statistik med Andra kedjan': '🔒 Pick your own players, teams and stats with Second Line',
    'Välj liga': 'Choose league',
    'Visa spelarens skottzoner': "Show the player's shot zones",
    'Lag i zonledare': 'Team in zone leaders',
    'Vänster slot-kant': 'Left slot edge',
    'Höger slot-kant': 'Right slot edge',
    'Vänster kant': 'Left wing',
    'Höger kant': 'Right wing',
    'Zonetiketter för laget': 'Zone labels for the team',
    'Lag i defensiv zonjämförelse': 'Team in defensive zone comparison',
    'Minsta antal skott emot per zon': 'Minimum shots against per zone',
    'Zonetiketter emot laget': 'Zone labels against the team',
    'Skott och mål emot per zon': 'Shots and goals against per zone',
    'Jämför spelare – Game Score': 'Compare players – Game Score',
    'GameScore / match · målvakt': 'GameScore / game · goalie',
    'Bästa match · GameScore': 'Best game · GameScore',
    'Flest räddningar i en match': 'Most saves in a game',
    'RÄDDN.': 'SAVES',
    'VEM STÄNGER ZONEN?': 'WHO SHUTS DOWN THE ZONE?',
    'GSAx – räddade mål över förväntan': 'GSAx – goals saved above expected',
    '🔒 GSAX': '🔒 GSAX',
    'Framför mål': 'In front of the net',
    'Slottet': 'Slot',
    'Höga slottet': 'High slot',
    'Vänster cirkel': 'Left circle',
    'Höger cirkel': 'Right circle',
    'LAGETS SPELARE': 'TEAM PLAYERS',
    'MOT ANDRA LAG': 'VS OTHER TEAMS',
    'Hela rinken': 'Whole rink',
    'Laget totalt': 'Team total',
    'Minsta antal tekningar': 'Minimum faceoffs',
    'SKOTT EMOT/MATCH': 'SHOTS AGAINST/GAME',
    'RÄDDN./MATCH': 'SAVES/GAME',
    'RÄDDN. %': 'SAVE %',
    'SKOTT EMOT': 'SHOTS AGAINST',
    'RÄDDNINGAR': 'SAVES',
    'Topplistor': 'Leaderboards',
    'Alla topplistor →': 'All leaderboards →',
    'PP-poäng': 'PP points',
    'Plus/minus': 'Plus/minus',
    'Assist': 'Assists'
  };
  const dynamic = [
    [/^· (\d+) räddningar på (\d+) skott$/, '· $1 saves on $2 shots'],
    [/^(\d+) spelare · klicka på en spelare för att se hens skottzoner$/, '$1 players · click a player to see their shot zones'],
    [/^Statistik för säsongen 2026\/27\. (SHL|HA): (\d+) spelare och (\d+) zonrader\.$/, 'Stats for the 2026/27 season. $1: $2 players and $3 zone rows.'],
    [/^Rinkarnas grundkälla är klassade skotthändelser\. Zonrinkarna visar totalen: (\d+) zonklassade avslut i alla spelformer\.$/, 'The rinks are built from classified shot events. The zone rinks show the total: $1 zone-classified shots in all situations.'],
    [/^Välj en zon för att jämföra lagen defensivt\.$/, 'Select a zone to compare the teams defensively.'],
    [/^(\d+) av (\d+) skott mot (.*) · (.*)$/, '$1 of $2 shots vs $3 · $4'],
    [/^(\d+) räddn\. mot (.*) · (.*)$/, '$1 saves vs $2 · $3'],
    [/^(\d+) skott$/, '$1 shots'], [/^(\d+)\/(\d+) skott$/, '$1/$2 shots'],
    [/^(.*) · (\d+) matcher · minst (\d+)$/, '$1 · $2 games · min. $3'],
    [/^(.*) · Slottet$/, '$1 · Slot'], [/^(.*) · Hela rinken$/, '$1 · Whole rink'],
    [/^Flest (.*)$/, 'Most $1'],
    [/^(\d+) spelare$/, '$1 players'], [/^(\d+) spelare · hela poängligan$/, '$1 players · full points table'],
    [/^(\d+) målvakter$/, '$1 goalies'], [/^(\d+) målvakter · alla spelformer$/, '$1 goalies · all situations'],
    [/^(\d+) spelare på exakta datapositioner\. Loggor får överlappa i täta kluster\. Hovra för namn; klicka på en logga för tydligt spelarfokus\.$/, '$1 players at exact data points. Logos may overlap in dense clusters. Hover for names; select a logo to focus on a player.'],
    [/^säsongen 26\/27$/, 'season 26/27'], [/^(.*) · säsongen 26\/27$/, '$1 · season 26/27'],
    [/^(.*) · (1) match( · minst 3 matcher)?(, 8 min\/match 5v5)?$/, '$1 · $2 game$3$4'],
    [/^(.*) · (\d+) matcher( · minst 3 matcher)?(, 8 min\/match 5v5)?$/, '$1 · $2 games$3$4'],
    [/^(1) match$/, '$1 game'], [/^(\d+) matcher$/, '$1 games'], [/^ · minst 3 matcher$/, ' · at least 3 games'], [/^ · minst 3 matcher, 8 min\/match 5v5$/, ' · at least 3 games, 8 min/game 5v5'],
    [/^(\d+) skott$/, '$1 shots'], [/^Minst (\d+) totala skott · <5 = litet underlag$/, 'At least $1 total shots · <5 = small sample'],
    [/^Zonledare · totala siffror$/, 'Zone leaders · total figures'], [/^Ingen når (\d+) skott$/, 'No one reaches $1 shots'],
    [/^Under (\d+) skott$/, 'Under $1 shots'], [/^Minst (\d+) skott krävs$/, 'At least $1 shots required'],
    [/^(\d+) skott · minst (\d+)$/, '$1 shots · minimum $2'], [/^(\d+) målvakter under minimikravet$/, '$1 goalies below the minimum'],
    [/^(\d+) \/ (\d+) mål\/skott( · litet underlag)?$/, '$1 / $2 goals/shots$3'], [/^(.*) · topp 3 · Totalt$/, '$1 · top 3 · Total'],
    [/^Ligasnitt ([\d,.]+) %$/, 'League average $1%'], [/^Ligasnitt ([\d,.]+) % · (\d+) räddningar på (\d+) skott$/, 'League average $1% · $2 saves on $3 shots'],
    [/^(\d+) räddningar på (\d+) skott$/, '$1 saves on $2 shots'], [/^(\d+) målvakter under minimikravet$/, '$1 goalies below the minimum'],
    [/^Alla (\d+) lag$/, 'All $1 teams'], [/^(.*) · alla (\d+) lag · Totalt$/, '$1 · all $2 teams · Total'],
    [/^Minst (\d+) skott för rankning\.$/, 'At least $1 shots for ranking.'], [/^Välj en zon för (.*)\.$/, 'Select a zone for $1.'],
    [/^Ligan (.*)$/, 'League $1'], [/^SPELARE I (.*)$/, 'PLAYERS ON $1'], [/^VS ANDRA LAG$/, 'VS OTHER TEAMS'],
    [/^Sorterat på räddningsprocent\. Vid lika värde: flest skott\. Ligasnittet omfattar hela ligans underlag\.$/, 'Sorted by save percentage. Ties are broken by most shots. The league average includes the entire league sample.'],
    [/^Sorterat på räddningar\. Vid lika värde: räddningsprocent, sedan flest skott\. Ligasnittet omfattar hela ligans underlag\.$/, 'Sorted by saves. Ties are broken by save percentage, then most shots. The league average includes the entire league sample.'],
    [/^Sorterat på skott emot\. Vid lika värde: räddningsprocent, sedan flest skott\. Ligasnittet omfattar hela ligans underlag\.$/, 'Sorted by shots against. Ties are broken by save percentage, then most shots. The league average includes the entire league sample.']
  ];
  function tr(value) {
    const clean = String(value || '').replace(/\s+/g, ' ').trim();
    if (!clean) return value;
    let next = dictionary[clean];
    if (!next) for (const [re, to] of dynamic) if (re.test(clean)) { next = clean.replace(re, to); break; }
    if (!next) {
      const phrases = Object.entries(dictionary).filter(([key]) => key.length >= 7 && clean.includes(key)).sort((a, b) => b[0].length - a[0].length);
      if (phrases.length) {
        next = phrases.reduce((text, [from, to]) => text.split(from).join(to), clean);
        next = next.replace(/\b(\d+) matcher\b/g, '$1 games').replace(/\b1 match\b/g, '1 game').replace(/minst 3 matcher/g, 'at least 3 games').replace(/8 min\/match/g, '8 min/game');
      }
    }
    if (next) next = next.replace(/minst 3 matcher/g, 'at least 3 games').replace(/8 min\/match/g, '8 min/game').replace(/litet underlag/g, 'small sample').replace(/mål\/skott/g, 'goals/shots');
    return next ? value.replace(clean, next) : value;
  }
  function isNode(value) { return !!value && typeof value === 'object' && typeof value.nodeType === 'number'; }
  function apply(root) {
    root = isNode(root) ? root : document.body;
    if (!isNode(root)) return;
    const doc = root.ownerDocument || (root.nodeType === 9 ? root : document);
    const view = doc.defaultView || window;
    const walker = doc.createTreeWalker(root, view.NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || parent.closest('[data-eh-i18n-own]') || ['SCRIPT', 'STYLE'].includes(parent.tagName)) continue;
      if (!originals.has(node)) originals.set(node, node.nodeValue);
      const original = originals.get(node);
      const next = lang === 'en' ? tr(original) : original;
      if (node.nodeValue !== next) node.nodeValue = next;
    }
    const elements = root.nodeType === 1 ? [root, ...root.querySelectorAll('*')] : [...doc.querySelectorAll('*')];
    elements.forEach(el => attrs.forEach(attr => {
      if (el.closest?.('[data-eh-i18n-own]')) return;
      const value = el.getAttribute?.(attr); if (!value) return;
      let stored = originals.get(el) || {};
      if (!(attr in stored)) stored = { ...stored, [attr]: value };
      originals.set(el, stored);
      const next = lang === 'en' ? tr(stored[attr]) : stored[attr];
      if (value !== next) el.setAttribute(attr, next);
    }));
    doc.documentElement.lang = lang;
    if (doc === document) document.title = lang === 'en' ? 'SHL & HockeyAllsvenskan Player Stats · ExpectedHockey' : 'Spelarstatistik SHL & HockeyAllsvenskan · ExpectedHockey';
  }
  let queued = false;
  function schedule() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; apply(document.body); }); }
  window.__ehLang = () => lang;
  window.__ehT = tr;
  window.__ehTranslateRoot = apply;
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.data?.type !== 'eh-language') return;
    lang = event.data.lang === 'en' ? 'en' : 'sv';
    window.dispatchEvent(new CustomEvent('eh-language-change'));
    apply(document.body);
  });
  new MutationObserver(schedule).observe(document.documentElement, { subtree: true, childList: true, characterData: true });
  document.addEventListener('DOMContentLoaded', () => apply(document.body));
})();

