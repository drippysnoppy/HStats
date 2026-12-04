'use strict';
/*
 * Zoner v5 (godkänd design 30/11): 12 zoner i NHL EDGE-stil.
 * EN källa för både ritning (SVG-banor) och indelning (zoneV5). SQL-funktionen public.shot_zone_v5
 * är en rad-för-rad-kopia av zoneV5 och testas mot samma banor (src/test/zones-v5.test.ts).
 *
 * Koordinater: d = avstånd från mållinjen i dm, y = sidled i dm (minus = skyttens vänster).
 * Hudl (hudl_shots) har mållinjen vid x=20, så d = x - 20. Live Hub (team_shots) har mållinjen vid x≈0, så d = x.
 * SVG: viewBox 0 0 600 540, mål i (300,70), blålinjen y=527.
 */
(function (root) {
  const GOAL_X = 300, GOAL_Y = 70, BLUE_Y = 527;
  const SX = 2.21, SY = 2.42;
  const R_CREASE = 80, R_SLOT = 200, R_HIGH = 370;

  const ZONES = [
    ['crease', 'Framför mål', 'In front of the net', 'M220 70A80 80 0 0 0 380 70Z', 300, 114],
    ['slot', 'Slottet', 'Slot', 'M234.5 115.9L161 213.8A200 200 0 0 0 439 213.8L365.5 115.9A80 80 0 0 1 234.5 115.9Z', 300, 196],
    ['l_ring2', 'Vänster slot-kant', 'Left slot edge', 'M220 70H100A200 200 0 0 0 161 213.8L234.5 115.9A80 80 0 0 1 220 70Z', 172, 110],
    ['r_ring2', 'Höger slot-kant', 'Right slot edge', 'M380 70H500A200 200 0 0 1 439 213.8L365.5 115.9A80 80 0 0 0 380 70Z', 428, 110],
    ['l_corner', 'Vänster kant', 'Left wall', 'M45 70H100A200 200 0 0 0 161 213.8L25 395V112Q28 88 45 70Z', 80, 235],
    ['r_corner', 'Höger kant', 'Right wall', 'M555 70H500A200 200 0 0 1 439 213.8L575 395V112Q572 88 555 70Z', 520, 235],
    ['high_slot', 'Höga slottet', 'High slot', 'M231.6 257.9A200 200 0 0 0 368.4 257.9L385.4 430.1A370 370 0 0 1 214.6 430.1Z', 300, 345],
    ['l_ring3', 'Vänster cirkel', 'Left circle', 'M161 213.8L58.5 350.3A370 370 0 0 0 214.6 430.1L231.6 257.9A200 200 0 0 1 161 213.8Z', 168, 318],
    ['r_ring3', 'Höger cirkel', 'Right circle', 'M439 213.8L541.5 350.3A370 370 0 0 1 385.4 430.1L368.4 257.9A200 200 0 0 0 439 213.8Z', 432, 318],
    ['l_point', 'Vänster blålinje', 'Left point', 'M25 395L58.5 350.3A370 370 0 0 0 214.6 430.1L205 527H25Z', 100, 470],
    ['c_point', 'Mitt blålinje', 'Center point', 'M214.6 430.1A370 370 0 0 0 385.4 430.1L395 527H205Z', 300, 482],
    ['r_point', 'Höger blålinje', 'Right point', 'M575 395L541.5 350.3A370 370 0 0 1 385.4 430.1L395 527H575Z', 500, 470],
  ];

  /** (dm från mållinjen, sidled) → SVG-punkt. */
  function toSvg(d, y) {
    return [GOAL_X + y * SX, GOAL_Y + d * SY];
  }

  /** Zon för en SVG-punkt. 'other' = bortom blålinjen eller utanför rinken. */
  function zoneAtSvg(px, py) {
    if (!isFinite(px) || !isFinite(py) || py > BLUE_Y || px < 25 || px > 575) return 'other';
    const side = px < GOAL_X ? 'l' : 'r';
    const lx = GOAL_X - Math.abs(px - GOAL_X);
    const r = Math.hypot(px - GOAL_X, py - GOAL_Y);
    if (py < GOAL_Y) return side + '_corner';
    if (r <= R_CREASE) return 'crease';
    if (-209.5 * (py - 115.9) - 279.1 * (lx - 234.5) >= 0) return r <= R_SLOT ? side + '_ring2' : side + '_corner';
    if (r <= R_SLOT) return 'slot';
    const inside = -26.6 * (py - 257.9) - 269.1 * (lx - 231.6) < 0;
    if (r <= R_HIGH) return inside ? 'high_slot' : side + '_ring3';
    return inside ? 'c_point' : side + '_point';
  }

  /** Zon för ett skott: d = dm från mållinjen, y = sidled. */
  function zoneV5(d, y) {
    if (d == null || y == null || !isFinite(d) || !isFinite(y)) return 'other';
    const [px, py] = toSvg(+d, +y);
    return zoneAtSvg(px, py);
  }

  const api = { ZONES, toSvg, zoneAtSvg, zoneV5, BLUE_Y };
  root.ZONES_V5 = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
