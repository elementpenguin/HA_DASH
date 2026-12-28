/*
 * Kitchen card: one-screen kitchen iPad dashboard for Home Assistant.
 * The glass look (colour variables, panel recipe, backdrops) comes from Flatwhite,
 * https://github.com/flatwhiteflow/flatwhite-ha, MIT License, Copyright (c) 2026 Fabio Petriccione.
 * Full license text: LICENSE-flatwhite.txt next to this file.
 */
const PAUSED_VISIBLE_MS = 5 * 60 * 1000;
const CAMERA_REFRESH_MS = 10 * 1000;
const CALENDAR_REFRESH_MS = 5 * 60 * 1000;
const CAMERA_CLOSE_MS = 5 * 60 * 1000;
const GO_HOME_MS = 3 * 60 * 1000;
const CAL_MODE_KEY = 'kitchen-card-calendar';
const FAVS_KEY = 'kitchen-card-light-favourites';
const HOME_KEY = 'kitchen-card-home-lights';
const HOME_MAX = 4;
const PLEX_REFRESH_MS = 20 * 1000;
const APP_CLOSE_MS = 10 * 60 * 1000;
const PHOTO = /\.(jpe?g|png|webp)$/i;
const FEATURE = { PAUSE: 1, VOLUME_SET: 4, PREVIOUS: 16, NEXT: 32, VOLUME_STEP: 1024, PLAY: 16384 };
const WEATHER_ICONS = {
  'clear-night': 'mdi:weather-night', cloudy: 'mdi:weather-cloudy', fog: 'mdi:weather-fog', hail: 'mdi:weather-hail',
  lightning: 'mdi:weather-lightning', 'lightning-rainy': 'mdi:weather-lightning-rainy', partlycloudy: 'mdi:weather-partly-cloudy',
  pouring: 'mdi:weather-pouring', rainy: 'mdi:weather-rainy', snowy: 'mdi:weather-snowy', 'snowy-rainy': 'mdi:weather-snowy-rainy',
  sunny: 'mdi:weather-sunny', windy: 'mdi:weather-windy', 'windy-variant': 'mdi:weather-windy-variant', exceptional: 'mdi:alert-circle-outline',
};

const CSS = `
:host { display: block; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; }
* { box-sizing: border-box; }
button { font: inherit; color: inherit; border: 0; padding: 0; background: none; cursor: pointer; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
button:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
[hidden] { display: none !important; }
.light {
  --fg: #12161d; --muted: #434b58; --glass: rgba(255,255,255,.46); --well: rgba(255,255,255,.42); --raised: rgba(255,255,255,.86);
  --rim: rgba(255,255,255,.95); --rim-soft: rgba(255,255,255,.5); --rim-low: rgba(255,255,255,.2);
  --drop: rgba(70,20,10,.32); --contact: rgba(60,20,10,.16); --thick: rgba(255,255,255,.16); --spec: rgba(255,255,255,.42); --sheen: rgba(255,255,255,.18);
  --bevel-hi: rgba(255,255,255,.95); --bevel-lo: rgba(40,30,20,.1); --track: rgba(20,26,36,.1); --active: #ffb648; --active-fg: #2b1a02; --glow: rgba(255,170,60,.55); --focus: #0a6cdf; --solid: #f6f2ed;
}
.dark {
  --fg: #faf3ec; --muted: rgba(240,226,212,.72); --glass: rgba(40,29,23,.5); --well: rgba(255,238,220,.09); --raised: rgba(255,236,216,.2);
  --rim: rgba(255,255,255,.42); --rim-soft: rgba(255,255,255,.2); --rim-low: rgba(255,255,255,.09);
  --drop: rgba(0,0,0,.55); --contact: rgba(0,0,0,.4); --thick: rgba(255,255,255,.05); --spec: rgba(255,255,255,.13); --sheen: rgba(255,255,255,.05);
  --bevel-hi: rgba(255,255,255,.38); --bevel-lo: rgba(0,0,0,.35); --track: rgba(236,240,246,.13); --active: #ffbf5e; --active-fg: #2b1a02; --glow: rgba(255,176,70,.45); --focus: #7cb6ff; --solid: #291e18;
}
.page {
  height: calc(100vh - var(--header-height, 56px)); height: calc(100dvh - var(--header-height, 56px) - var(--safe-area-inset-top, 0px)); min-height: 600px;
  color: var(--fg); padding: 18px 20px 14px; display: flex; flex-direction: column; gap: 14px; overflow: hidden;
}
.home-page {
  flex: 1 1 0; min-height: 0; display: grid; gap: 16px;
  grid-template-columns: minmax(0,1fr) minmax(0,1fr); grid-template-rows: auto minmax(0,1fr) auto;
  grid-template-areas: "clock weather" "cal cams" "lights playing";
}
/* The calendar and cameras end on the same line, whatever is playing. Nothing playing: the cameras take both rows. */
.home-page.quiet { grid-template-areas: "clock weather" "cal cams" "lights cams"; }
.coffee.light { background: radial-gradient(75% 60% at 18% 0%, #fbf1e4 0%, transparent 62%), radial-gradient(60% 55% at 92% 100%, #b98a62 0%, transparent 70%), linear-gradient(165deg, #e6d3bc, #c9a585); }
.coffee.dark { background: radial-gradient(70% 55% at 20% 0%, rgba(201,142,84,.42) 0%, transparent 62%), radial-gradient(65% 60% at 95% 100%, #4a2a1b 0%, transparent 70%), radial-gradient(50% 45% at 70% 35%, rgba(120,70,40,.35) 0%, transparent 70%), linear-gradient(165deg, #2d1e16, #130c08); }
.stone.light { background: radial-gradient(90% 70% at 30% 0%, #f4f1ec 0%, transparent 60%), radial-gradient(80% 80% at 100% 100%, #a39d94 0%, transparent 70%), linear-gradient(160deg, #dcd7cf, #b9b3aa); }
.stone.dark { background: radial-gradient(90% 70% at 30% 0%, #4d443d 0%, transparent 60%), radial-gradient(80% 80% at 100% 100%, #110d0b 0%, transparent 70%), linear-gradient(160deg, #2e2824, #191512); }
.mist.light { --drop: rgba(25,40,60,.26); --contact: rgba(25,40,60,.13); --bevel-lo: rgba(25,40,60,.1); --solid: #f4f6f8;
  background: radial-gradient(75% 60% at 18% 0%, #fbfcfd 0%, transparent 62%), radial-gradient(60% 55% at 92% 100%, #93a7b8 0%, transparent 70%), linear-gradient(165deg, #e3e8ec, #b9c5cf); }
.mist.dark { --fg: #f2f5f8; --muted: rgba(220,229,238,.72); --glass: rgba(30,37,45,.5); --well: rgba(225,236,248,.09); --raised: rgba(225,236,248,.2); --solid: #1d242c;
  background: radial-gradient(70% 55% at 20% 0%, rgba(110,140,165,.4) 0%, transparent 62%), radial-gradient(65% 60% at 95% 100%, #22384a 0%, transparent 70%), linear-gradient(165deg, #1f272f, #0d1217); }
.panel {
  position: relative; isolation: isolate; border-radius: 30px; background: var(--glass); min-width: 0; min-height: 0;
  -webkit-backdrop-filter: blur(26px) saturate(190%) brightness(1.04); backdrop-filter: blur(26px) saturate(190%) brightness(1.04);
  box-shadow: inset 0 0 0 1px var(--rim-low), inset 1px 2px 2px -1px var(--bevel-hi), inset -1px -3px 6px -2px var(--bevel-lo), inset 0 0 26px var(--thick),
    1px 7px 8px -2px var(--contact), 6px 26px 26px -10px var(--contact), 10px 50px 60px -24px var(--drop);
}
.panel::before {
  content: ''; position: absolute; inset: 0; border-radius: inherit; padding: 1.6px; pointer-events: none; z-index: 3;
  background: conic-gradient(from 225deg, var(--rim-low) 0deg, var(--rim) 62deg, var(--rim) 118deg, var(--rim-low) 175deg, transparent 215deg, var(--rim-low) 290deg, var(--rim-soft) 330deg, var(--rim-low) 360deg);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude;
}
.panel::after {
  content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 0;
  background: radial-gradient(440px circle at 20% -30%, var(--spec) 0%, transparent 60%), linear-gradient(180deg, var(--sheen) 0%, transparent 34%);
}
.panel > * { position: relative; z-index: 1; }
.matte.light { --glass: rgba(246,242,237,.97); --well: rgba(20,26,36,.05); }
.matte.dark { --glass: rgba(41,30,24,.97); --well: rgba(255,255,255,.06); }
.matte.mist.light { --glass: rgba(246,248,250,.97); }
.matte.mist.dark { --glass: rgba(32,39,47,.97); }
.matte .panel { -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: inset 0 0 0 1px var(--rim-low); }

.sheet { flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; gap: 12px; }
.head { display: flex; align-items: center; justify-content: space-between; }
.jump { display: flex; align-items: center; gap: 8px; --mdc-icon-size: 18px; }
.sheet h2 { margin: 0 8px; font-size: 30px; font-weight: 700; letter-spacing: -.03em; }
.fill { flex: 1 1 0; min-height: 0; padding: 16px; overflow-y: auto; -webkit-overflow-scrolling: touch; }
.dock { flex: none; align-self: center; display: flex; gap: 6px; padding: 6px; border-radius: 999px; }
.dock button { height: 46px; padding: 0 18px; border-radius: 999px; display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; }
.dock button.on { background: var(--raised); box-shadow: inset 0 1px 0 var(--rim-soft), 0 4px 12px -6px var(--drop); }
.dock ha-icon { --mdc-icon-size: 22px; }
.week { display: grid; grid-template-columns: repeat(7, minmax(0,1fr)); gap: 8px; }
.nav { display: flex; align-items: center; gap: 8px; } .switch { display: flex; padding: 3px; border-radius: 999px; background: rgba(120,130,140,.18); } .switch .pill { background: none; } .switch .pill.on { background: var(--fg); }
.month { display: flex; flex-direction: column; gap: 6px; padding: 12px; position: relative; } .names { flex: none; display: grid; grid-template-columns: repeat(7, minmax(0,1fr)); gap: 6px; } .names span { padding-left: 9px; font-size: 13px; font-weight: 600; color: var(--muted); }
.days { flex: 1 1 0; min-height: 0; display: grid; grid-template-columns: repeat(7, minmax(0,1fr)); gap: 6px; } .month > .none { position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%); padding: 8px 18px; border-radius: 999px; background: var(--solid); }
.mday { display: flex; flex-direction: column; align-items: stretch; gap: 2px; min-width: 0; min-height: 0; padding: 4px 6px; border-radius: 14px; overflow: hidden; text-align: left; background: var(--well); } .mday.other { opacity: .4; } .mday.past .chip, .mday.past .num, .mday.past .extra { opacity: .55; } .mday.today { background: var(--raised); }
.mday .num { flex: none; align-self: flex-start; min-width: 24px; height: 24px; padding: 0 3px; border-radius: 999px; font-size: 15px; font-weight: 700; line-height: 24px; text-align: center; } .mday.today .num { background: var(--active); color: var(--active-fg); }
.chip { flex: none; border-left: 3px solid; padding-left: 5px; font-size: 12.5px; font-weight: 600; line-height: 17px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .extra { flex: none; padding-left: 8px; font-size: 12px; line-height: 16px; color: var(--muted); }
.daybox { width: min(92vw, 540px); } .daybox .bar { padding: 16px 16px 4px 22px; } .daybox h3 { flex: 1; margin: 0; font-size: 23px; letter-spacing: -.02em; } .daylist { padding: 6px 22px 24px; max-height: 60vh; overflow-y: auto; } .daylist .event { padding: 8px 0; font-size: 19px; grid-template-columns: 10px 104px minmax(0,1fr); } .daylist time { font-size: 15px; }
.wday { border-radius: 18px; padding: 12px 10px; background: var(--well); min-width: 0; overflow-y: auto; }
.wday.today { background: var(--raised); }
.wday h3 { margin: 0; font-size: 14px; font-weight: 600; color: var(--muted); }
.wday .num { font-size: 27px; font-weight: 600; letter-spacing: -.03em; margin-bottom: 8px; }
.item { border-left: 4px solid; padding: 2px 0 2px 8px; margin-bottom: 10px; font-size: 15px; font-weight: 600; line-height: 1.25; overflow-wrap: anywhere; }
.item time { display: block; font-size: 13px; font-weight: 500; color: var(--muted); }
.item.past { opacity: .5; }
.groups { display: flex; flex-wrap: wrap; gap: 18px 16px; align-content: flex-start; }
.group { flex: 0 0 auto; width: 100%; }
.rh { display: flex; align-items: center; gap: 2px; max-width: 100%; margin: -8px 0 0; padding: 8px 6px; --mdc-icon-size: 20px; white-space: nowrap; } .group .rh h3 { margin: 0; } .rh .st { margin-left: 10px; font-size: 14px; font-weight: 600; color: var(--muted); overflow: hidden; text-overflow: ellipsis; }
.hint { flex: none; margin: -4px 8px 0; font-size: 16px; font-weight: 600; color: var(--muted); } .info { width: 100%; margin: 0 6px -6px; font-weight: 600; } .rest { display: none; } .editing .rest { display: flex; } .editing .rh ha-icon { visibility: hidden; }
.group h3 { margin: 0 6px 8px; font-size: 16px; font-weight: 700; }
.group .set { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 16px; }
.bare { flex: 1 1 0; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; margin: 0 -20px; padding: 2px 20px 30px; }
.group .tile { min-height: 84px; position: relative; } .group .tile.flat { justify-content: center; }
.star { display: none; position: absolute; inset: 0; z-index: 3; border-radius: inherit; align-items: center; justify-items: end; padding-right: 14px; background: rgba(120,130,140,.16); color: var(--fg); --mdc-icon-size: 32px; } .editing .star { display: grid; } .editing .groups .state { visibility: hidden; } .editing .groups .slide { display: none; } .editing .group .tile { justify-content: center; } .star.on { background: rgba(255,180,70,.4); box-shadow: inset 0 0 0 3px var(--active); }
.group .name { font-size: 15px; } .pair { width: calc(50% - 8px); } .pair .set { grid-template-columns: 1fr 1fr; }
.mover { position: absolute; inset: 0; z-index: 3; display: flex; align-items: center; justify-content: flex-end; gap: 6px; padding-right: 10px; } .mover .round { background: var(--raised); } .mover .round:disabled { opacity: .3; } .editing .favs .bulb { display: none; } .editing .favs .more { padding-right: 96px; }
.speakers { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-content: start; grid-auto-rows: minmax(min-content, 190px); }
@media (min-width: 900px) { .speakers { align-content: stretch; grid-auto-rows: minmax(min-content, 1fr); } }
.speaker { display: flex; flex-direction: column; justify-content: center; max-height: 200px; border-radius: 22px; padding: 14px; background: var(--well); box-shadow: inset 0 0 0 1px var(--rim-low); min-width: 0; }
.speaker .art { width: 72px; height: 72px; }
@media (min-width: 900px) and (min-height: 740px) { .speaker .art { width: 88px; height: 88px; } .speaker .title { font-size: 19px; } .speaker.slim .title { white-space: normal; line-height: 1.2; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; } .speaker .where, .speaker .sub { font-size: 15px; } }
/* With a volume bar underneath, the buttons sit beside the song so three rows fit without scrolling. */
.speaker.slim .text { display: grid; grid-template-columns: minmax(0,1fr) auto; column-gap: 12px; align-content: center; }
.speaker.slim .text > * { grid-column: 1; } .speaker.slim .controls { grid-column: 2; grid-row: 1 / span 3; margin: 0; align-self: center; }
.speaker.quiet .art { opacity: .6; }
.media { flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; gap: 14px; }
.tvs { flex: 1 1 0; min-height: 0; display: grid; grid-auto-rows: minmax(0,1fr); grid-template-columns: 1fr 1fr; gap: 14px; }
.tvtop { position: relative; } .tv .power { position: absolute; top: 8px; right: 8px; width: 44px; height: 44px; } .tv .power:disabled { opacity: .5; } .tvs:not(.slim) .power.over { background: rgba(20,24,28,.72); color: #fff; } .tvs.slim .tv .power { top: 0; right: 0; } .tvs.slim .tv .where { padding-right: 44px; }
.tv { padding: 18px; min-width: 0; min-height: 0; display: flex; align-items: center; } .tv.quiet .art { opacity: .6; }
.tvtop { flex: 1; min-width: 0; display: flex; align-items: center; gap: 18px; } .tvtop .text { flex: 1; min-width: 0; } .tvtop .art { width: 190px; height: 190px; border-radius: 22px; } .tvtop .art ha-icon { --mdc-icon-size: 64px; } .tvtop .controls { margin-top: 16px; }
.tv .title { font-size: 21px; white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; } .tv .where { font-size: 15px; } .tv .sub { font-size: 15px; }
.plex { flex: 1 1 0; min-height: 0; padding: 16px; display: flex; flex-direction: column; } .plex h3 { margin: 0 0 12px; font-size: 18px; font-weight: 700; }
.streams { flex: 1 1 0; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: minmax(172px, 1fr); gap: 14px; overflow-y: auto; -webkit-overflow-scrolling: touch; }
.tvtop .art { position: relative; } .tvtop .art img { position: absolute; inset: 0; }
.tvs.three { grid-template-columns: repeat(3, minmax(0,1fr)); } .three .tv { padding: 14px; } .three .tvtop { flex-direction: column; align-items: stretch; gap: 10px; }
.three .tvtop .art { width: 100%; height: 112px; border-radius: 16px; } .three .tvtop .text { flex: none; display: grid; grid-template-columns: minmax(0,1fr) auto; column-gap: 10px; align-items: center; min-height: 66px; align-content: center; }
.three .tv .text > * { grid-column: 1; } .three .tv .controls { grid-column: 2; grid-row: 1 / span 3; margin: 0; gap: 6px; } .three .tv .title { font-size: 17px; -webkit-line-clamp: 1; } .three .tv .where, .three .tv .sub { font-size: 14px; }
@media (min-width: 900px) and (min-height: 740px) { .three .tvtop .art { height: 150px; } }
.tvs.slim { flex: none; } .tvs.slim .tv { padding: 10px; } .tvs.slim .tvtop { flex-direction: row; align-items: center; gap: 14px; } .tvs.slim .tvtop .art { width: 98px; height: 98px; border-radius: 16px; } .tvs.slim .tvtop .art ha-icon { --mdc-icon-size: 40px; }
.tvs.slim .tvtop .text { flex: 1; display: block; min-height: 0; } .tvs.slim .tv .title { font-size: 16px; -webkit-line-clamp: 1; } .tvs.slim .tv .where, .tvs.slim .tv .sub { font-size: 13px; }
.tvs.slim .tv .controls { margin: 5px 0 0; gap: 10px; } .tvs.slim .tv .round { width: 38px; height: 38px; }
.streams.many { grid-template-columns: 1fr 1fr 1fr; } .many .stream { gap: 12px; padding: 12px; }
.stream { display: flex; gap: 16px; min-width: 0; min-height: 0; max-height: 400px; padding: 14px; border-radius: 22px; background: var(--well); box-shadow: inset 0 0 0 1px var(--rim-low); overflow: hidden; }
.poster { flex: none; align-self: center; width: 98px; aspect-ratio: 2 / 3; border-radius: 12px; overflow: hidden; display: grid; place-items: center; background: var(--well); box-shadow: 0 10px 24px -12px var(--drop); } .poster img { width: 100%; height: 100%; object-fit: cover; display: block; } .poster ha-icon { --mdc-icon-size: 34px; color: var(--muted); }
.stream .text { flex: 1; min-width: 0; align-self: center; } .stream .title { font-size: 18px; } .stream .who { margin-top: 6px; font-size: 15px; font-weight: 600; } .stream .prog + .sub { margin-top: 6px; } .about { display: none; }
.big .poster { width: 122px; border-radius: 14px; } .big .stream .title { font-size: 20px; } .big .sub { font-size: 15px; }
.big .about { margin-top: 6px; font-size: 14px; line-height: 1.4; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; } .big .who { margin-top: 8px; }
.prog { height: 5px; margin-top: 9px; border-radius: 9px; background: var(--track); overflow: hidden; } .prog i { display: block; height: 100%; background: var(--active); }
.vol { display: flex; align-items: center; gap: 10px; margin-top: 10px; color: var(--muted); }
.vol ha-icon { --mdc-icon-size: 20px; }
/* The speaker icons beside a volume slider are buttons: a big touch area that takes no extra room. */
.nudge { flex: none; width: 44px; height: 44px; margin: -8px -12px; display: grid; place-items: center; border-radius: 50%; color: inherit; } .nudge:active { color: var(--fg); }
/* Flatwhite's slider: a bar that fills, no knob. The wrapper takes the finger, so the whole bar works, not only its edge. */
input[type=range] { -webkit-appearance: none; appearance: none; pointer-events: none; width: 100%; min-width: 0; height: 28px; margin: 0; border-radius: 999px; background: linear-gradient(90deg, var(--active) 0 var(--v, 0%), var(--track) var(--v, 0%) 100%); box-shadow: inset 0 0 0 1px var(--rim-low); }
input[type=range]::-webkit-slider-runnable-track { height: 28px; background: transparent; }
input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 2px; height: 2px; background: transparent; border: 0; box-shadow: none; opacity: 0; } /* iPadOS gives the thumb its own shadow */
.allcams { grid-template-columns: repeat(3, minmax(0,1fr)); grid-template-rows: repeat(2, minmax(0,1fr)); display: grid; gap: 12px; }

.clock { grid-area: clock; padding: 2px 8px; align-self: center; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.people { display: flex; gap: 14px; }
.alloff { flex: none; display: grid; justify-items: center; gap: 6px; min-width: 64px; font-size: 13px; font-weight: 600; } .alloff .round { width: 54px; height: 54px; --mdc-icon-size: 26px; } .alloff:disabled { opacity: .45; } .photo { margin-left: auto; } @media (max-width: 899px) { .photo { display: none; } }
.sure { padding: 4px 22px 22px; } .sure .line { display: flex; justify-content: space-between; gap: 16px; padding: 9px 0; font-size: 18px; } .sure .line b { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .sure .line span { flex: none; color: var(--muted); } .sure .answers { display: flex; gap: 10px; margin-top: 14px; } .sure .pill { flex: 1; justify-content: center; min-height: 52px; font-size: 17px; }
.person { width: 58px; text-align: center; font-size: 13px; font-weight: 600; color: var(--muted); }
.face { width: 46px; height: 46px; margin: 0 auto 5px; border-radius: 50%; display: grid; place-items: center; font-size: 19px; font-weight: 700; background: var(--well); box-shadow: inset 0 1px 0 var(--rim-soft), inset 0 0 0 1px var(--rim-low); }
.person.home .face { background: var(--active); color: var(--active-fg); box-shadow: inset 0 1px 0 rgba(255,255,255,.6), 0 8px 22px -8px var(--glow); }
.person.away .face { opacity: .55; }
.time { font-size: 72px; line-height: .95; font-weight: 300; letter-spacing: -.045em; font-variant-numeric: tabular-nums; }
.date { font-size: 20px; font-weight: 600; color: var(--muted); margin-top: 8px; }
.top { grid-area: weather; display: flex; gap: 18px; min-width: 0; }
.weather, .count { flex: 1 1 0; display: flex; align-items: center; gap: 16px; padding: 16px 20px; text-align: left; }
.count ha-icon { flex: none; --mdc-icon-size: 40px; color: var(--active); filter: drop-shadow(0 2px 6px var(--glow)); }
.days { font-size: 27px; font-weight: 600; letter-spacing: -.03em; line-height: 1.1; white-space: nowrap; }
.what { font-size: 17px; color: var(--muted); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.weather ha-icon { --mdc-icon-size: 54px; color: var(--active); filter: drop-shadow(0 2px 6px var(--glow)); }
.temp { font-size: 44px; font-weight: 600; letter-spacing: -.03em; line-height: 1; }
.cond { font-size: 18px; color: var(--muted); margin-top: 4px; }

.cams { grid-area: cams; min-height: 0; padding: 10px; display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: minmax(0,1fr); gap: 10px; }
.cam { position: relative; border-radius: 18px; overflow: hidden; background: rgba(18,24,30,.55); min-height: 0; }
.cam img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.cam span { position: absolute; left: 10px; bottom: 9px; font-size: 14px; font-weight: 600; color: #fff; background: rgba(10,14,18,.55); padding: 4px 10px; border-radius: 999px; }
.cam .off { left: 50%; top: 38%; bottom: auto; transform: translate(-50%,-50%); background: none; font-weight: 500; white-space: nowrap; }

.lights { grid-area: lights; min-height: 200px; display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: minmax(0,1fr); gap: 12px; }
.tile { display: flex; flex-direction: column; padding: 10px 12px; border-radius: 24px; min-width: 0; min-height: 0; overflow: hidden; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-backdrop-filter: none; backdrop-filter: none; }
.tile.on { background: linear-gradient(165deg, rgba(255,200,120,.5) 0%, rgba(255,200,120,.12) 58%, transparent 100%), var(--raised); box-shadow: inset 0 0 0 1px var(--rim-low), inset 0 0 22px var(--thick), 1px 5px 6px -2px var(--contact), 0 22px 60px -16px var(--glow), 0 6px 22px -10px var(--glow); }
.dark .tile.on { background: linear-gradient(165deg, rgba(255,178,80,.34) 0%, rgba(255,178,80,.08) 58%, transparent 100%), var(--raised); }
.tile.on::after { background: radial-gradient(150px circle at 36px 36px, rgba(255,196,110,.9), transparent 70%); }
.dark .tile.on::after { background: radial-gradient(150px circle at 36px 36px, rgba(255,186,100,.45), transparent 70%); }
.tile-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.bulb { flex: none; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; background: var(--well); box-shadow: inset 0 1px 0 var(--rim-soft), inset 0 0 0 1px var(--rim-low); }
.tile.on .bulb { background: var(--active); color: var(--active-fg); box-shadow: inset 0 1px 0 rgba(255,255,255,.6), 0 0 0 1px rgba(255,255,255,.2), 0 10px 26px -6px var(--glow); }
.tile .state { font-size: 14px; font-weight: 600; padding-top: 4px; margin: 0; font-variant-numeric: tabular-nums; }
.tile.on .state { color: var(--fg); }
.more { display: block; width: 100%; text-align: left; padding: 4px 0; }
.slide { flex: 1; min-width: 0; display: flex; cursor: pointer; touch-action: pan-y; }
.tile .slide { flex: none; margin-top: auto; }
.tile-top { align-items: center; } .tile .more { flex: 1; width: auto; min-width: 0; padding-left: 4px; } .tile .state { padding: 0 2px 0 0; }
.group .name { white-space: normal; line-height: 1.15; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.tile input[type=range], .tile input[type=range]::-webkit-slider-runnable-track { height: 22px; }
.tile.gone { opacity: .5; }
.name { font-size: 17px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.state { font-size: 14px; color: var(--muted); margin-top: 1px; }
.text { min-width: 0; }

.side { display: contents; }
.cal { grid-area: cal; min-height: 0; padding: 20px 22px; overflow-y: auto; -webkit-overflow-scrolling: touch; }
.day + .day { margin-top: 16px; }
.day h3 { margin: 0 0 6px; font-size: 19px; font-weight: 700; letter-spacing: -.02em; }
.day.later h3 { font-size: 16px; }
.event { display: grid; grid-template-columns: 10px 78px minmax(0,1fr); gap: 10px; align-items: baseline; padding: 4px 0; font-size: 17px; }
.event i { width: 10px; height: 10px; border-radius: 50%; align-self: center; }
.event time { font-size: 14px; color: var(--muted); font-variant-numeric: tabular-nums; }
.event b { font-weight: 600; overflow-wrap: anywhere; }
.event.past { opacity: .5; }
.none { color: var(--muted); font-size: 16px; }

.playing { grid-area: playing; display: flex; flex-direction: column; justify-content: safe center; padding: 16px; max-height: 304px; overflow-y: auto; -webkit-overflow-scrolling: touch; }
.player { display: flex; align-items: center; gap: 16px; }
.player + .player { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--rim-soft); }
.art { flex: none; width: 92px; height: 92px; border-radius: 16px; overflow: hidden; display: grid; place-items: center; background: var(--well); box-shadow: 0 8px 20px -10px var(--drop); }
.art img { width: 100%; height: 100%; object-fit: cover; display: block; }
.art ha-icon { --mdc-icon-size: 38px; color: var(--muted); }
.where { font-size: 14px; color: var(--muted); font-weight: 600; }
.title { font-size: 18px; font-weight: 700; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sub { font-size: 14px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.player .text { flex: 1; }
.controls { display: flex; gap: 8px; margin-top: 8px; }
.round { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; background: var(--well); box-shadow: inset 0 1px 0 var(--rim-soft), inset 0 0 0 1px var(--rim-low); }
.round.main { background: var(--fg); color: var(--solid); }
.gap { width: 6px; }
.playing:not(.one) .player { gap: 6px 12px; } .playing:not(.one) .art { width: 66px; height: 66px; }
/* Two or more playing: one short row each, with pause and volume. Skipping tracks is on the Music page. */
.playing:not(.one) .player { position: relative; } .playing:not(.one) .player .text { display: grid; grid-template-columns: minmax(0,1fr) auto; column-gap: 12px; }
.playing:not(.one) .text > * { grid-column: 1; } .playing:not(.one) .controls { grid-column: 2; grid-row: 1 / span 3; margin: 0; align-self: center; }
.playing:not(.one) .skip, .playing:not(.one) .gap { display: none; }
.one .art { width: 168px; height: 168px; border-radius: 24px; }
.one .art ha-icon { --mdc-icon-size: 64px; }
.one .title { font-size: 23px; white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; margin: 4px 0 2px; }
.one .sub { font-size: 16px; }
.one .controls { margin-top: 14px; gap: 6px; } .one .gap { width: 0; }

.playing .vol { margin-top: 12px; } .one .bar-under .controls { margin-top: 10px; }
/* Two or more: a box each, like the cards on the Music page, with the volume bar underneath. */
.playing:not(.one) { padding: 10px; gap: 10px; } .playing:not(.one) .player { margin: 0; padding: 10px 12px; border: 0; border-radius: 20px; background: var(--well); box-shadow: inset 0 0 0 1px var(--rim-low); } .playing:not(.one) .art { width: 60px; height: 60px; border-radius: 14px; }
.two .bar-under { flex-wrap: wrap;  } .two .bar-under .skip { display: grid; } .two .bar-under .vol { flex: 0 0 100%; margin: 4px 0 2px; }


@media (prefers-reduced-motion: no-preference) { button { transition: background-color .25s, transform .2s; } .dock button, .pill, .pick, .track { transition: none; } button:active { transform: scale(.97); } }
@media (max-width: 760px) {
  .page { height: auto; min-height: calc(100dvh - var(--header-height, 56px) - var(--safe-area-inset-top, 0px)); overflow: visible; padding: 14px; }
  .sheet, .home-page, .fill { flex: 1 0 auto; } .week, .speakers, .tvs, .tvs.three, .streams, .streams.many { grid-template-columns: minmax(0,1fr); } .media, .tvs, .plex { flex: 1 0 auto; } .tvs { grid-auto-rows: auto; } .tvtop .art { width: 110px; height: 110px; } .group { width: 100%; } .group .set { grid-template-columns: 1fr 1fr; } .bare { flex: none; }   .grid { grid-template-columns: minmax(0,1fr); } .allcams { grid-template-columns: 1fr 1fr; grid-template-rows: none; grid-auto-rows: 120px; }
  .dock { position: sticky; bottom: 10px; z-index: 5; } .dock button { padding: 0 13px; } .dock span { display: none; }
  .home-page { grid-template-columns: minmax(0,1fr); grid-template-rows: none; grid-template-areas: "clock" "weather" "cal" "cams" "playing" "lights"; } .home-page.quiet { grid-template-areas: "clock" "weather" "cal" "cams" "lights"; }
  .cams { grid-auto-rows: 110px; } .lights { grid-auto-rows: minmax(136px, auto); } .cams { flex: none; } .playing { max-height: none; }
  .one .art { width: 120px; height: 120px; }
}
dialog { border: 0; padding: 0; width: min(94vw, 1000px); max-width: none; max-height: 94vh; border-radius: 26px; overflow: hidden; background: var(--solid); color: var(--fg); box-shadow: 0 30px 90px rgba(0,0,0,.5); }
dialog::backdrop { background: rgba(8,12,16,.62); }
.bar { display: flex; align-items: center; gap: 8px; padding: 12px; }
.pills { display: flex; flex-wrap: wrap; gap: 8px; flex: 1; }
.pill { min-height: 44px; padding: 0 16px; border-radius: 999px; font-size: 16px; font-weight: 600; background: rgba(120,130,140,.18); }
.pill.on { background: var(--fg); color: var(--solid); }
.live { background: #000; min-height: 200px; }
.music { height: min(88vh, 690px); }
.music[open] { display: flex; flex-direction: column; }
dialog.app { width: 100vw; height: 100vh; height: 100dvh; max-height: none; border-radius: 0; }
dialog.app[open] { display: flex; flex-direction: column; }
.app .bar { padding-top: max(12px, env(safe-area-inset-top)); }
.app .back { display: flex; align-items: center; gap: 6px; }
.app iframe { flex: 1; min-height: 0; width: 100%; border: 0; }
.app .none { padding: 24px; }
.music .bar { padding: 14px 14px 8px; align-items: flex-start; }
.find { display: flex; gap: 8px; padding: 4px 14px 10px; flex-wrap: wrap; }
.find input { flex: 1 1 220px; min-width: 0; height: 44px; border: 0; border-radius: 999px; padding: 0 18px; font: inherit; font-size: 17px; color: var(--fg); background: rgba(120,130,140,.18); outline-offset: 2px; -webkit-appearance: none; }
.find input::placeholder { color: var(--muted); }
.now { display: flex; align-items: center; gap: 10px; margin: 0 14px 10px; padding: 8px 8px 8px 16px; min-height: 60px; border-radius: 20px; background: rgba(120,130,140,.12); }
.now .text { flex: 1; min-width: 0; }
.now .round { background: rgba(120,130,140,.18); } .now .round.main { background: var(--fg); }
.to { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 14px 10px; padding: 0 0 0 16px; font-weight: 600; } .to[hidden] { display: none; } .to .pill:disabled { opacity: .45; }
.move { min-height: 44px; padding: 0 16px; border-radius: 999px; font-size: 15px; font-weight: 600; background: var(--active); color: var(--active-fg); white-space: nowrap; }
.list { flex: 1 1 0; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 0 14px 18px; }
.list h3 { margin: 12px 6px 6px; font-size: 16px; font-weight: 700; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 12px; }
.pick { display: flex; align-items: center; min-width: 0; border-radius: 16px; background: rgba(120,130,140,.1); }
.pick .go { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; padding: 7px; text-align: left; }
.pick .art { width: 54px; height: 54px; border-radius: 11px; box-shadow: none; } .pick .art ha-icon { --mdc-icon-size: 26px; }
.pick.sent { background: var(--active); color: var(--active-fg); } .pick.sent .sub { color: inherit; }
.pick .round { margin-right: 8px; background: none; box-shadow: none; }
.pick .title { font-size: 16px; }
.pick .pin { margin-right: 0; color: var(--muted); } .pick .pin.on { color: inherit; } .pick .pin ha-icon { --mdc-icon-size: 21px; }
.wide { grid-column: 1 / -1; min-height: 48px; border-radius: 16px; font-weight: 600; background: rgba(120,130,140,.14); }
.open { cursor: pointer; }
.hero, .music.full .now, .music.full .find, .music.full .list, .music.full .back { display: none; }
.music .back { flex: none; } .music.full .to { justify-content: center; margin: 0 30px 24px; padding: 0; }
.music.full .hero { flex: 1 1 0; min-height: 0; display: flex; align-items: center; gap: 36px; padding: 6px 36px 26px 30px; }
/* The buttons sit below the artwork; the same width stays there for the lists. */
.left { flex: none; width: min(46%, 440px); align-self: stretch; min-height: 0; display: flex; flex-direction: column; gap: 12px; } .left { justify-content: center; } .left .pills { flex: none; justify-content: center; gap: 6px; } .left .pill { padding: 0 14px; font-size: 15px; white-space: nowrap; }
.cover { position: relative; flex: none; width: 100%; } .peek { position: absolute; inset: 0; border-radius: 26px; } .badge { position: absolute; right: 12px; bottom: 12px; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; background: rgba(15,18,24,.62); color: #fff; }
.cover .art { width: 100%; height: auto; aspect-ratio: 1; border-radius: 26px; } .cover .art ha-icon { --mdc-icon-size: 120px; }
.tracks { position: relative; flex: none; width: 100%; aspect-ratio: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; border-radius: 26px; background: rgba(120,130,140,.1); padding: 6px; }
.track { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 48px; padding: 6px 12px; border-radius: 14px; text-align: left; --mdc-icon-size: 20px; } .track .text { flex: 1; min-width: 0; } .hero .track .title { display: block; font-size: 16px; line-height: 1.3; letter-spacing: 0; margin: 0; white-space: nowrap; text-overflow: ellipsis; } .hero .track .sub { font-size: 13px; }
.track .nr { flex: none; width: 24px; text-align: right; font-size: 14px; color: var(--muted); font-variant-numeric: tabular-nums; } .track > ha-icon { visibility: hidden; } .track.on > ha-icon, .track.up > ha-icon { visibility: visible; } .track.up { --mdc-icon-size: 26px; } .tracks h3 { margin: 8px 12px; font-size: 18px; font-weight: 700; } .track .art { width: 56px; height: 56px; border-radius: 11px; box-shadow: none; --mdc-icon-size: 26px; } .tracks .none { padding: 12px; } .track.on, .track.sent { background: var(--active); color: var(--active-fg); } .track.on .nr, .track.sent .nr, .hero .track.on .sub, .hero .track.sent .sub { color: inherit; }
.about-song { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 18px; }
.hero .where { font-size: 16px; } .hero .title { font-size: 32px; line-height: 1.15; letter-spacing: -.02em; white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin: 4px 0; } .hero .sub { font-size: 19px; } .hero .sub + .sub { font-size: 16px; }
.times { display: flex; justify-content: space-between; margin-top: 6px; font-size: 14px; color: var(--muted); font-variant-numeric: tabular-nums; }
.keys { display: flex; align-items: center; justify-content: center; gap: 20px; } .keys .round { width: 68px; height: 68px; background: rgba(120,130,140,.18); --mdc-icon-size: 34px; } .keys .round.main { width: 88px; height: 88px; background: var(--fg); --mdc-icon-size: 46px; }
.mode { flex: none; width: 50px; height: 50px; border-radius: 50%; display: grid; place-items: center; color: var(--muted); --mdc-icon-size: 26px; } .mode.on { background: var(--active); color: var(--active-fg); }
.hero .vol { margin: 0; } .hero .vol .who { flex: none; width: 92px; font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bigtv .cover { display: grid; place-items: center; } .bigtv .foot .pill:disabled { opacity: .5; }
.foot { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; } 
/* Photo screen saver: two portraits side by side, or one photo over a soft copy of itself. */
.saver { position: fixed; inset: 0; z-index: 50; overflow: hidden; background: #000; color: #fff; cursor: pointer; opacity: 0; transition: opacity 1.2s; touch-action: none; -webkit-user-select: none; user-select: none; } .saver.on { opacity: 1; }
.shot { position: absolute; inset: 0; overflow: hidden; background: #000; display: flex; gap: 4px; opacity: 0; transition: opacity 1.6s; } .shot.on { opacity: 1; }
.shot .cell { position: relative; flex: 1 1 0; min-width: 0; overflow: hidden; } .shot.single { align-items: center; justify-content: center; } .shot.single .cell { flex: none; } .shot img, .shot video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; } /* A touch larger: a video's own rim can show as a thin line. */ .shot video { transform: scale(1.006); opacity: 0; transition: opacity .5s; } .shot video.on { opacity: 1; } .shot canvas { position: absolute; inset: -6%; width: 112%; height: 112%; opacity: .65; }
.saver .glance { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: flex-end; gap: 36px; padding: 90px 34px 26px; background: linear-gradient(transparent, rgba(0,0,0,.6)); text-shadow: 0 1px 8px rgba(0,0,0,.5); font-weight: 600; font-size: 20px; }
.saver .hour { font-size: 64px; line-height: 1; letter-spacing: -.03em; font-variant-numeric: tabular-nums; margin-bottom: 6px; } /* Beside the clock: the app's own settings cog sits in the bottom right corner. */ .saver .sky { display: flex; align-items: center; gap: 10px; font-size: 30px; --mdc-icon-size: 36px; }
.flip { position: absolute; top: 50%; width: 92px; height: 160px; margin-top: -80px; display: grid; place-items: center; color: #fff; --mdc-icon-size: 34px; } .flip.back { left: 0; } .flip.on { right: 0; } .flip ha-icon { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: rgba(0,0,0,.22); opacity: .6; } .flip:active ha-icon { opacity: 1; } .flip:disabled { visibility: hidden; }
.saver.night .shot, .saver.night .sky, .saver.night .flip { display: none; } .saver.night .glance { inset: 0; align-items: center; justify-content: center; text-align: center; padding: 0; background: #000; color: #6b6258; text-shadow: none; } .saver.night .hour { font-size: 120px; font-weight: 500; }
/* Phones: everything fits without scrolling. The names on top are one row to swipe, and the artwork takes the height that is left. */
@media (max-width: 760px) {
  .music { height: 86vh; height: min(86dvh, 800px); } .music .bar .pills { flex-wrap: nowrap; min-width: 0; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; } .music .bar .pills::-webkit-scrollbar { display: none; } .music .bar .pill { flex: none; white-space: nowrap; } .music .bar .round { flex: none; }
  .music.full .hero { flex-direction: column; align-items: stretch; gap: 14px; padding: 6px 18px 20px; overflow-y: auto; }
  .left { width: auto; flex: 1 1 0; min-height: 166px; align-self: auto; } .bigtv .left { min-height: 120px; }
  .cover { width: auto; flex: 1 1 0; min-height: 0; display: grid; place-items: center; container-type: size; } .cover .art, .peek { width: min(100cqw, 100cqh); height: min(100cqw, 100cqh); } .peek { margin: auto; }
  .bigtv .cover .art { width: min(100cqw, 100cqh * var(--shape, 1)) !important; height: auto; }
  .tracks { aspect-ratio: auto; flex: 1 1 0; } .about-song { flex: none; gap: 14px; } .hero .about-song > .text .title { font-size: 26px; }
  .keys { gap: min(14px, 3.4vw); } .keys .round { flex: none; width: min(60px, 15vw); height: min(60px, 15vw); } .keys .round.main { width: min(76px, 19vw); height: min(76px, 19vw); } .mode { width: min(44px, 11vw); height: min(44px, 11vw); }
  .music.full .to { margin: 0 18px 16px; }
  .left .pills { gap: 5px; } .left .pill { padding: 0 9px; font-size: 14px; } .bigtv .foot { gap: 6px; } .bigtv .foot .pill { padding: 0 10px; font-size: 15px; gap: 6px; }
}
`;

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
const icon = (name) => { const n = document.createElement('ha-icon'); n.setAttribute('icon', name); return n; };
/* Playing, or paused a moment ago. A Sonos keeps its last song loaded and calls that "paused" at 0:00, for ever; that is not playing. */
const isLive = (s) => Boolean(s) && (['playing', 'buffering', 'on'].includes(s.state) || (s.state === 'paused' && Boolean(s.attributes.media_title) && s.attributes.media_position !== 0 && Date.now() - new Date(s.last_changed).getTime() < PAUSED_VISIBLE_MS));
/* On a phone the names are one row to swipe: bring the chosen one into view. */
const inView = (row) => { const on = row.querySelector('.on'); if (on && row.scrollWidth > row.clientWidth) row.scrollLeft = Math.max(0, on.offsetLeft - row.offsetLeft - 40); };
/* A smooth blur that is cheap on an old iPad: shrink the whole picture to 48 dots across, so it can still be recognised, then grow in steps of two. */
const softCopy = (img) => {
  const make = (w, h) => { const c = el('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; return [c, x]; };
  let [from, x] = make(128, 96); x.drawImage(img, 0, 0, 128, 96);
  for (const n of [64, 48, 96, 192, 384]) { const [to, y] = make(n, (n * 3) / 4); y.drawImage(from, 0, 0, to.width, to.height); from = to; }
  return from;
};
const setText = (n, t) => { if (n.textContent !== t) n.textContent = t; };
const dayStart = (offset = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + offset); return d; };
/* All-day events arrive as plain dates, which must be read as local days, not UTC. */
const eventDate = (v) => (v.dateTime ? new Date(v.dateTime) : new Date(`${v.date}T00:00:00`));

const setRange = (range, v) => { if (range.value !== String(v)) range.value = v; range.style.setProperty('--v', `${range.value}%`); };
function slider(label) {
  const wrap = el('div', 'slide'); const range = el('input'); range.type = 'range'; range.min = 0; range.max = 100; range.value = 0; range.setAttribute('aria-label', label); wrap.append(range);
  
  range.addEventListener('input', () => { if (start === null) setRange(range, range.value); });
  let start = null; let moved = false; let box = null; let x = 0; let frame = 0;
  /* The bar follows the finger exactly, once per screen refresh; the value itself is still whole percent. */
  const draw = () => { frame = 0; const f = Math.min(1, Math.max(0, (x - box.left - 6) / (box.width - 12))) * 100; range.style.setProperty('--v', `${f.toFixed(2)}%`); const v = String(Math.round(f)); if (v !== range.value) { range.value = v; range.dispatchEvent(new Event('input')); } };
  const move = (e, now) => { x = e.clientX; if (now) { cancelAnimationFrame(frame); draw(); } else if (!frame) frame = requestAnimationFrame(draw); };
  wrap.addEventListener('pointerdown', (e) => { if (range.disabled) return; start = e.clientX; moved = false; box = wrap.getBoundingClientRect(); try { wrap.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ } });
  wrap.addEventListener('pointermove', (e) => { if (start === null || (!moved && Math.abs(e.clientX - start) < 6)) return; moved = true; move(e); });
  wrap.addEventListener('pointerup', (e) => { if (start === null) return; move(e, true); start = null; range.dispatchEvent(new Event('change')); });
  /* A vertical scroll that began on the bar cancels here; only send a value if the finger really slid. */
  wrap.addEventListener('pointercancel', () => { cancelAnimationFrame(frame); frame = 0; const slid = start !== null && moved; start = null; if (slid) range.dispatchEvent(new Event('change')); });
  return { wrap, range };
}

class KitchenCard extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: 'open' }); this.events = null; this.timers = []; }

  setConfig(config) {
    for (const key of ['cameras', 'lights', 'players', 'calendars', 'people', 'countdowns', 'light_groups', 'rooms', 'speakers']) if (config[key] && !Array.isArray(config[key])) throw new Error(`${key} must be a list`);
    this.config = { cameras: [], lights: [], players: [], calendars: [], people: [], countdowns: [], light_groups: [], rooms: [], speakers: [], tvs: [], backdrop: 'mist', effects: 'full', appearance: 'auto', ...config };
    if (!this.config.rooms.length) this.config.rooms = this.config.light_groups.map((g) => ({ name: g.name, items: g.lights }));
    this.events = null; this.stopSaver(); this.lookedAt = 0; this.photoButton = null;
    this.build();
    if (this._hass) { this.update(); this.loadCalendars(); this.refreshCameras(); }
  }

  set hass(hass) { if (this.isConnected) this.trimHeader(Boolean(hass.kioskMode));
    const first = !this._hass; const old = this._hass; this._hass = hass;
    if (!this.config) return;
    if (first) { this.update(); this.loadCalendars(); this.refreshCameras(); return; }
    if (this.liveCard) this.liveCard.hass = hass;
    const watched = [this.config.weather, ...this.config.lights.map((l) => l.entity), ...this.config.players.map((p) => p.entity), ...this.config.people.map((p) => p.entity), ...this.config.speakers.map((p) => p.entity), ...this.config.tvs.map((p) => p.entity), ...this.config.speakers.concat(this.config.players).map((p) => p.ma).filter(Boolean), ...this.config.rooms.flatMap((g) => [...g.items.map((l) => l.entity), ...(g.status || [])])];
    if (old.themes !== hass.themes || watched.some((id) => old.states[id] !== hass.states[id])) this.update();
  }

  connectedCallback() {
    this.stopTimers();
    const wake = () => { if (document.visibilityState === 'visible') { this.update(); this.refreshCameras(); this.loadCalendars(); } };
    document.addEventListener('visibilitychange', wake);
    this.unwake = () => document.removeEventListener('visibilitychange', wake);
    this.timers = [setInterval(() => this.tick(), 5000), setInterval(() => this.refreshCameras(), CAMERA_REFRESH_MS), setInterval(() => this.loadCalendars(), CALENDAR_REFRESH_MS)];
    if (this._hass && this.config) wake();
    if (this._hass) this.trimHeader(Boolean(this._hass.kioskMode));
  }
  disconnectedCallback() { this.stopSaver(); this.stopTimers(); this.closeCamera(); this.trimHeader(false); }

  /* In Home Assistant's kiosk mode the bar with the dashboard's name does nothing useful, so hide it and use its space.
     It comes back when kiosk mode is turned off or another page opens. */
  trimHeader(on) {
    if (on === Boolean(this.trimmed)) return;
    if (!on) { this.trimmed.style.remove(); this.trimmed.root.style.removeProperty('--header-height'); this.trimmed = null; return; }
    let root = this; while (root && root.localName !== 'hui-root') { const up = root.getRootNode(); root = up && up.host; }
    if (!root || !root.shadowRoot) return;
    const style = el('style', '', '.header { display: none !important; }'); root.shadowRoot.append(style); root.style.setProperty('--header-height', '0px'); this.trimmed = { root, style };
  }

  /* Photo screen saver (`photos:`), only on a big touch screen, so not on phones or computers. It waits while a dialog is open
     or something on Home plays, and shows a dark clock at night. The first tap only closes it. */
  checkSaver() {
    const o = this.config.photos; if (!o || !this._hass) return; const now = Date.now();
    this.lookForPhotos();
    const playing = this.config.players.some((p) => { const { s } = this.source(p); return isLive(s) && s.state === 'playing'; });
    /* Started with the Photos button: it runs on any wide screen, also while music plays, and at night shows photos for 10 minutes first. */
    const asked = (this.saver && this.saver.asked) || 0;
    if (this.dialog || (!asked && (playing || !matchMedia('(min-width: 900px) and (pointer: coarse)').matches)) || document.visibilityState !== 'visible') { this.busyAt = now; this.stopSaver(); return; }
    const mins = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); }; const d = new Date(); const at = d.getHours() * 60 + d.getMinutes();
    const [from, to] = (o.night || []).map(mins); const night = now - asked > 600000 && from != null && to != null && (from <= to ? at >= from && at < to : at >= from || at < to);
    if (!this.saver) { if (now - Math.max(this.touched || 0, this.busyAt || 0) < (o.after || 5) * 60000 || (!night && !this.hasPhotos)) return; this.startSaver(night); }
    const v = this.saver; if (!v) return; v.node.classList.toggle('night', night);
    setText(v.hour, this.time.textContent); setText(v.day, this.date.textContent); setText(v.temp, this.temp.textContent); v.icon.setAttribute('icon', this.wIcon.getAttribute('icon'));
    this.syncPhotos();
    if (!night && !v.busy && now >= v.next) this.nextPhoto(v);
  }
  /* `sync` copies the album, at most once an hour. */
  async syncPhotos() {
    const o = this.config.photos; if (!o.sync || Date.now() - (this.syncedAt || 0) < 3600000) return; this.syncedAt = Date.now(); const [dm, sv] = o.sync.split('.');
    try { await this._hass.callService(dm, sv, {}, undefined, false); if (!this.hasPhotos) this.lookedAt = 0; } catch (err) { console.warn('kitchen-card: photos', err); }
  }
  async photoFiles() { const x = await this._hass.callWS({ type: 'media_source/browse_media', media_content_id: this.config.photos.folder }); return x.children || []; }
  /* No photos, no button. Looked up again every ten minutes. */
  async lookForPhotos() {
    if (this.saver || Date.now() - (this.lookedAt || 0) < 600000) return; this.lookedAt = Date.now();
    try { this.hasPhotos = (await this.photoFiles()).some((m) => PHOTO.test(m.title)); } catch (err) { this.hasPhotos = false; }
    if (this.photoButton) this.photoButton.hidden = !this.hasPhotos; if (!this.hasPhotos) this.syncPhotos();
  }
  startSaver(now) {
    const node = el('div', 'saver'); node.setAttribute('role', 'button'); node.setAttribute('aria-label', 'Back to the dashboard'); const info = el('div', 'glance'); const left = el('div'); const hour = el('div', 'hour'); const day = el('div'); left.append(hour, day);
    const sky = el('div', 'sky'); const ic = icon('mdi:weather-cloudy'); const temp = el('span'); sky.append(ic, temp); sky.hidden = !this.config.weather; info.append(left, sky); node.append(info);
    /* Back and forward without leaving the photos; a tap anywhere else goes to the dashboard. */
    const flip = (cls, ic2, label, by) => { const b = el('button', `flip ${cls}`); b.append(icon(ic2)); b.setAttribute('aria-label', label); b.addEventListener('click', (e) => { e.stopPropagation(); const v = this.saver; if (v && !v.busy) this.nextPhoto(v, by); }); node.append(b); return b; };
    const back = flip('back', 'mdi:chevron-left', 'Previous photo', -1); back.disabled = true; flip('on', 'mdi:chevron-right', 'Next photo', 1);
    node.addEventListener('click', (e) => { e.stopPropagation(); this.touched = Date.now(); this.stopSaver(); });
    this.saver = { node, info, hour, day, temp, icon: ic, back, past: [], at: -1, shot: null, queue: [], next: 0, busy: false, shown: false }; this.shadowRoot.append(node);
    if (now) this.showSaver(this.saver);
  }
  showSaver(v) { if (v.shown) return; v.shown = true; void v.node.offsetWidth; v.node.classList.add('on'); if (this.current !== 'home') this.go('home'); }
  stopSaver() { const v = this.saver; if (!v) return; this.saver = null; v.node.style.pointerEvents = 'none'; v.node.classList.remove('on'); setTimeout(() => { v.node.querySelectorAll('.shot').forEach((n) => this.dropShot(n)); v.node.remove(); }, v.shown ? 1300 : 0); }
  /* An old iPad only has a few video decoders: always hand them back. */
  dropShot(n) { n.querySelectorAll('video').forEach((x) => { x.pause(); x.removeAttribute('src'); x.load(); }); n.remove(); }
  /* The few seconds of a Live Photo, once and without sound, over the still picture. Anything that goes wrong just leaves the still.
     A real video (`film`) plays to its end, or for `clip` seconds, and then the next picture comes. */
  async playLive(v, shot, cell, id, film) {
    const still = () => { if (film && this.saver === v && v.shot === shot) v.next = Date.now() + (this.config.photos.every || 30) * 1000; };
    if (!id || !cell) { still(); return; }
    try {
      const { url } = await this._hass.callWS({ type: 'media_source/resolve_media', media_content_id: id }); if (this.saver !== v || v.shot !== shot) return;
      const x = el('video'); x.muted = true; x.playsInline = true; x.setAttribute('muted', ''); x.setAttribute('playsinline', ''); x.preload = 'auto';
      const on = () => { v.next = 0; this.checkSaver(); };
      const end = () => { if (film) { x.pause(); if (this.saver === v && v.shot === shot) on(); return; } x.classList.remove('on'); setTimeout(() => { x.removeAttribute('src'); x.load(); x.remove(); }, 600); };
      x.addEventListener('playing', () => x.classList.add('on'), { once: true }); x.addEventListener('ended', end, { once: true }); x.addEventListener('error', () => { x.remove(); still(); }, { once: true });
      if (film) x.addEventListener('timeupdate', () => { if (!x.paused && x.currentTime >= (this.config.photos.clip || 60)) end(); });
      x.src = this.url(url); cell.append(x); await x.play();
    } catch (err) { cell.querySelectorAll('video').forEach((x) => x.remove()); still(); }
  }
  async nextPhoto(v, by = 1) {
    v.busy = true; const o = this.config.photos;
    try {
      const seen = v.past[v.at + by]; if (by < 0 && !seen) return;
      if (!seen && !v.queue.length) {
        const files = await this.photoFiles(); v.queue = files.filter((m) => PHOTO.test(m.title)); v.live = new Map(files.filter((m) => /\.mp4$/i.test(m.title)).map((m) => [m.title.replace(/\.mp4$/i, ''), m.media_content_id]));
        for (let i = v.queue.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [v.queue[i], v.queue[j]] = [v.queue[j], v.queue[i]]; }
        if (!v.queue.length) throw new Error('no photos');
      }
      const film = (m) => /-v\.jpe?g$/i.test(m.title); const tall = (m) => m.title.startsWith('p-') && !film(m); const picks = seen ? [...seen] : [v.queue.shift()]; const i = !seen && tall(picks[0]) ? v.queue.findIndex(tall) : -1; if (i >= 0) picks.push(...v.queue.splice(i, 1));
      const imgs = await Promise.all(picks.map(async (m) => { const { url } = await this._hass.callWS({ type: 'media_source/resolve_media', media_content_id: m.media_content_id }); const img = el('img'); img.alt = ''; img.src = this.url(url); await img.decode(); return img; }));
      if (this.saver !== v) return;
      if (!seen) v.past.push(picks); v.at += by; if (v.past.length > 60) { v.past.shift(); v.at -= 1; } v.back.disabled = v.at < 1;
      const shot = el('div', `shot${imgs.length > 1 ? '' : ' single'}`);
      if (imgs.length === 1) { shot.append(softCopy(imgs[0])); }
      shot.append(...imgs.map((img) => { const cell = el('div', 'cell'); cell.append(img); return cell; }));
      if (imgs.length === 1) { /* One box in whole pixels for the still and its video, which differ a hair in shape. */
        const W = v.node.clientWidth; const H = v.node.clientHeight; const k = Math.min(W / imgs[0].naturalWidth, H / imgs[0].naturalHeight); const box = shot.querySelector('.cell').style;
        const even = (n, max) => (max - n < 3 ? max : Math.floor(n / 2) * 2); box.width = `${even(imgs[0].naturalWidth * k, W)}px`; box.height = `${even(imgs[0].naturalHeight * k, H)}px`;
      } const old = [...v.node.querySelectorAll('.shot')]; old.splice(0, old.length - 1).forEach((n) => this.dropShot(n)); old.forEach((n) => n.querySelectorAll('video').forEach((x) => x.pause())); v.info.before(shot); void shot.offsetWidth; shot.classList.add('on'); v.shot = shot; this.showSaver(v); setTimeout(() => { old.forEach((n) => this.dropShot(n)); if (this.saver === v && v.shot === shot && (o.live !== false || film(picks[0]))) picks.forEach((m, k) => this.playLive(v, shot, shot.querySelectorAll('.cell')[k], v.live.get(m.title.replace(/\.jpe?g$/i, '')), film(m))); }, 1800);
      v.next = Date.now() + (o.every || 30) * 1000 - 2500; if (film(picks[0])) v.next = Date.now() + ((o.clip || 60) + 15) * 1000;
    } catch (err) { console.warn('kitchen-card: photos', err); v.next = Date.now() + 60000; if (!v.node.querySelector('.shot') && this.saver === v) { this.stopSaver(); this.busyAt = Date.now(); } } finally { v.busy = false; }
  }
  stopTimers() { this.timers.forEach(clearInterval); this.timers = []; if (this.unwake) { this.unwake(); this.unwake = null; } }
  getCardSize() { return 12; }

  build() {
    const c = this.config; const root = this.shadowRoot; root.replaceChildren();
    this.week = null; this.tvBox = null; this.plexBox = null; this.speakerBox = null;
    const style = el('style'); style.textContent = CSS; root.append(style);
    this.page = el('div', 'page'); root.append(this.page);
    const clock = el('div', 'clock'); this.time = el('div', 'time'); this.date = el('div', 'date'); 
    const when = el('div'); when.append(this.time, this.date); clock.append(when);
    /* Shown only, never tappable: the switches behind these also lock and unlock the door. */
    const people = el('div', 'people'); people.hidden = !c.people.length; clock.append(people);
    /* Starts the photo screen saver at once. */
    if (c.photos) { const b = el('button', 'alloff photo'); const face = el('span', 'round'); face.append(icon('mdi:image-multiple')); b.append(face, el('span', '', 'Photos')); b.setAttribute('aria-label', 'Show photos'); b.addEventListener('click', () => { if (this.saver) return; this.startSaver(true); this.saver.asked = Date.now(); this.checkSaver(); }); b.hidden = true; this.photoButton = b; clock.append(b); }
    /* One button for everything that plays. Lights are left alone. */
    this.allOff = null; if (c.tvs.length || c.speakers.length) { const b = el('button', 'alloff'); const face = el('span', 'round'); face.append(icon('mdi:power')); b.append(face, el('span', '', 'All off')); b.setAttribute('aria-label', 'All TVs and music off'); b.addEventListener('click', () => this.askAllOff()); clock.append(b); this.allOff = b; }
    this.people = c.people.map((person) => { const node = el('div', 'person'); const label = el('div'); node.append(el('div', 'face', person.name.slice(0, 1).toUpperCase()), label); people.append(node); return { person, node, label }; });

    this.weather = el('button', 'panel weather'); this.wIcon = icon('mdi:weather-cloudy'); this.temp = el('div', 'temp'); this.cond = el('div', 'cond');
    const wText = el('div', 'text'); wText.append(this.temp, this.cond); this.weather.append(this.wIcon, wText);
    this.weather.addEventListener('click', () => this.moreInfo(c.weather)); this.weather.hidden = !c.weather;

    this.count = el('div', 'panel count'); this.count.hidden = true; this.countIcon = icon('mdi:calendar-star'); this.countDays = el('div', 'days'); this.countWhat = el('div', 'what');
    const cText = el('div', 'text'); cText.append(this.countDays, this.countWhat); this.count.append(this.countIcon, cText);
    const top = el('div', 'top'); top.append(this.weather, this.count);

    const cams = el('div', 'panel cams');
    const makeCam = (cam, box, page) => {
      const node = el('button', 'cam'); const img = el('img'); img.alt = ''; img.hidden = true;
      const off = el('span', 'off', 'Loading'); node.append(img, off, el('span', '', cam.name));
      node.setAttribute('aria-label', `Open ${cam.name} camera`); node.addEventListener('click', () => this.openCamera(cam)); box.append(node);
      return { cam, img, off, page, busy: 0 };
    };
    this.cams = c.cameras.filter((x) => !x.popup_only).map((cam) => makeCam(cam, cams, 'home'));

    const lights = el('div', 'lights');
    const makeLight = (light, box) => {
      /* Like Flatwhite: icon = on/off, slider = dim, name = Home Assistant's own dialog with colours and the rest. */
      const node = el('div', 'panel tile'); const top = el('div', 'tile-top'); const bulb = el('button', 'bulb'); bulb.append(icon(light.icon || 'mdi:lightbulb-outline')); const kind = light.entity.split('.')[0]; const opens = light.ask || ['climate', 'media_player'].includes(kind); bulb.setAttribute('aria-label', opens ? `${light.name}, open` : `${light.name}, on or off`);
      const state = el('div', 'state'); top.append(bulb, state); const more = el('button', 'more name', light.name); more.setAttribute('aria-label', `${light.name}, more options`);
      const { wrap: dim, range } = slider(`Brightness, ${light.name}`); dim.hidden = true; top.insertBefore(more, state); node.append(top, dim);
      const slot = { light, node, state, bulb, dim, range, until: 0, sent: 0 };
      const send = () => {
        clearTimeout(slot.timer); slot.sent = Date.now(); const v = Number(range.value);
        if (v < 1) this.call('light', 'turn_off', light.entity); else this._hass.callService('light', 'turn_on', { brightness_pct: v }, { entity_id: light.entity });
      };
      /* Heat, TVs, speakers and anything marked `ask` open their controls instead, so a stray tap changes nothing. */
      slot.speaker = kind === 'media_player' ? c.speakers.find((x) => x.entity === light.entity || x.ma === light.entity) : null;
      const open = () => { if (slot.speaker && slot.speaker.ma && c.music) this.openMusic(slot.speaker); else this.moreInfo(light.entity); };
      bulb.addEventListener('click', () => { slot.until = 0; if (opens) open(); else this.call('homeassistant', 'toggle', light.entity); });
      more.addEventListener('click', open);
      /* The light follows the finger, but gets at most three commands a second. Off is only sent on release. */
      range.addEventListener('input', () => {
        this.touched = Date.now(); slot.until = Date.now() + 4000; setText(state, Number(range.value) ? `${range.value}%` : 'Off'); clearTimeout(slot.timer);
        if (Number(range.value)) slot.timer = setTimeout(send, Math.max(0, 350 - (Date.now() - slot.sent)));
      });
      range.addEventListener('change', () => { slot.until = Date.now() + 2500; send(); });
      box.append(node); return slot;
    };
    this.makeLight = makeLight; this.homeLights = lights; this.homePicks = null; this.homeKey = null; this.lights = [];

    const side = el('div', 'side'); this.cal = el('div', 'panel cal'); this.playing = el('div', 'panel playing'); this.playing.hidden = true;
    side.append(cams, this.playing);
    /* Tapping the calendar opens the Week page; scrolling it doesn't count as a tap. */
    this.cal.style.cursor = 'pointer'; this.cal.tabIndex = 0; this.cal.setAttribute('role', 'button'); this.cal.setAttribute('aria-label', 'Open the week');
    this.cal.addEventListener('click', () => this.go('week')); this.cal.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.go('week'); });
    this.cal.hidden = !c.calendars.length; cams.hidden = !this.cams.length; lights.hidden = !c.lights.length;
    const home = el('div', 'home-page quiet'); this.homePage = home; home.append(clock, top, this.cal, lights, side);

    const sheet = (title, cls) => { const node = el('div', 'sheet'); const body = el('div', `panel fill${cls ? ` ${cls}` : ''}`); node.append(el('h2', '', title), body); return { node, body }; };
    const pages = [{ id: 'home', name: 'Home', icon: 'mdi:home-outline', node: home }];
    this.week = null; this.speakerBox = null; this.speakerKey = null; this.sliders = new Map(); this.homeSliders = new Map();
    if (c.calendars.length) {
      const x = sheet('This week', 'week'); this.week = x.body; this.calTitle = x.node.querySelector('h2'); const head = el('div', 'head'); this.calTitle.replaceWith(head);
      const arrow = (ic, label, step) => { const b = el('button', 'round'); b.append(icon(ic)); b.setAttribute('aria-label', label); b.addEventListener('click', () => { this.monthStep = step ? this.monthStep + step : 0; this.renderMonth(); }); return b; };
      this.monthNav = el('div', 'nav'); this.monthToday = el('button', 'pill', 'Today'); this.monthToday.addEventListener('click', () => { this.monthStep = 0; this.renderMonth(); }); this.monthNav.append(this.monthToday, arrow('mdi:chevron-left', 'Previous month', -1), arrow('mdi:chevron-right', 'Next month', 1));
      const pick = el('div', 'switch'); this.calModes = ['week', 'month'].map((id) => { const b = el('button', 'pill', id === 'week' ? 'Week' : 'Month'); b.addEventListener('click', () => this.setCalMode(id)); pick.append(b); return { id, b }; });
      const right = el('div', 'nav'); right.append(this.monthNav, pick); head.append(this.calTitle, right);
      this.month = el('div', 'panel fill month'); x.node.append(this.month); this.months = new Map(); this.monthStep = 0; let mode = 'week'; try { mode = localStorage.getItem(CAL_MODE_KEY) || mode; } catch (err) { /* storage off */ } this.setCalMode(mode);
      pages.push({ id: 'week', name: 'Calendar', icon: 'mdi:calendar-month-outline', node: x.node });
    }
    this.roomPage = null; this.favs = null; this.favBox = null; this.stars = []; this.pick = null; this.room = null;
    if (c.rooms.length) {
      const x = sheet('Rooms'); x.body.className = 'bare'; const groups = el('div', 'groups'); x.body.append(groups); this.roomList = x.body; this.roomPage = x.node;
      const h = x.node.querySelector('h2'); this.roomTitle = h; const head = el('div', 'head'); h.replaceWith(head); const left = el('div', 'nav'); const right = el('div', 'nav');
      this.roomBack = el('button', 'pill jump'); this.roomBack.append(icon('mdi:chevron-left'), el('span', '', 'Rooms')); this.roomBack.addEventListener('click', () => this.openRoom(null)); left.append(this.roomBack, h);
      this.roomOff = el('button', 'pill jump'); this.roomOff.append(el('span', '', 'All lights off'), icon('mdi:power')); this.roomOff.addEventListener('click', () => this._hass.callService('homeassistant', 'turn_off', {}, { entity_id: this.roomLights(this.room) }));
      const pick = el('div', 'switch'); this.pickBox = pick; this.pickModes = [['favs', 'Favourites'], ['home', 'Home screen']].map(([id, name]) => { const b = el('button', 'pill', name); b.addEventListener('click', () => this.setPick(id)); pick.append(b); return { id, b }; });
      this.pickEdit = el('button', 'pill jump'); this.pickEdit.addEventListener('click', () => this.setPick(this.pick ? null : 'favs')); right.append(this.roomOff, pick, this.pickEdit); head.append(left, right);
      this.pickHint = el('div', 'hint'); this.pickHint.setAttribute('role', 'status'); head.after(this.pickHint);
      this.favBox = el('div', 'group favs'); this.favBox.hidden = true; groups.append(this.favBox); this.roomNotes = [];
      for (const g of c.rooms) {
        const box = el('div', 'group'); const set = el('div', 'set'); const top = el('button', 'rh'); const note = el('span', 'st'); top.append(el('h3', '', g.name), icon('mdi:chevron-right'), note); top.setAttribute('aria-label', `Open ${g.name}`); top.addEventListener('click', () => { if (!this.pick) this.openRoom(g); });
        this.roomNotes.push({ note, g, more: Math.max(0, g.items.length - 4) }); box.append(top, set); groups.append(box);
        /* Four cards per room here, the rest inside the room. While picking, all of them show. */
        g.items.forEach((l, i) => { const slot = makeLight(l, set); if (i > 3) slot.node.classList.add('rest'); this.addStar(slot); this.lights.push(slot); });
      }
      this.roomBody = el('div', 'bare'); this.roomBody.hidden = true; x.node.append(this.roomBody);
      pages.push({ id: 'lights', name: 'Rooms', icon: 'mdi:sofa-outline', node: x.node });
    }
    this.drawHome(); if (this.roomPage) { this.setPick(null); this.openRoom(null); }
    if (c.speakers.length) { const x = sheet('Music', 'speakers'); this.speakerBox = x.body;
      if (c.music_app) { const open = el('button', 'pill jump'); open.append(el('span', '', 'Music Assistant'), icon('mdi:open-in-new')); open.addEventListener('click', () => this.openApp(c.music_app, 'Music Assistant')); const h = x.node.querySelector('h2'); const head = el('div', 'head'); h.replaceWith(head); head.append(h, open); }
      pages.push({ id: 'music', name: 'Music', icon: 'mdi:music', node: x.node }); }
    this.tvBox = null; this.tvKey = null; this.plexBox = null; this.plexAt = 0;
    if (c.tvs.length) {
      const x = sheet('Media'); x.body.className = 'media'; this.tvBox = el('div', 'tvs'); x.body.append(this.tvBox);
      if (c.plex) { const box = el('div', 'panel plex'); this.plexBox = el('div', 'streams'); this.plexBox.append(el('div', 'none', 'Loading')); box.append(el('h3', '', 'Playing on Plex'), this.plexBox); x.body.append(box); }
      pages.push({ id: 'media', name: 'Media', icon: 'mdi:television-play', node: x.node });
    }
    if (c.cameras.length) { const x = sheet('Cameras', 'allcams'); this.cams.push(...c.cameras.map((cam) => makeCam(cam, x.body, 'cameras'))); pages.push({ id: 'cameras', name: 'Cameras', icon: 'mdi:cctv', node: x.node }); }
    const dock = el('div', 'panel dock');
    for (const pg of pages) { pg.button = el('button'); pg.button.append(icon(pg.icon), el('span', '', pg.name)); pg.button.setAttribute('aria-label', pg.name); pg.button.addEventListener('click', () => this.go(pg.id)); dock.append(pg.button); }
    dock.hidden = pages.length < 2; this.pages = pages; this.page.append(...pages.map((x) => x.node), dock);
    this.page.addEventListener('pointerdown', () => { this.touched = Date.now(); }); this.go('home');
    this.playKey = null; this.calKey = null; this.renderCalendar();
  }

  go(id) {
    if (id !== 'week') this.monthStep = 0;
    this.current = id; this.touched = Date.now(); if (this.roomPage) { if (this.pick) this.setPick(null); this.openRoom(null); this.roomList.scrollTop = 0; }
    for (const pg of this.pages) { pg.node.hidden = pg.id !== id; pg.button.classList.toggle('on', pg.id === id); pg.button.setAttribute('aria-current', pg.id === id ? 'page' : 'false'); }
    if (this._hass) { this.update(); this.refreshCameras(); }
  }

  tick() {
    if (!this._hass || !this.config) return;
    /* Fall back to the home page when nobody has touched the screen for a while. */
    if (this.current !== 'home' && !this.dialog && Date.now() - this.touched > GO_HOME_MS) this.go('home'); else this.update();
    this.checkSaver();
  }

  update() {
    const h = this._hass; const c = this.config; if (!h || !this.page) return;
    const dark = c.appearance === 'auto' ? Boolean(h.themes && h.themes.darkMode) : c.appearance === 'dark';
    const cls = `page ${dark ? 'dark' : 'light'} ${['stone', 'coffee'].includes(c.backdrop) ? c.backdrop : 'mist'}${c.effects === 'reduced' ? ' matte' : ''}`;
    if (this.page.className !== cls) this.page.className = cls;
    const now = new Date(); const lang = (h.locale && h.locale.language) || undefined;
    const parts = new Intl.DateTimeFormat(lang, { hour: 'numeric', minute: '2-digit', ...(h.locale && h.locale.time_format === '24' ? { hour12: false } : {}), ...(h.locale && h.locale.time_format === '12' ? { hour12: true } : {}) }).formatToParts(now);
    setText(this.time, parts.filter((p) => p.type !== 'dayPeriod').map((p) => p.value).join('').trim());
    setText(this.date, new Intl.DateTimeFormat(lang, { weekday: 'long', month: 'long', day: 'numeric' }).format(now));

    const w = h.states[c.weather];
    if (w) {
      const t = Number(w.attributes.temperature);
      setText(this.temp, w.attributes.temperature == null || Number.isNaN(t) ? '--' : `${Math.round(t) || 0}°`);
      setText(this.cond, h.formatEntityState ? h.formatEntityState(w) : w.state);
      this.wIcon.setAttribute('icon', WEATHER_ICONS[w.state] || 'mdi:weather-cloudy');
    } else { setText(this.temp, '--'); setText(this.cond, 'Weather unavailable'); }

    for (const { person, node, label } of this.people) {
      const s = h.states[person.entity]; const known = s && !['unavailable', 'unknown'].includes(s.state); const home = known && ['on', 'home'].includes(s.state);
      node.classList.toggle('home', Boolean(home)); node.classList.toggle('away', !home); setText(label, !known ? 'Unknown' : home ? 'Home' : 'Away');
      node.setAttribute('aria-label', `${person.name}: ${label.textContent}`); node.setAttribute('role', 'img');
    }
    for (const { light, node, state, bulb, dim, range, until, speaker } of this.lights) {
      const s = speaker ? this.source(speaker).s : h.states[light.entity]; const gone = !s || s.state === 'unavailable' || s.state === 'unknown'; const kind = light.entity.split('.')[0];
      const on = !gone && (kind === 'climate' ? s.state !== 'off' : kind === 'media_player' ? isLive(s) && s.state !== 'paused' : s.state === 'on');
      node.classList.toggle('on', on); node.classList.toggle('gone', gone); if (['climate', 'media_player'].includes(kind) || light.ask) bulb.removeAttribute('aria-pressed'); else bulb.setAttribute('aria-pressed', String(on));
      const modes = (kind === 'light' && s && s.attributes.supported_color_modes) || []; dim.hidden = !modes.some((m) => m !== 'onoff' && m !== 'unknown'); range.disabled = gone; node.classList.toggle('flat', dim.hidden);
      if (!gone && Date.now() < until) continue;
      const pct = on && s.attributes.brightness != null ? Math.max(1, Math.round(s.attributes.brightness / 2.55)) : on ? 100 : 0;
      setRange(range, pct);
      setText(state, gone ? 'Offline' : this.tileText(kind, s, on, dim.hidden ? null : pct));
    }
    this.renderRooms();
    if (this.homePicks === null && c.rooms.length) this.loadHome();
    if (this.allOff) this.allOff.disabled = !this.playingNow().length;
    if (this.musicNow) this.musicNow();
    this.renderCountdown(); this.renderPlaying(); this.renderCalendar();
    if (this.current === 'week') this.renderCalPage();
    if (this.current === 'lights' && this.favs === null) this.loadFavs();
    if (this.current === 'music') this.renderSpeakers();
    if (this.current === 'media') { this.renderTvs(); this.loadPlex(); }
  }

  /* date: 'YYYY-MM-DD' for a one-off (optional end: for trips), or 'MM-DD' to repeat every year. */
  nextCountdown() {
    const today = dayStart(); const list = [];
    for (const item of this.config.countdowns) {
      const m = /^(?:(\d{4})-)?(\d{1,2})-(\d{1,2})$/.exec(String(item.date)); if (!m) continue;
      const at = (year) => new Date(year, m[2] - 1, m[3]);
      let start = at(m[1] ? Number(m[1]) : today.getFullYear()); if (!m[1] && start < today) start = at(today.getFullYear() + 1);
      const e = m[1] && item.end ? /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(item.end)) : null; const end = e ? new Date(e[1], e[2] - 1, e[3]) : start;
      if (end >= today) list.push({ item, days: Math.round((start - today) / 86400000) });
    }
    return list.sort((x, y) => x.days - y.days)[0];
  }

  renderCountdown() {
    const next = this.nextCountdown(); this.count.hidden = !next; if (!next) return;
    setText(this.countDays, next.days < 0 ? 'Now' : next.days === 0 ? 'Today!' : next.days === 1 ? 'Tomorrow' : `${next.days} days`);
    setText(this.countWhat, next.item.name); this.countIcon.setAttribute('icon', next.item.icon || 'mdi:calendar-star');
  }

  /* A speaker can have two entities: its own, and Music Assistant's (ma). Use whichever one is really playing. */
  /* Speakers linked in Music Assistant play as one; the first member leads. Returns the lead and the names in the group. */
  linked(p) {
    const s = p.ma && this._hass.states[p.ma]; const ids = (s && s.attributes.group_members) || []; if (ids.length < 2) return null;
    const all = this.config.speakers.concat(this.config.players); const name = (id) => { const x = all.find((y) => y.ma === id); return x ? x.name : (this._hass.states[id] && this._hass.states[id].attributes.friendly_name) || id; };
    return { ids, leads: ids[0] === p.ma, lead: name(ids[0]), names: ids.map(name) };
  }

  source(p) {
    const st = this._hass.states; const own = st[p.entity]; const ma = p.ma && st[p.ma]; if (!ma || ['unavailable', 'unknown'].includes(ma.state)) return { p, s: own };
    const on = (x) => x && ['playing', 'buffering'].includes(x.state); const viaMa = { p: { ...p, entity: p.ma }, s: ma };
    if (on(ma)) return viaMa; if (on(own)) return { p, s: own };
    if (isLive(ma)) return viaMa; if (isLive(own)) return { p, s: own };
    return own && own.attributes.volume_level != null ? { p, s: own } : viaMa;
  }

  /* What All off would touch: TVs that are on, and speakers that play or are paused. Linked speakers count once. */
  playingNow() {
    const tvs = this.config.tvs.map((p) => ({ p, s: this._hass.states[p.entity] })).filter(({ s }) => s && !['off', 'standby', 'unavailable', 'unknown'].includes(s.state)).map(({ p }) => ({ id: p.entity, name: p.name, word: 'turns off', service: 'turn_off' }));
    const seen = new Set(); const music = [];
    for (const x of this.config.speakers) {
      const { p, s } = this.source(x); if (!isLive(s)) continue; const g = p.entity === x.ma ? this.linked(x) : null; const id = g ? g.ids[0] : p.entity; if (seen.has(id)) continue; seen.add(id);
      music.push({ id, name: g ? g.names.join(' + ') : x.name, word: 'stops', service: (Number(s.attributes.supported_features) || 0) & 4096 ? 'media_stop' : 'media_pause' });
    }
    return [...tvs, ...music];
  }

  askAllOff() {
    const list = this.playingNow(); if (!list.length) return;
    this.closeCamera(); const d = el('dialog', 'daybox'); this.dialog = d; const bar = el('div', 'bar'); bar.append(el('h3', '', 'Turn it all off?')); const body = el('div', 'sure');
    for (const x of list) { const line = el('div', 'line'); line.append(el('b', '', x.name), el('span', '', x.word)); body.append(line); }
    const answers = el('div', 'answers'); const no = el('button', 'pill', 'Cancel'); no.addEventListener('click', () => this.closeCamera()); const yes = el('button', 'pill on', 'All off');
    yes.addEventListener('click', () => { for (const x of list) this.call('media_player', x.service, x.id); this.closeCamera(); });
    answers.append(no, yes); body.append(answers); d.append(bar, body); d.addEventListener('click', (e) => { if (e.target === d) this.closeCamera(); }); d.addEventListener('close', () => { if (this.dialog === d) this.closeCamera(); });
    this.page.append(d); d.showModal(); this.closeTimer = setTimeout(() => this.closeCamera(), 30000);
  }

  activePlayers() {
    const seen = new Set();
    const shown = this.config.players.map((p) => p.ma);
    return this.config.players.map((p) => { const x = this.source(p); const g = x.p.entity === p.ma ? this.linked(p) : null; return g ? { p: { ...x.p, name: g.names.join(' + '), volumes: g.ids, hide: !g.leads && shown.includes(g.ids[0]) }, s: x.s } : x; }).filter(({ p, s }) => {
      if (p.hide) return false;
      if (!s) return false;
      if (s.state === 'playing' || s.state === 'buffering') return true;
      /* Stay on screen for a while after a pause, so play can be pressed again. */
      return s.state === 'paused' && isLive(s);
    }).filter(({ p, s }) => {
      /* Speakers in the same group playing the same song share one entry. */
      if (!p.group || !s.attributes.media_title) return true;
      const key = `${p.group}|${s.attributes.media_title}|${s.attributes.media_artist || ''}`;
      if (seen.has(key)) return false; seen.add(key); return true;
    });
  }

  renderPlaying() {
    const list = this.activePlayers();
    const key = JSON.stringify(list.map(({ p, s }) => { const a = s.attributes; return [p.entity, p.name, s.state, a.media_title, a.media_artist, a.media_series_title, a.media_album_name, a.app_name, a.entity_picture, a.supported_features, this.slides(a), p.volumes]; }));
    if (key === this.playKey || this.sliding) { this.syncVolumes(this.homeSliders); return; }
    this.playKey = key; this.playing.hidden = !list.length; this.homePage.classList.toggle('quiet', !list.length); this.playing.classList.toggle('one', list.length === 1);
    /* One or two playing: a volume slider with - and +. Three or more: only the buttons, so the rows stay short. */
    this.homeSliders.clear(); this.playing.classList.toggle('two', list.length === 2);
    this.playing.replaceChildren(...list.map(({ p, s }) => {
      const bar = list.length < 3 && this.slides(s.attributes); const node = this.playerNode(p, s, bar);
      if (bar) { const { row, range } = this.volumeRow(p.entity, p.name, p.volumes || [p.entity]); node.classList.add('bar-under'); (list.length === 2 ? node : node.querySelector('.text')).append(row); this.homeSliders.set(p.entity, range); }
      return node;
    }));
    this.syncVolumes(this.homeSliders);
  }

  playerNode(p, s, slider) {
    const live = isLive(s); const a = live ? s.attributes : { supported_features: s.attributes.supported_features }; const f = Number(a.supported_features) || 0; const on = ['playing', 'buffering'].includes(s.state);
    const node = el('div', 'player'); const art = el('div', 'art'); const fallback = () => art.replaceChildren(icon(p.icon || 'mdi:music'));
    if (a.entity_picture) { const img = el('img'); img.alt = ''; img.addEventListener('error', fallback); img.src = this.url(a.entity_picture); art.append(img); } else fallback();
    const text = el('div', 'text'); const title = a.media_title || a.app_name || (on ? 'Playing' : live ? 'Paused' : ['unavailable', 'unknown'].includes(s.state) ? 'Unavailable' : 'Nothing playing');
    const sub = a.media_artist || a.media_series_title || a.media_album_name || (a.media_title ? a.app_name : '') || '';
    text.append(el('div', 'where', p.name), el('div', 'title', title)); if (sub && sub !== title) text.append(el('div', 'sub', sub));
    const controls = el('div', 'controls');
    const add = (ic, label, service, main) => { const b = el('button', `round${main ? ' main' : ''}${/track/.test(service) ? ' skip' : ''}`); b.append(icon(ic)); b.setAttribute('aria-label', `${label}, ${p.name}`); b.addEventListener('click', () => this.call('media_player', service, /^volume/.test(service) && p.volumes ? p.volumes : p.entity)); controls.append(b); };
    /* A linked speaker that isn't the lead: pausing it would pause them all, so offer unlinking instead. */
    if (p.follows) { const b = el('button', 'pill', 'Unlink'); b.setAttribute('aria-label', `Unlink ${p.name} from ${p.follows}`); b.addEventListener('click', () => this.call('media_player', 'unjoin', p.ma)); controls.append(b); }
    else {
    if (live && f & FEATURE.PREVIOUS) add('mdi:skip-previous', 'Previous', 'media_previous_track');
    if (on && f & FEATURE.PAUSE) add('mdi:pause', 'Pause', 'media_pause', true);
    if (live && !on && f & FEATURE.PLAY) add('mdi:play', 'Play', 'media_play', true);
    if (live && f & FEATURE.NEXT) add('mdi:skip-next', 'Next', 'media_next_track');
    }
    if (!slider && f & (FEATURE.VOLUME_SET | FEATURE.VOLUME_STEP)) { controls.append(el('span', 'gap')); add('mdi:volume-minus', 'Quieter', 'volume_down'); add('mdi:volume-plus', 'Louder', 'volume_up'); }
    text.append(controls); node.append(art, text);
    if (p.ma && this.config.music) {
      art.classList.add('open'); art.setAttribute('role', 'button'); art.setAttribute('tabindex', '0'); art.setAttribute('aria-label', `Choose music for ${p.name}`);
      node.addEventListener('click', (e) => { if (!e.target.closest('button, .slide, .vol')) this.openMusic(p); });
      art.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.openMusic(p); });
    } else if (this.config.tvs.some((x) => x.entity === p.entity)) {
      art.classList.add('open'); art.setAttribute('role', 'button'); art.setAttribute('tabindex', '0'); art.setAttribute('aria-label', `Open ${p.name}`);
      node.addEventListener('click', (e) => { if (!e.target.closest('button')) this.openTv(p); }); art.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.openTv(p); });
    }
    return node;
  }

  /* Favourite lights, on top of the Lights page. Kept in Home Assistant for the signed-in user, like the music pins. */
  /* What a tile says on the right: 60%, On, Heat 22°, Playing. */
  tileText(kind, s, on, pct) {
    const a = s.attributes; const word = (x) => { const t = String(x).replace(/_/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
    if (kind === 'climate') return on ? `${word(s.state)}${a.temperature != null ? ` ${Math.round(a.temperature * 2) / 2}°` : ''}` : 'Off';
    if (kind === 'media_player') return on ? 'Playing' : isLive(s) ? 'Paused' : ['off', 'standby'].includes(s.state) ? 'Off' : 'Idle';
    if (!on) return 'Off'; if (kind === 'fan') return a.percentage ? `${Math.round(a.percentage)}%` : 'On';
    return pct === null ? 'On' : `${pct}%`;
  }

  /* Rooms page. `status:` entities show beside the room's name; ones that don't answer are left out. */
  roomNote(g) {
    return (g.status || []).map((id) => {
      const s = this._hass.states[id]; if (!s || ['unavailable', 'unknown'].includes(s.state)) return ''; const a = s.attributes; const deg = (v) => (v == null || v === '' || Number.isNaN(Number(v)) ? '' : `${Math.round(Number(v))}°`);
      if (id.startsWith('climate.')) return [deg(a.current_temperature), a.current_humidity != null ? `${Math.round(a.current_humidity)}%` : ''].filter(Boolean).join(' · ');
      if (id.startsWith('binary_sensor.')) return `Door ${s.state === 'on' ? 'open' : 'closed'}`;
      return a.device_class === 'temperature' ? deg(s.state) : `${s.state}${a.unit_of_measurement || ''}`;
    }).filter(Boolean).join(' · ');
  }
  roomLights(g) { return g ? g.items.filter((l) => l.light || l.entity.startsWith('light.')).map((l) => l.entity) : []; }
  renderRooms() {
    if (!this.roomPage || this.current !== 'lights') return;
    for (const { note, g, more } of this.roomNotes) setText(note, [this.roomNote(g), more && !this.pick ? `${more} more` : ''].filter(Boolean).join(' · '));
    if (this.room) { setText(this.roomInfo, this.roomNote(this.room)); this.roomInfo.hidden = !this.roomInfo.textContent; }
    this.roomOff.hidden = !this.room || !this.roomLights(this.room).some((id) => (this._hass.states[id] || {}).state === 'on');
  }
  /* One room with everything in it, or null for the list again (at the place it was left). */
  openRoom(g) {
    if (g === null && this.room === null && !this.roomList.hidden && this.roomBack.hidden) return;
    if (g) this.roomTop = this.roomList.scrollTop; this.room = g; this.lights = this.lights.filter((x) => !x.inRoom);
    setText(this.roomTitle, g ? g.name : 'Rooms'); this.roomBack.hidden = !g; this.roomList.hidden = Boolean(g); this.roomBody.hidden = !g; this.pickEdit.hidden = Boolean(g); this.roomOff.hidden = true;
    if (!g) { this.roomBody.replaceChildren(); this.roomList.scrollTop = this.roomTop || 0; return; }
    const groups = el('div', 'groups'); this.roomInfo = el('div', 'none info'); groups.append(this.roomInfo); const kind = (l) => l.entity.split('.')[0]; const lit = this.roomLights(g);
    const parts = [['Lights', (l) => lit.includes(l.entity)], ['Comfort', (l) => ['climate', 'fan', 'humidifier'].includes(kind(l))], ['TV and music', (l) => kind(l) === 'media_player'], ['Plugs', () => true]]; let left = g.items;
    for (const [name, test] of parts) {
      const mine = left.filter(test); left = left.filter((l) => !mine.includes(l)); if (!mine.length) continue;
      const box = el('div', 'group'); const set = el('div', 'set'); box.append(el('h3', '', name), set); groups.append(box); for (const l of mine) { const slot = this.makeLight(l, set); slot.inRoom = true; this.lights.push(slot); }
    }
    this.roomBody.replaceChildren(groups); this.roomBody.scrollTop = 0; this.touched = Date.now(); if (this._hass) this.update();
  }

  /* Picking: Favourites (top of Rooms) and the cards on Home. Both are kept in Home Assistant, per user. */
  async readList(key) { const x = await this._hass.callWS({ type: 'frontend/get_user_data', key }); return Array.isArray(x && x.value) ? x.value : []; }
  async loadFavs() { this.favs = []; try { this.favs = await this.readList(FAVS_KEY); this.drawPicks(); } catch (err) { console.warn('kitchen-card: favourites', err); } }
  async loadHome() { this.homePicks = []; try { this.homePicks = await this.readList(HOME_KEY); this.drawHome(); this.drawPicks(); } catch (err) { console.warn('kitchen-card: home cards', err); } }
  anyItem(id) { const l = this.stars.map((x) => x.light).find((x) => x.entity === id) || this.config.lights.find((x) => x.entity === id); return l && { ...l, name: l.label || l.name }; }
  homeIds(picks = this.homePicks) { const own = (picks || []).filter((id) => this.anyItem(id)); return own.length ? own.slice(0, HOME_MAX) : this.config.lights.map((l) => l.entity); }
  drawHome() {
    const ids = this.homeIds(); const key = ids.join(); if (key === this.homeKey) return; this.homeKey = key; this.lights = this.lights.filter((x) => !x.home); this.homeLights.replaceChildren(); this.homeLights.hidden = !ids.length;
    const own = new Map(this.config.lights.map((l) => [l.entity, l])); for (const id of ids) { const slot = this.makeLight(own.get(id) || this.anyItem(id), this.homeLights); slot.home = true; this.lights.push(slot); }
    if (this._hass) this.update();
  }
  addStar(slot) {
    const star = el('button', 'star'); star.append(icon('mdi:star-outline')); slot.node.append(star); this.stars.push({ star, light: slot.light });
    star.addEventListener('click', async () => {
      if (!this.pick || this.saving) return; const home = this.pick === 'home'; const id = slot.light.entity; this.saving = true;
      try {
        const key = home ? HOME_KEY : FAVS_KEY; const saved = await this.readList(key); const old = home ? this.homeIds(saved) : saved; const has = old.includes(id);
        if (home && !has && old.length >= HOME_MAX) { this.homePicks = saved; this.drawPicks(`Home holds ${HOME_MAX} cards. Tap one of the marked ones to take it off first.`); }
        else if (home && has && old.length === 1) this.drawPicks('Home keeps at least one card. Add another before taking this one off.');
        else {
          const value = has ? old.filter((x) => x !== id) : [...old, id]; await this._hass.callWS({ type: 'frontend/set_user_data', key, value });
          if (home) { this.homePicks = value; this.drawHome(); } else this.favs = value; this.drawPicks();
        }
      } catch (err) { console.warn('kitchen-card: picks', err); this.drawPicks("Couldn't save that. Try again."); }
      this.saving = false;
    });
  }
  /* Swap a picked card with its neighbour. Saved cards that no longer exist are kept, at the end. */
  async movePick(id, step) {
    if (!this.pick || this.saving) return; const home = this.pick === 'home'; const key = home ? HOME_KEY : FAVS_KEY; this.saving = true;
    try {
      const saved = await this.readList(key); const ids = home ? this.homeIds(saved) : saved.filter((x) => this.anyItem(x)); const i = ids.indexOf(id); const j = i + step;
      if (i >= 0 && ids[j]) { [ids[i], ids[j]] = [ids[j], ids[i]]; const value = [...ids, ...saved.filter((x) => !ids.includes(x))]; await this._hass.callWS({ type: 'frontend/set_user_data', key, value }); if (home) { this.homePicks = value; this.drawHome(); } else this.favs = value; }
      this.drawPicks();
    } catch (err) { console.warn('kitchen-card: move', err); this.drawPicks("Couldn't save that. Try again."); }
    this.saving = false;
  }
  setPick(mode) {
    this.pick = mode; this.roomPage.classList.toggle('editing', Boolean(mode)); this.pickBox.hidden = !mode; this.pickHint.hidden = !mode;
    for (const { id, b } of this.pickModes) { b.classList.toggle('on', id === mode); b.setAttribute('aria-pressed', String(id === mode)); }
    this.pickEdit.replaceChildren(el('span', '', mode ? 'Done' : 'Edit'), icon(mode ? 'mdi:check' : 'mdi:pencil-outline')); this.drawPicks(); if (this._hass) this.renderRooms();
  }
  drawPicks(message) {
    if (!this.roomPage) return; const favs = this.favs || []; const home = this.pick === 'home'; const chosen = home ? this.homeIds() : favs; const where = home ? 'Home' : 'Favourites'; const pic = home ? 'mdi:home' : 'mdi:star';
    for (const { star, light } of this.stars) { const on = chosen.includes(light.entity); star.classList.toggle('on', on); star.replaceChildren(icon(on ? pic : `${pic}-outline`)); star.setAttribute('aria-label', `${on ? 'Remove' : 'Add'} ${light.label || light.name} ${on ? 'from' : 'to'} ${where}`); star.setAttribute('aria-pressed', String(on)); }
    setText(this.pickHint, message || (home ? `Tap the cards you want on Home: ${chosen.length} of ${HOME_MAX}. Use the arrows to change the order.` : 'Tap the cards you want in Favourites. Use the arrows to change the order.'));
    const list = chosen.map((id) => this.anyItem(id)).filter(Boolean); this.favBox.hidden = !list.length; this.favBox.classList.toggle('pair', home); const key = `${this.pick}|${list.map((l) => l.entity).join()}`; if (key === this.favKey && this.favBox.childElementCount) return; this.favKey = key;
    this.lights = this.lights.filter((x) => !x.fav); const set = el('div', 'set'); this.favBox.replaceChildren(el('h3', '', home ? 'On Home now' : 'Favourites'), set);
    list.forEach((l, i) => {
      const slot = this.makeLight(l, set); slot.fav = true; this.lights.push(slot); if (!this.pick) return;
      const mover = el('div', 'mover'); for (const [step, ic, word] of [[-1, 'mdi:chevron-left', 'earlier'], [1, 'mdi:chevron-right', 'later']]) { const b = el('button', 'round'); b.append(icon(ic)); b.disabled = !list[i + step]; b.setAttribute('aria-label', `Move ${l.name} ${word}`); b.addEventListener('click', () => this.movePick(l.entity, step)); mover.append(b); }
      slot.node.append(mover);
    });
    if (this._hass) this.update();
  }

  /* Media page: one card per TV with pause, volume and power. No remote buttons (arrows, home) on purpose. Power puts the Apple TV to sleep or wakes it; the TV follows over HDMI. */
  renderTvs() {
    const list = this.config.tvs.map((p) => ({ p, s: this._hass.states[p.entity] })).filter(({ s }) => s);
    const key = JSON.stringify(list.map(({ p, s }) => { const a = s.attributes; return [p.entity, s.state, a.media_title, a.media_artist, a.media_series_title, a.media_album_name, a.app_name, a.entity_picture, a.supported_features]; }));
    if (key === this.tvKey) return; this.tvKey = key;
    this.tvBox.classList.toggle('three', list.length > 2);
    this.tvBox.replaceChildren(...list.map(({ p, s }) => {
      const a = s.attributes; const gone = ['unavailable', 'unknown'].includes(s.state); const off = ['off', 'standby'].includes(s.state); const on = ['playing', 'buffering'].includes(s.state); const busy = on || s.state === 'paused';
      const card = el('div', `panel tv${gone || off ? ' quiet' : ''}`); const head = el('div', 'tvtop'); const art = el('div', 'art'); const fallback = () => art.replaceChildren(icon('mdi:television'));
      if (busy && a.entity_picture) { const img = el('img'); img.alt = ''; img.addEventListener('error', fallback); img.src = this.url(a.entity_picture); art.append(img); } else fallback();
      const text = el('div', 'text'); const title = gone ? 'Unavailable' : off ? 'Off' : (busy && a.media_title) || a.app_name || 'On';
      const sub = busy ? a.media_series_title || a.media_album_name || a.media_artist || '' : ''; const app = a.app_name && a.app_name !== title ? a.app_name : '';
      text.append(el('div', 'where', p.name), el('div', 'title', title)); const line = [sub, app, s.state === 'paused' ? 'Paused' : ''].filter(Boolean).join(' \u00b7 '); if (line) text.append(el('div', 'sub', line));
      const controls = el('div', 'controls'); const add = (ic, label, service, main) => { const b = el('button', `round${main ? ' main' : ''}`); b.append(icon(ic)); b.setAttribute('aria-label', `${label}, ${p.name}`); b.addEventListener('click', () => this.call('media_player', service, p.entity)); controls.append(b); };
      if (busy) add(on ? 'mdi:pause' : 'mdi:play', on ? 'Pause' : 'Play', on ? 'media_pause' : 'media_play', true);
      if (!gone && !off) { add('mdi:volume-minus', 'Quieter', 'volume_down'); add('mdi:volume-plus', 'Louder', 'volume_up'); }
      text.append(controls); head.append(art, text); card.append(head);
      const f = a.supported_features || 0; if (!gone && f & (off ? 128 : 256)) { const b = el('button', `round power${busy && a.entity_picture ? ' over' : ''}`); b.append(icon('mdi:power')); b.setAttribute('aria-label', `${off ? 'Turn on' : 'Turn off'}, ${p.name}`); b.addEventListener('click', () => { b.disabled = true; setTimeout(() => { b.disabled = false; }, 3000); this.call('media_player', off ? 'turn_on' : 'turn_off', p.entity); }); head.append(b); }
      card.classList.add('open'); art.setAttribute('role', 'button'); art.setAttribute('tabindex', '0'); art.setAttribute('aria-label', `Open ${p.name}`); card.addEventListener('click', (e) => { if (!e.target.closest('button')) this.openTv(p); }); art.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.openTv(p); });
      return card;
    }));
  }

  /* What is on Plex, from a read-only Home Assistant shell command. Asked for only while the Media page is open. */
  async loadPlex() {
    if (!this.plexBox || Date.now() - this.plexAt < PLEX_REFRESH_MS) return; this.plexAt = Date.now(); const box = this.plexBox;
    try {
      const [domain, service] = this.config.plex.split('.'); const res = ((await this._hass.callService(domain, service, {}, undefined, false, true)) || {}).response || {};
      if (res.returncode) throw new Error(res.stderr || 'failed'); const list = JSON.parse(res.stdout); if (box !== this.plexBox) return;
      /* More than three: the TVs shrink so two rows fit. */ this.tvBox.classList.toggle('slim', list.length > 3);
      if (!list.length) { box.replaceChildren(el('div', 'none', 'Nobody is watching')); return; }
      box.className = `streams${list.length > 2 ? ' many' : ' big'}`; const posters = new Map();
      box.replaceChildren(...list.map((x) => {
        const node = el('div', 'stream'); const art = el('div', 'poster'); const fallback = () => art.replaceChildren(icon('mdi:movie-open-outline'));
        if (/^data:image\//.test(x.poster || '')) { /* Same picture as last time: keep it, so it doesn't blink. */ const img = (this.posters && this.posters.get(x.poster) && !posters.has(x.poster) && this.posters.get(x.poster)) || el('img'); if (!img.src) { img.alt = ''; img.src = x.poster; } img.onerror = fallback; posters.set(x.poster, img); art.append(img); } else fallback();
        const text = el('div', 'text'); const bar = el('div', 'prog'); const fill = el('i'); fill.style.width = `${Math.min(100, Math.max(0, x.progress))}%`; bar.append(fill);
        const left = x.live ? 'Live' : `${x.state === 'paused' ? 'Paused \u00b7 ' : ''}${x.left} min left`;
        text.append(el('div', 'title', x.title)); if (x.sub) text.append(el('div', 'sub', x.sub)); if (x.summary) text.append(el('div', 'about', x.summary));
        text.append(el('div', 'who', [x.user, x.device].filter(Boolean).join(' on '))); if (!x.live) text.append(bar); text.append(el('div', 'sub', left)); node.append(art, text); return node;
      })); this.posters = posters;
    } catch (err) { console.warn('kitchen-card: plex', err); if (box === this.plexBox) box.replaceChildren(el('div', 'none', "Couldn't reach Plex's activity list")); }
  }

  renderSpeakers() {
    const list = this.config.speakers.map((p) => { const x = this.source(p); const g = this.linked(p); if (!g) return x; return g.leads ? { p: { ...x.p, name: g.names.join(' + ') }, s: x.s } : { p: { ...x.p, entity: p.ma, follows: g.lead }, s: this._hass.states[p.ma] }; }).filter(({ s }) => s);
    const key = JSON.stringify(list.map(({ p, s }) => { const a = s.attributes; return [p.entity, p.name, p.follows, s.state, isLive(s), a.media_title, a.media_artist, a.media_album_name, a.app_name, a.entity_picture, a.supported_features, this.slides(a)]; }));
    if (key !== this.speakerKey && !this.sliding) {
      this.speakerKey = key; this.sliders.clear();
      this.speakerBox.replaceChildren(...list.map(({ p, s }) => {
        const a = s.attributes; const box = el('div', `speaker${isLive(s) ? '' : ' quiet'}`); const hasVolume = this.slides(a); if (hasVolume) box.classList.add('slim'); box.append(this.playerNode(p, s, hasVolume));
        if (hasVolume) {
          const { row, range } = this.volumeRow(p.entity, p.name); box.append(row); this.sliders.set(p.entity, range);
        }
        return box;
      }));
    }
    this.syncVolumes(this.sliders);
  }

  slides(a) { return a.volume_level != null && Boolean(a.supported_features & FEATURE.VOLUME_SET); }
  /* `ids` adds - and + buttons. Linked speakers move together and keep the difference between them. */
  volumeRow(id, name, ids) {
    const level = (x) => { const s = this._hass.states[x]; return Math.round(((s && s.attributes.volume_level) || 0) * 100); }; let from = null;
    const send = (v) => {
      if (!ids || ids.length < 2) return this._hass.callService('media_player', 'volume_set', { volume_level: v / 100 }, { entity_id: id });
      return Promise.all(ids.map((x) => this._hass.callService('media_player', 'volume_set', { volume_level: Math.min(100, Math.max(0, (from.get(x) || 0) + v - from.get(id))) / 100 }, { entity_id: x })));
    };
    const row = el('div', 'vol'); const { wrap, range } = slider(`Volume, ${name}`);
    /* The sound follows the finger: one command at a time, always the newest value, at most four a second. */
    let busy = false; let sent = null; let timer;
    const push = async () => {
      clearTimeout(timer); if (busy || range.value === sent) return; busy = true; sent = range.value;
      try { await Promise.all([send(Number(sent)), new Promise((done) => { setTimeout(done, 250); })]); } catch (err) { console.warn('kitchen-card: volume', err); }
      busy = false; if (range.value !== sent && (this.sliding === id || (this.hold && this.hold.id === id && Date.now() < this.hold.until))) push();
    };
    range.addEventListener('input', () => { if (this.sliding !== id || !from) from = new Map([id, ...(ids || [])].map((x) => [x, level(x)])); this.sliding = id; this.touched = Date.now(); push(); });
    range.addEventListener('change', () => { this.sliding = null; this.hold = { id, until: Date.now() + 2500 }; push(); });
    const step = (ic, label, service) => { const b = el('button', 'nudge'); b.append(icon(ic)); b.setAttribute('aria-label', `${label}, ${name}`); b.addEventListener('click', () => { this.hold = null; this.call('media_player', service, ids || [id]); }); return b; };
    row.append(step('mdi:volume-low', 'Quieter', 'volume_down'), wrap, step('mdi:volume-high', 'Louder', 'volume_up')); return { row, range };
  }

  syncVolumes(sliders) {
    for (const [id, range] of sliders) {
      if (this.sliding === id || (this.hold && this.hold.id === id && Date.now() < this.hold.until)) continue;
      const v = String(Math.round((this._hass.states[id].attributes.volume_level || 0) * 100)); setRange(range, v);
    }
  }

  eventsOn(from, to, list = this.events) { return list.filter((e) => e.start < to && (e.end > from || (+e.end === +e.start && e.start >= from))); }
  timeLabel(e, from, to, lang) { return e.allDay || (e.start <= from && e.end >= to) ? 'All day' : e.start < from ? `Until ${this.clockText(e.end, lang)}` : this.clockText(e.start, lang); }

  renderWeek() {
    if (!this.week) return; const key = `${this.loaded}|${Math.floor(Date.now() / 60000)}`; if (key === this.weekKey && this.week.childElementCount) return; this.weekKey = key;
    if (!this.events) { this.week.replaceChildren(el('div', 'none', this.calError ? "Couldn't load the calendars" : 'Loading calendar')); return; }
    const lang = (this._hass.locale && this._hass.locale.language) || undefined;
    this.week.replaceChildren(...[0, 1, 2, 3, 4, 5, 6].map((i) => {
      const from = dayStart(i); const to = dayStart(i + 1); const box = el('div', `wday${i ? '' : ' today'}`);
      box.append(el('h3', '', i ? new Intl.DateTimeFormat(lang, { weekday: 'short' }).format(from) : 'Today'), el('div', 'num', String(from.getDate())));
      for (const e of this.eventsOn(from, to)) { const n = el('div', `item${e.end < new Date() ? ' past' : ''}`, e.title); n.style.borderColor = e.color || 'var(--active)'; n.prepend(el('time', '', this.timeLabel(e, from, to, lang))); box.append(n); }
      return box;
    }));
  }

  /* Every calendar's events between two dates, or null when none of them answered. */
  async fetchEvents(from, to) {
    const { calendars } = this.config; const q = `start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`; let failed = 0;
    const lists = await Promise.all(calendars.map(async (cal) => {
      try { return (await this._hass.callApi('GET', `calendars/${cal.entity}?${q}`)).map((e) => ({ title: e.summary || 'Busy', start: eventDate(e.start), end: eventDate(e.end), allDay: !e.start.dateTime, color: cal.color })); }
      catch (err) { failed += 1; console.warn('kitchen-card: calendar', cal.entity, err); return []; }
    }));
    if (failed === calendars.length) return null; const seen = new Set();
    return lists.flat().filter((e) => { const k = `${e.title}|${+e.start}|${+e.end}`; if (seen.has(k)) return false; seen.add(k); return true; }).sort((x, y) => Number(y.allDay) - Number(x.allDay) || x.start - y.start);
  }

  /* Calendar page: this week, or a whole month. The choice is remembered on the device. */
  setCalMode(mode) {
    this.calMode = mode === 'month' ? 'month' : 'week'; this.monthStep = 0; try { localStorage.setItem(CAL_MODE_KEY, this.calMode); } catch (err) { /* storage off */ }
    const month = this.calMode === 'month'; this.week.hidden = month; this.month.hidden = !month; this.monthNav.hidden = !month;
    for (const { id, b } of this.calModes) { b.classList.toggle('on', id === this.calMode); b.setAttribute('aria-pressed', String(id === this.calMode)); }
    if (this._hass && this.current === 'week') this.renderCalPage(); else if (!month) setText(this.calTitle, 'This week');
  }
  renderCalPage() { if (this.calMode === 'month') this.renderMonth(); else { setText(this.calTitle, 'This week'); this.renderWeek(); } }

  renderMonth() {
    const lang = (this._hass.locale && this._hass.locale.language) || undefined; const now = new Date(); const first = new Date(now.getFullYear(), now.getMonth() + this.monthStep, 1); const y = first.getFullYear(); const m = first.getMonth();
    const lead = (first.getDay() - (this._hass.locale && this._hass.locale.first_weekday === 'monday' ? 1 : 0) + 7) % 7; const rows = Math.ceil((lead + new Date(y, m + 1, 0).getDate()) / 7); const day = (i) => new Date(y, m, 1 - lead + i);
    const id = `${y}-${m}`; let slot = this.months.get(id); if (!slot) { slot = { at: 0, events: null }; this.months.set(id, slot); }
    if (Date.now() - slot.at > CALENDAR_REFRESH_MS) {
      slot.at = Date.now(); slot.error = false;
      this.fetchEvents(day(0), day(rows * 7)).then((list) => { if (list) slot.events = list; else slot.error = true; slot.version = (slot.version || 0) + 1; if (this.current === 'week' && this.calMode === 'month') this.renderMonth(); });
    }
    setText(this.calTitle, new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric' }).format(first)); this.monthToday.hidden = !this.monthStep;
    const key = `${id}|${slot.version}|${dayStart().getTime()}`; if (key === this.monthKey) return; this.monthKey = key; const most = rows > 5 ? 2 : 3;
    const names = el('div', 'names'); for (let i = 0; i < 7; i += 1) names.append(el('span', '', new Intl.DateTimeFormat(lang, { weekday: 'short' }).format(day(i))));
    const grid = el('div', 'days'); grid.style.gridTemplateRows = `repeat(${rows}, minmax(0,1fr))`;
    for (let i = 0; i < rows * 7; i += 1) {
      const from = day(i); const to = day(i + 1); const list = slot.events ? this.eventsOn(from, to, slot.events) : []; const today = +from === +dayStart();
      const box = el('button', `mday${from.getMonth() === m ? '' : ' other'}${today ? ' today' : to <= now ? ' past' : ''}`); box.append(el('span', 'num', String(from.getDate())));
      const shown = list.length > most ? most - 1 : list.length;
      for (const e of list.slice(0, shown)) { const n = el('span', 'chip', e.title); n.style.borderColor = e.color || 'var(--active)'; box.append(n); }
      if (list.length > shown) box.append(el('span', 'extra', `+${list.length - shown} more`));
      box.setAttribute('aria-label', `${new Intl.DateTimeFormat(lang, { weekday: 'long', month: 'long', day: 'numeric' }).format(from)}, ${list.length} event${list.length === 1 ? '' : 's'}`);
      box.addEventListener('click', () => this.openDay(from, to, list, lang)); grid.append(box);
    }
    this.month.replaceChildren(names, grid); if (!slot.events) this.month.append(el('div', 'none', slot.error ? "Couldn't load the calendars" : 'Loading'));
  }

  openDay(from, to, list, lang) {
    this.closeCamera(); const d = el('dialog', 'daybox'); this.dialog = d; const bar = el('div', 'bar'); const close = el('button', 'round'); close.append(icon('mdi:close')); close.setAttribute('aria-label', 'Close'); close.addEventListener('click', () => this.closeCamera());
    bar.append(el('h3', '', new Intl.DateTimeFormat(lang, { weekday: 'long', month: 'long', day: 'numeric' }).format(from)), close); const body = el('div', 'daylist'); if (!list.length) body.append(el('div', 'none', 'Nothing planned'));
    for (const e of list) { const row = el('div', 'event'); const dot = el('i'); dot.style.background = e.color || 'var(--active)'; row.append(dot, el('time', '', this.timeLabel(e, from, to, lang)), el('b', '', e.title)); body.append(row); }
    d.append(bar, body); d.addEventListener('click', (e) => { if (e.target === d) this.closeCamera(); }); d.addEventListener('close', () => { if (this.dialog === d) this.closeCamera(); });
    this.page.append(d); d.showModal(); this.closeTimer = setTimeout(() => this.closeCamera(), GO_HOME_MS);
  }

  async loadCalendars() {
    const c = this.config; if (!this._hass || !c || !c.calendars.length || document.visibilityState !== 'visible') return;
    const run = (this.calRun = (this.calRun || 0) + 1);
    const list = await this.fetchEvents(dayStart(), dayStart(7)); if (run !== this.calRun) return;
    if (!list) { if (!this.events) { this.calError = true; this.calKey = null; this.renderCalendar(); } return; }
    this.calError = false; this.events = list;
    this.calKey = null; this.loaded = Date.now(); this.renderCalendar(); if (this.current === 'week') this.renderCalPage();
  }

  renderCalendar() {
    if (!this.cal || this.cal.hidden) return;
    const days = 5; const minute = Math.floor(Date.now() / 60000);
    const key = `${days}|${minute}`; if (key === this.calKey) return; this.calKey = key;
    if (!this.events) { this.cal.replaceChildren(el('div', 'none', this.calError ? "Couldn't load the calendars" : 'Loading calendar')); return; }
    const lang = (this._hass && this._hass.locale && this._hass.locale.language) || undefined; const nodes = [];
    for (let i = 0; i < days; i += 1) {
      const from = dayStart(i); const to = dayStart(i + 1);
      const todays = this.eventsOn(from, to);
      if (i > 1 && !todays.length) continue;
      const box = el('div', `day${i > 1 ? ' later' : ''}`);
      box.append(el('h3', '', i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : new Intl.DateTimeFormat(lang, { weekday: 'long' }).format(from)));
      if (!todays.length) box.append(el('div', 'none', i === 0 ? 'Nothing on today' : 'Nothing planned'));
      for (const e of todays) {
        const row = el('div', `event${e.end < new Date() ? ' past' : ''}`); const dot = el('i'); dot.style.background = e.color || 'var(--active)';
        row.append(dot, el('time', '', this.timeLabel(e, from, to, lang)), el('b', '', e.title)); box.append(row);
      }
      nodes.push(box);
    }
    const top = this.cal.scrollTop; this.cal.replaceChildren(...nodes); this.cal.scrollTop = top;
  }
  clockText(d, lang) { return new Intl.DateTimeFormat(lang, { hour: 'numeric', minute: '2-digit' }).format(d); }

  refreshCameras() {
    if (!this._hass || !this.cams || document.visibilityState !== 'visible' || !this.isConnected) return;
    for (const slot of this.cams) {
      if (slot.page !== this.current) continue;
      const s = this._hass.states[slot.cam.entity];
      if (!s || s.state === 'unavailable' || !s.attributes.entity_picture) { slot.img.hidden = true; slot.off.hidden = false; setText(slot.off, 'Camera offline'); continue; }
      if (slot.busy && Date.now() - slot.busy < 30000) continue;
      const stamp = Date.now(); slot.busy = stamp; const next = new Image();
      next.onload = () => { if (slot.busy !== stamp) return; slot.busy = 0; slot.img.src = next.src; slot.img.hidden = false; slot.off.hidden = true; };
      next.onerror = () => { if (slot.busy !== stamp) return; slot.busy = 0; if (slot.img.hidden) setText(slot.off, 'No picture'); };
      next.src = this.url(`${s.attributes.entity_picture}&width=640&height=360&t=${stamp}`);
    }
  }

  async openCamera(cam) {
    this.closeCamera();
    const d = el('dialog'); this.dialog = d; const bar = el('div', 'bar'); const pills = el('div', 'pills'); const live = el('div', 'live');
    const close = el('button', 'round'); close.append(icon('mdi:close')); close.setAttribute('aria-label', 'Close camera'); close.addEventListener('click', () => this.closeCamera());
    bar.append(pills, close); d.append(bar, live);
    d.addEventListener('click', (e) => { if (e.target === d) this.closeCamera(); }); d.addEventListener('close', () => { if (this.dialog === d) this.closeCamera(); });
    this.page.append(d); d.showModal();
    const show = async (target) => {
      this.wanted = target.entity;
      pills.replaceChildren(...this.config.cameras.map((x) => { const b = el('button', `pill${x === target ? ' on' : ''}`, x.name); b.addEventListener('click', () => show(x)); return b; }));
      clearTimeout(this.closeTimer); this.closeTimer = setTimeout(() => this.closeCamera(), CAMERA_CLOSE_MS);
      this.liveCard = null; live.replaceChildren();
      try {
        const helpers = await window.loadCardHelpers(); if (this.dialog !== d || this.wanted !== target.entity) return;
        const card = helpers.createCardElement({ type: 'picture-entity', entity: target.entity, camera_view: 'live', show_name: false, show_state: false, tap_action: { action: 'none' }, hold_action: { action: 'none' } });
        card.hass = this._hass; this.liveCard = card; live.replaceChildren(card);
      } catch (err) { console.warn('kitchen-card: live view', err); this.closeCamera(); this.moreInfo(target.entity); }
    };
    await show(cam);
  }
  /* ---- Music Assistant: pick a speaker, then browse or search Apple Music. ---- */
  async ask(service, data, entity) {
    const res = await this._hass.callService('music_assistant', service, entity ? data : { config_entry_id: this.config.music, ...data }, entity ? { entity_id: entity } : undefined, false, true);
    return (res && res.response) || {};
  }

  /* An app's own page (Music Assistant) over the kitchen screen, so there is always a Back button, also in kiosk mode.
     Same steps as Home Assistant's own app page: ask for the address, get a session cookie, keep the session alive. */
  async openApp(slug, title) {
    this.closeCamera();
    const d = el('dialog', 'app'); this.dialog = d; const bar = el('div', 'bar');
    const back = el('button', 'pill back'); back.append(icon('mdi:chevron-left'), el('span', '', 'Back')); back.addEventListener('click', () => this.closeCamera());
    bar.append(back, el('strong', '', title)); const wait = el('div', 'none', 'Opening\u2026'); d.append(bar, wait);
    d.addEventListener('close', () => { if (this.dialog === d) this.closeCamera(); });
    const alive = () => { if (this.dialog !== d) return; this.touched = Date.now(); clearTimeout(this.closeTimer); this.closeTimer = setTimeout(() => this.closeCamera(), APP_CLOSE_MS); };
    this.page.append(d); d.showModal(); alive();
    const session = async () => { const x = await this._hass.callWS({ type: 'supervisor/ingress/session', slug }); document.cookie = `ingress_session=${x.session};path=/api/hassio_ingress/;SameSite=Strict${location.protocol === 'https:' ? ';Secure' : ''}`; return x.session; };
    try {
      const info = await this._hass.callWS({ type: 'supervisor/ingress/info', slug }); let id = await session(); if (this.dialog !== d) return;
      if (!info.ingress_url) throw new Error('no page');
      this.appTimer = setInterval(async () => { try { await this._hass.callWS({ type: 'supervisor/ingress/validate_session', session: id }); } catch (err) { try { id = await session(); } catch (e) { /* tried again in a minute */ } } }, 60000);
      const frame = el('iframe'); frame.title = title; frame.allow = 'fullscreen; autoplay';
      /* Same address as Home Assistant, so touches inside the page can be seen and keep it open. */
      frame.addEventListener('load', () => { try { for (const n of ['pointerdown', 'keydown', 'scroll']) frame.contentWindow.addEventListener(n, alive, { passive: true, capture: true }); } catch (err) { /* closes after the time limit instead */ } });
      frame.src = info.ingress_url; wait.replaceWith(frame);
    } catch (err) { console.warn('kitchen-card: app page', err); wait.textContent = `${title} didn't open. Go back and try again.`; }
  }

  /* The big player for a TV: artwork, progress, 10 s back, pause, 30 s on, volume and power. Looks like the music one. */
  openTv(first) {
    this.closeCamera(); const d = el('dialog', 'music full bigtv'); this.dialog = d; const tvs = this.config.tvs.filter((p) => this._hass.states[p.entity]); let tv = tvs.find((p) => p.entity === first.entity) || tvs[0]; if (!tv) return;
    const alive = () => { clearTimeout(this.closeTimer); this.closeTimer = setTimeout(() => this.closeCamera(), CAMERA_CLOSE_MS); this.touched = Date.now(); };
    const bar = el('div', 'bar'); const pills = el('div', 'pills'); const close = el('button', 'round'); close.append(icon('mdi:close')); close.setAttribute('aria-label', 'Close'); close.addEventListener('click', () => this.closeCamera()); bar.append(pills, close);
    const hero = el('div', 'hero'); d.append(bar, hero); let clock = null; let nowKey = null;
    d.addEventListener('click', (e) => { alive(); if (e.target === d) this.closeCamera(); }); d.addEventListener('close', () => { if (this.dialog === d) this.closeCamera(); });
    const place = () => Math.min(clock.length, Math.max(0, clock.at + (clock.since ? (Date.now() - clock.since) / 1000 : 0)));
    const drawClock = () => {
      const fill = hero.querySelector('.prog i'); if (!clock || !fill) return; const at = place(); const two = (x) => String(Math.floor(x)).padStart(2, '0');
      const time = (x) => (x >= 3600 ? `${Math.floor(x / 3600)}:${two((x % 3600) / 60)}` : Math.floor(x / 60)) + `:${two(x % 60)}`; fill.style.width = `${(at / clock.length) * 100}%`; const [l, rest] = hero.querySelectorAll('.times span'); setText(l, time(at)); setText(rest, `-${time(clock.length - at)}`);
    };
    const drawTabs = () => pills.replaceChildren(...tvs.map((p) => { const b = el('button', `pill${p === tv ? ' on' : ''}`, p.name); b.setAttribute('aria-pressed', String(p === tv)); b.addEventListener('click', () => { tv = p; drawTabs(); this.musicNow(true); }); return b; })) || inView(pills);
    this.musicNow = (force) => {
      const s = this._hass.states[tv.entity]; if (!s) return; const a = s.attributes; const f = a.supported_features || 0; const gone = ['unavailable', 'unknown'].includes(s.state); const off = ['off', 'standby'].includes(s.state); const on = ['playing', 'buffering'].includes(s.state); const busy = on || s.state === 'paused';
      clock = busy && a.media_duration > 0 && a.media_position != null ? { length: a.media_duration, at: a.media_position, since: s.state === 'playing' ? new Date(a.media_position_updated_at || Date.now()).getTime() : null } : null;
      const key = [tv.entity, s.state, a.media_title, a.media_artist, a.media_series_title, a.media_album_name, a.media_season, a.media_episode, a.app_name, a.entity_picture, Boolean(clock), f].join('|'); if (key === nowKey && !force) { drawClock(); return; } nowKey = key;
      const art = el('div', 'art'); const fallback = () => { art.removeAttribute('style'); art.replaceChildren(icon('mdi:television')); };
      /* Posters are tall and stills are wide: the box takes the picture's own shape, so nothing is cut off. */
      if (busy && a.entity_picture) { const img = el('img'); img.alt = ''; img.addEventListener('error', fallback); img.addEventListener('load', () => { const r = img.naturalWidth / img.naturalHeight; if (r > 0) { art.style.aspectRatio = String(r); art.style.setProperty('--shape', r); art.style.width = `${Math.min(1, r) * 100}%`; } }); img.src = this.url(a.entity_picture); art.append(img); } else fallback();
      const cover = el('div', 'cover'); cover.append(art); const left = el('div', 'left'); left.append(cover);
      const title = gone ? 'Unavailable' : off ? 'Off' : (busy && a.media_title) || a.app_name || 'On'; const side = el('div', 'about-song'); const text = el('div', 'text'); text.append(el('div', 'where', tv.name), el('div', 'title', title));
      if (busy) { const show = a.media_series_title || a.media_album_name || a.media_artist; const nr = a.media_season && a.media_episode ? `S${a.media_season} E${a.media_episode}` : ''; const line = [show !== title && show, nr].filter(Boolean).join(' \u00b7 '); if (line) text.append(el('div', 'sub', line)); }
      const app = [!gone && !off && a.app_name !== title && a.app_name, s.state === 'paused' && 'Paused'].filter(Boolean).join(' \u00b7 '); if (app) text.append(el('div', 'sub', app)); side.append(text);
      if (clock) { const line = el('div', 'song'); const prog = el('div', 'prog'); prog.append(el('i')); const times = el('div', 'times'); times.append(el('span'), el('span')); line.append(prog, times); side.append(line); }
      const button = (ic, label, tap, main) => { const b = el('button', `round${main ? ' main' : ''}`); b.append(icon(ic)); b.setAttribute('aria-label', label); b.addEventListener('click', tap); return b; }; const send = (service) => () => this.call('media_player', service, tv.entity);
      const jump = (by) => () => { if (!clock) return; const to = Math.round(Math.min(clock.length - 1, Math.max(0, place() + by))); clock = { ...clock, at: to, since: clock.since && Date.now() }; drawClock(); this._hass.callService('media_player', 'media_seek', { seek_position: to }, { entity_id: tv.entity }); };
      const seek = clock && f & 2; const keys = el('div', 'keys');
      if (busy) { if (seek) keys.append(button('mdi:rewind-10', '10 seconds back', jump(-10))); keys.append(button(on ? 'mdi:pause' : 'mdi:play', on ? 'Pause' : 'Play', send(on ? 'media_pause' : 'media_play'), true)); if (seek) keys.append(button('mdi:fast-forward-30', '30 seconds on', jump(30))); side.append(keys); }
      const foot = el('div', 'foot'); const pill = (ic, name, service, hold) => { const b = el('button', 'pill jump'); b.append(icon(ic), el('span', '', name)); b.addEventListener('click', () => { if (hold) { b.disabled = true; setTimeout(() => { b.disabled = false; }, 3000); } this.call('media_player', service, tv.entity); }); foot.append(b); };
      if (!gone && !off) { pill('mdi:volume-minus', 'Quieter', 'volume_down'); pill('mdi:volume-plus', 'Louder', 'volume_up'); } if (!gone && f & (off ? 128 : 256)) pill('mdi:power', off ? 'Turn on' : 'Turn off', off ? 'turn_on' : 'turn_off', true);
      if (foot.children.length) side.append(foot); hero.replaceChildren(left, side); drawClock();
    };
    this.page.append(d); d.showModal(); alive(); drawTabs(); this.musicNow(true); this.appTimer = setInterval(drawClock, 1000);
  }

  /* Two faces: the big player (artwork, buttons, volume) and, one tap further, playlists and search. */
  openMusic(first) {
    this.closeCamera();
    const d = el('dialog', 'music'); this.dialog = d; const rooms = this.config.speakers.filter((p) => p.ma);
    let room = rooms.find((p) => p.ma === first.ma) || rooms[0]; let tab = 'playlist'; let turn = 0; let typing; let face = isLive(this.source(room).s) ? 'player' : 'browse'; let loaded = false;
    const alive = () => { clearTimeout(this.closeTimer); this.closeTimer = setTimeout(() => this.closeCamera(), CAMERA_CLOSE_MS); this.touched = Date.now(); };
    const bar = el('div', 'bar'); const pills = el('div', 'pills'); const close = el('button', 'round'); close.append(icon('mdi:close')); close.setAttribute('aria-label', 'Close music'); let fromPlayer = false; close.addEventListener('click', () => { if (face === 'browse' && fromPlayer) show('player'); else this.closeCamera(); }); const back = el('button', 'pill jump back'); back.append(icon('mdi:chevron-left'), el('span', '', 'Now playing')); back.addEventListener('click', () => show('player')); bar.append(back, pills, close);
    const hero = el('div', 'hero'); const volumes = new Map(); let clock = null;
    const now = el('div', 'now'); const to = el('div', 'to'); to.hidden = true; const find = el('div', 'find'); const box = el('input'); box.type = 'search'; box.placeholder = 'Search Apple Music'; box.setAttribute('aria-label', 'Search Apple Music'); box.autocomplete = 'off';
    const tabs = el('div', 'pills'); tabs.style.flex = '0 1 auto'; const list = el('div', 'list'); find.append(box, tabs); d.append(bar, hero, now, to, find, list);
    d.addEventListener('click', (e) => { alive(); if (e.target === d) this.closeCamera(); }); d.addEventListener('close', () => { if (this.dialog === d) this.closeCamera(); });
    list.addEventListener('scroll', alive, { passive: true });
    const fail = (err) => { console.warn('kitchen-card: music', err); list.replaceChildren(el('div', 'none', "Music Assistant didn't answer. Try again in a moment.")); };
    /* A failed tap keeps the list and says why on the row itself. */
    const refuse = (node, err) => { console.warn('kitchen-card: play', err); node.classList.remove('sent'); const text = node.querySelector('.text'); let note = text.querySelector('.why'); if (!note) { note = el('div', 'sub why'); text.append(note); } const said = String((err && err.message) || ''); note.textContent = /nothing to play|no playable/i.test(said) ? 'No songs in it yet' : said || "Couldn't play this"; setTimeout(() => note.remove(), 8000); };

    const queueShown = () => face === 'browse' && tab === 'queue' && !box.value.trim();
    const show = (next) => { face = next; if (next === 'player') fromPlayer = false; close.setAttribute('aria-label', fromPlayer ? 'Back to the player' : 'Close music'); d.classList.toggle('full', face === 'player'); to.hidden = true; box.blur(); this.musicNow(true); if (face === 'browse' && (!loaded || queueShown())) { loaded = true; load(); } };
    const drawRooms = () => pills.replaceChildren(...rooms.map((p) => { const b = el('button', `pill${p === room ? ' on' : ''}`, p.name); b.setAttribute('aria-pressed', String(p === room)); b.addEventListener('click', () => { room = p; to.hidden = true; drawRooms(); this.musicNow(true); if (queueShown()) load(); }); return b; })) || inView(pills);
    /* Send to = the music moves there. Merge = it plays on both, in step. Only for music Music Assistant plays itself. */
    const choose = (merge) => {
      const g = this.linked(room); const from = room; const word = merge ? 'Merge' : 'Send to'; if (!to.hidden && to.dataset.mode === word) { to.hidden = true; return; }
      to.dataset.mode = word; to.hidden = false; const label = el('span', '', merge ? 'Also play on' : 'Send to');
      const picks = rooms.filter((x) => x !== from && !(g && g.ids.includes(x.ma))).map((x) => {
        const state = this._hass.states[x.ma]; const b = el('button', 'pill', x.name); b.disabled = !state || state.state === 'unavailable';
        b.addEventListener('click', async () => {
          for (const y of picks) y.disabled = true; label.textContent = merge ? `Adding ${x.name}\u2026` : `Sending to ${x.name}\u2026`;
          try {
            if (merge) await this._hass.callService('media_player', 'join', { group_members: [x.ma] }, { entity_id: from.ma }, false);
            else { this.filling = (this.filling || 0) + 1; await this._hass.callService('music_assistant', 'transfer_queue', { source_player: from.ma, auto_play: true }, { entity_id: x.ma }, false); }
            if (this.dialog !== d) return; to.hidden = true; if (!merge && room === from) { room = x; drawRooms(); this.musicNow(true); if (queueShown()) load(); }
          } catch (err) { console.warn('kitchen-card: speakers', err); label.textContent = String((err && err.message) || '') || "That didn't work"; for (const y of picks) y.disabled = false; }
        }); return b;
      });
      to.replaceChildren(label, ...(picks.length ? picks : [el('span', '', 'no other speakers')]));
    };
    /* In place of the artwork: the list that is playing, the song's album, or the artist's albums. */
    const songs = el('div', 'tracks'); let view = 'art'; let recheck; let songsFor = null; let songTurn = 0; let shown = []; songs.addEventListener('scroll', alive, { passive: true });
    const nowOn = (player) => { const x = this._hass.states[player]; return (x && x.attributes) || {}; };
    const queueHead = async (player, data = {}) => (await this.ask('get_queue', data, player))[player] || {};
    const browse = async (player, type, uri) => { const x = await this._hass.callWS({ type: 'media_player/browse_media', entity_id: player, media_content_type: type, media_content_id: uri }); return (x && x.children) || []; };
    const play = (player, data) => this._hass.callService('music_assistant', 'play_media', data, { entity_id: player }, false);
    const markSong = (player, jump) => {
      const a = nowOn(player); const rows = [...songs.querySelectorAll('.track[data-uri]')]; const hit = rows.find((x) => x.dataset.uri === a.media_content_id) || rows.find((x) => x.dataset.name === a.media_title);
      for (const x of rows) { x.classList.toggle('on', x === hit); if (x === hit) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); }
      if (jump) songs.scrollTop = hit ? hit.offsetTop - (songs.clientHeight - hit.offsetHeight) / 2 : 0;
    };
    const songRow = (nr, name, sub, tap) => {
      const b = el('button', 'track'); const text = el('div', 'text'); text.append(el('div', 'title', name)); if (sub) text.append(el('div', 'sub', sub)); b.append(el('span', 'nr', String(nr)), text, icon('mdi:volume-high')); b.setAttribute('aria-label', `Play ${name}`);
      b.addEventListener('click', async () => { b.classList.add('sent'); setTimeout(() => b.classList.remove('sent'), 1200); try { await tap(); } catch (err) { refuse(b, err); } }); return b;
    };
    const bare = (title, by) => (by && title.startsWith(`${by} - `) ? title.slice(by.length + 3) : title);
    const albumRows = async (player, uri, by) => (await browse(player, 'album', uri)).map((t, i) => {
      const name = bare(t.title, by); const b = songRow(i + 1, name, '', () => { this.filling = (this.filling || 0) + 1; return play(player, { media_id: uri, media_type: 'album', start_item: t.media_content_id, enqueue: 'replace' }); }); b.dataset.uri = t.media_content_id; b.dataset.name = name; return b;
    });
    /* Home Assistant can't jump inside a queue, so the list is sent again from the tapped song on, with the earlier songs at the end.
       The first few go alone so the music starts at once; the rest follows in parts, unless something else is started meanwhile. */
    const playList = async (player, from, list = shown) => {
      const uris = [...list.slice(from), ...list.slice(0, from)]; const mine = this.filling = (this.filling || 0) + 1;
      await play(player, { media_id: uris.slice(0, 5), media_type: 'track', enqueue: 'replace', shuffle: false });
      for (let i = 5; i < uris.length && mine === this.filling; i += 40) await play(player, { media_id: uris.slice(i, i + 40), media_type: 'track', enqueue: 'add' });
    };
    /* For Apple Music songs outside the library the album's address is only its name, which can't be opened: look the album up. */
    const plain = (x) => String(x || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
    const albumUri = async (item) => {
      const { uri, name } = item.album; let end = uri.split('/').pop(); try { end = decodeURIComponent(end); } catch (err) { /* not encoded */ }
      if (!uri.endsWith(`://album/${name}`) && end !== name) return uri;
      const by = item.artists && item.artists[0] ? item.artists[0].name : '';
      const found = (await this.ask('search', { name: `${by} ${name}`.trim(), media_type: ['album'], limit: 10 })).albums || [];
      const theirs = found.filter((x) => (x.artists || []).some((y) => plain(y.name) === plain(by))); const hit = theirs.find((x) => plain(x.name + (x.version || '')) === plain(name)) || theirs.find((x) => plain(x.name) === plain(name)); return hit ? hit.uri : null;
    };
    /* The album search misses very new albums; the song search does know their songs. Apple numbers them in album order. */
    const albumSongs = async (item) => {
      const by = item.artists && item.artists[0] ? item.artists[0].name : ''; const { name } = item.album; const nr = (m) => Number(m.uri.split('/').pop()) || 0; const anyone = plain(by) === 'variousartists';
      const found = (await this.ask('search', { name: `${by} ${name}`.trim(), media_type: ['track'], limit: 25 })).tracks || [];
      const hits = found.filter((m) => m.album && plain(m.album.name) === plain(name) && (anyone || (m.artists || []).some((y) => plain(y.name).includes(plain(by))))); if (!hits.some((m) => m.uri === item.uri)) hits.push(item);
      return hits.sort((x, y) => nr(x) - nr(y));
    };
    const songNow = async (player, stale) => {
      let item = null;
      /* The queue can be a moment behind when the song has just changed. */
      for (let i = 0; i < 3; i += 1) { const q = await queueHead(player); if (stale()) return null; item = (q.current_item && q.current_item.media_item) || null; if (item && (item.uri === nowOn(player).media_content_id || item.name === nowOn(player).media_title)) break; await new Promise((ok) => setTimeout(ok, 700)); if (stale()) return null; }
      return item;
    };
    const fillSongs = async (player) => {
      const a = nowOn(player); const want = [view, player, view === 'album' ? [a.media_album_name, a.media_artist].join('|') : view === 'queue' ? a.media_content_id : ''].join('|');
      if (songsFor === want) { markSong(player); return; }
      const same = songsFor && songsFor.startsWith(`queue|${player}|`) && view === 'queue'; songsFor = want; const mine = ++songTurn; const stale = () => mine !== songTurn || this.dialog !== d;
      /* Same list, next song: only the highlight moves. */
      if (same && shown.includes(a.media_content_id)) { markSong(player); return; }
      const say = (text) => songs.replaceChildren(el('div', 'none', text)); say('Loading');
      try {
        if (view === 'queue') {
          const head = await queueHead(player); if (stale()) return; const offset = head.items > 500 ? Math.max(0, (head.current_index || 0) - 50) : 0;
          const full = await queueHead(player, { limit: 500, offset }); if (stale()) return;
          const items = (Object.values(full).find(Array.isArray) || []).map((q) => q.media_item).filter((m) => m && m.uri); shown = items.map((m) => m.uri);
          /* A playlist that has just been started is still being loaded: look again until it stops growing. */
          clearTimeout(recheck); const size = head.items; recheck = setTimeout(async () => { try { const x = await queueHead(player); if (!stale() && view === 'queue' && x.items > size) { songsFor = null; fillSongs(player); } } catch (err) { /* the list stays as it is */ } }, 2500);
          /* One album only: show all of it, also the songs before the one it was started from. */
          const names = new Set(items.map((m) => m.album && m.album.name)); if (items.length && names.size === 1 && nowOn(player).media_album_name && !same) {
            const it = items[0]; const uri = it.album && it.album.uri ? await albumUri(it) : null; const by = it.artists && it.artists[0] && it.artists[0].name; let whole = []; if (uri) { try { whole = await albumRows(player, uri, by); } catch (err) { console.warn('kitchen-card: album', err); } } if (stale()) return;
            if (whole.length >= items.length) { songs.replaceChildren(...whole); markSong(player, true); return; }
          }
          const rows = items.map((m, i) => { const b = songRow(i + 1, m.version ? `${m.name} (${m.version})` : m.name, (m.artists || []).map((x) => x.name).join(', '), () => playList(player, i)); b.dataset.uri = m.uri; b.dataset.name = m.name; return b; });
          if (rows.length) songs.replaceChildren(...rows); else { say('Nothing in the list'); return; }
        } else {
          const item = await songNow(player, stale); if (stale()) return; const artist = item && item.artists && item.artists[0]; const by = artist && artist.name;
          if (view === 'album') {
            if (!item || !item.album || !item.album.uri) { say('No album for this song'); return; }
            const uri = await albumUri(item); if (stale()) return; if (!uri) {
              const list = await albumSongs(item); if (stale()) return; const uris = list.map((m) => m.uri);
              songs.replaceChildren(...list.map((m, i) => { const b = songRow(i + 1, m.version ? `${m.name} (${m.version})` : m.name, '', () => playList(player, i, uris)); b.dataset.uri = m.uri; b.dataset.name = m.name; return b; })); markSong(player, true); return;
            }
            const rows = await albumRows(player, uri, by); if (stale()) return; if (rows.length) songs.replaceChildren(...rows); else { say('No songs found for this album'); return; }
          } else {
            if (!artist || !artist.uri) { say('No artist for this song'); return; }
            const albums = await browse(player, 'artist', artist.uri); if (stale()) return; if (!albums.length) { say(`No albums found for ${by}`); return; }
            const top = () => {
              const rows = albums.map((x) => {
                const name = bare(x.title, by); const b = el('button', 'track'); const art = el('div', 'art'); const none = () => art.replaceChildren(icon('mdi:album')); const pic = small(x.thumbnail); if (pic) { const img = el('img'); img.alt = ''; img.loading = 'lazy'; img.addEventListener('error', none); img.src = pic; art.append(img); } else none();
                const text = el('div', 'text'); text.append(el('div', 'title', name)); b.append(art, text); b.setAttribute('aria-label', `Songs on ${name}`);
                b.addEventListener('click', async () => {
                  const at = songs.scrollTop; const turnNow = ++songTurn; const gone = () => turnNow !== songTurn || this.dialog !== d; const up = el('button', 'track up'); up.append(icon('mdi:chevron-left'), el('div', 'title', name)); up.setAttribute('aria-label', `Back to ${by}`); up.addEventListener('click', () => { songTurn += 1; top(); songs.scrollTop = at; });
                  songs.replaceChildren(up, el('div', 'none', 'Loading')); songs.scrollTop = 0;
                  try { const list = await albumRows(player, x.media_content_id, by); if (gone()) return; songs.replaceChildren(up, ...(list.length ? list : [el('div', 'none', 'No songs found for this album')])); markSong(player); } catch (err) { if (gone()) return; console.warn('kitchen-card: album', err); songs.replaceChildren(up, el('div', 'none', "Couldn't get the songs. Try again in a moment.")); }
                }); return b;
              });
              songs.replaceChildren(el('h3', '', by), ...rows);
            };
            top(); songs.scrollTop = 0; return;
          }
        }
        markSong(player, true);
      } catch (err) { if (stale()) return; console.warn('kitchen-card: songs', err); songsFor = null; say("Couldn't get the songs. Try again in a moment."); }
    };
    let nowKey = null;
    this.musicNow = (force) => {
      const { p, s } = this.source(room); const a = (s && s.attributes) || {}; const on = Boolean(s) && ['playing', 'buffering'].includes(s.state); const live = isLive(s); const g = this.linked(room);
      clock = live && a.media_duration > 0 && a.media_position != null ? { length: a.media_duration, at: a.media_position, since: on ? new Date(a.media_position_updated_at || Date.now()).getTime() : null } : null;
      const from = on ? null : rooms.find((x) => x !== room && this._hass.states[x.ma] && this._hass.states[x.ma].state === 'playing');
      const key = [face, room.ma, p.entity, JSON.stringify(g), live, s && s.state, a.media_title, a.media_artist, a.media_album_name, a.media_content_id, a.entity_picture, Boolean(clock), a.volume_level != null, from && from.ma, a.shuffle, a.repeat].join('|');
      if ((key === nowKey && !force) || (this.sliding && !force)) { this.syncVolumes(volumes); drawClock(); return; }
      const changed = nowKey !== null && key !== nowKey; nowKey = key;
      const button = (ic, label, service, main) => { const b = el('button', `round${main ? ' main' : ''}`); b.append(icon(ic)); b.setAttribute('aria-label', label); b.addEventListener('click', () => this.call('media_player', service, p.entity)); return b; };
      const keys = live ? [button('mdi:skip-previous', 'Previous', 'media_previous_track'), button(on ? 'mdi:pause' : 'mdi:play', on ? 'Pause' : 'Play', on ? 'media_pause' : 'media_play', true), button('mdi:skip-next', 'Next', 'media_next_track')] : [];
      const extra = [];
      if (g && !g.leads) { const b = el('button', 'pill', `Unlink ${room.name}`); b.addEventListener('click', () => this.call('media_player', 'unjoin', room.ma)); extra.push(b); }
      else if (from) { const b = el('button', 'move', `Move here from ${from.name}`); b.addEventListener('click', () => { this._hass.callService('music_assistant', 'transfer_queue', { source_player: from.ma, auto_play: true }, { entity_id: room.ma }); }); extra.push(b); }
      if (live && p.entity === room.ma && (!g || g.leads)) for (const [name, ic, merge] of [['Send to', 'mdi:cast-audio', false], ['Merge', 'mdi:speaker-multiple', true]]) { const b = el('button', 'pill jump'); b.append(icon(ic), el('span', '', name)); b.addEventListener('click', () => choose(merge)); extra.push(b); }
      else to.hidden = true;
      const where = g ? g.names.join(' + ') : room.name; volumes.clear();
      if (face === 'player') {
        const art = el('div', 'art'); const fallback = () => art.replaceChildren(icon(room.icon || 'mdi:music')); const pic = live && a.entity_picture;
        if (pic) { const img = el('img'); img.alt = ''; img.addEventListener('error', fallback); img.src = this.url(pic); art.append(img); } else fallback();
        const player = g ? g.ids[0] : room.ma; const mine = live && p.entity === room.ma; 
        const views = mine ? [['art', 'Artwork'], ['queue', 'Playlist'], ...(a.media_album_name ? [['album', 'Album']] : []), ...(a.media_artist ? [['artist', 'Artist']] : [])] : [];
        const face2 = views.some(([id]) => id === view) ? view : 'art';
        const side = el('div', 'about-song'); const text = el('div', 'text'); text.append(el('div', 'where', where), el('div', 'title', live ? a.media_title || a.app_name || 'Playing' : 'Nothing playing'));
        if (live) for (const x of [a.media_artist, a.media_album_name]) if (x && x !== a.media_title) text.append(el('div', 'sub', x)); side.append(text);
        if (clock) { const line = el('div', 'song'); const prog = el('div', 'prog'); prog.append(el('i')); const times = el('div', 'times'); times.append(el('span'), el('span')); line.append(prog, times); side.append(line); }
        if (keys.length) {
          const c = el('div', 'keys'); c.append(...keys);
          /* Random and repeat, only for music Music Assistant plays itself. Repeat goes off, all, one song. */
          if (mine) {
            const lead = this._hass.states[player]; const la = (lead && lead.attributes) || a; const f = la.supported_features || 0; const rep = ['all', 'one'].includes(la.repeat) ? la.repeat : 'off';
            const mode = (ic, label, on, service, data) => { const b = el('button', `mode${on ? ' on' : ''}`); b.append(icon(ic)); b.setAttribute('aria-label', label); b.setAttribute('aria-pressed', String(on)); b.addEventListener('click', async () => { b.disabled = true; try { await this._hass.callService('media_player', service, data, { entity_id: player }); /* Random changes the order, so an open list is read again. */ if (service === 'shuffle_set' && view === 'queue' && this.dialog === d) { songsFor = null; fillSongs(player); } } catch (err) { console.warn('kitchen-card: mode', err); } b.disabled = false; }); return b; };
            if (f & 32768) c.prepend(mode('mdi:shuffle-variant', la.shuffle ? 'Random is on' : 'Random is off', Boolean(la.shuffle), 'shuffle_set', { shuffle: !la.shuffle }));
            if (f & 262144) c.append(mode(rep === 'one' ? 'mdi:repeat-once' : 'mdi:repeat', { off: 'Repeat is off', all: 'Repeating everything', one: 'Repeating this song' }[rep], rep !== 'off', 'repeat_set', { repeat: { off: 'all', all: 'one', one: 'off' }[rep] }));
          }
          side.append(c);
        }
        for (const id of g ? g.ids : [p.entity]) { const x = this._hass.states[id]; if (!x || x.attributes.volume_level == null || !(x.attributes.supported_features & FEATURE.VOLUME_SET)) continue; const name = g ? g.names[g.ids.indexOf(id)] : room.name; const { row: line, range } = this.volumeRow(id, name); if (g) line.prepend(el('span', 'who', name)); side.append(line); volumes.set(id, range); }
        const more = el('button', 'pill more-music', 'Playlists & search'); more.addEventListener('click', () => { fromPlayer = true; show('browse'); }); const foot = el('div', 'foot');
        if (extra.length) { foot.append(...extra); side.append(foot); } const at = songs.scrollTop;
        const left = el('div', 'left');
        /* Tap the artwork for the songs: the list that is playing, or the album if that is all there is. Album and Artist sit below it. */
        const open = (id) => { view = id; songsFor = null; this.musicNow(true); }; const tap = views.length > 0;
        if (face2 === 'art') { const cover = el('div', 'cover'); cover.append(art); if (tap) { const b = el('button', 'peek'); b.setAttribute('aria-label', 'Show the songs'); const badge = el('span', 'badge'); badge.append(icon('mdi:playlist-music')); b.append(badge); b.addEventListener('click', () => open('queue')); cover.append(b); } left.append(cover); } else left.append(songs);
        const below = views.filter(([id]) => id !== 'queue' && !(id === 'art' && face2 === 'art'));
        { const pick = el('div', 'pills'); for (const [id, name] of below) { const b = el('button', `pill${id === face2 ? ' on' : ''}`, name); if (id !== 'art') b.setAttribute('aria-pressed', String(id === face2)); b.addEventListener('click', () => open(id)); pick.append(b); } pick.append(more); left.append(pick); } hero.replaceChildren(left, side); if (face2 !== 'art') { songs.scrollTop = at; fillSongs(player); } this.syncVolumes(volumes); drawClock();
      } else {
        const text = el('div', 'text'); text.append(el('div', 'where', where), el('div', 'title', live ? [a.media_title || 'Playing', a.media_artist].filter(Boolean).join(' \u00b7 ') : 'Nothing playing. Pick something below.')); now.replaceChildren(text, ...extra, ...keys);
        if (changed && queueShown()) load();
      }
    };
    const drawClock = () => {
      const fill = hero.querySelector('.prog i'); if (!clock || !fill || face !== 'player') return; const at = Math.min(clock.length, Math.max(0, clock.at + (clock.since ? (Date.now() - clock.since) / 1000 : 0)));
      const mmss = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`; fill.style.width = `${(at / clock.length) * 100}%`; const [l, rest] = hero.querySelectorAll('.times span'); setText(l, mmss(at)); setText(rest, `-${mmss(clock.length - at)}`);
    };

    /* Pins are kept in Home Assistant for the signed-in user, so they survive an app reinstall. Read again before each change. */
    const PINS = { key: 'kitchen-card-pins' };
    const readPins = async () => { const x = await this._hass.callWS({ type: 'frontend/get_user_data', ...PINS }); return Array.isArray(x && x.value) ? x.value : []; };
    const togglePin = async (m, node) => {
      try {
        const old = await readPins(); const has = old.some((x) => x.uri === m.uri);
        const value = has ? old.filter((x) => x.uri !== m.uri) : [...old, { uri: m.uri, name: m.name, media_type: m.media_type, image: m.image || null, artists: (m.artists || []).map((x) => ({ name: x.name })) }];
        await this._hass.callWS({ type: 'frontend/set_user_data', ...PINS, value }); this.pins = value; if (this.dialog === d) load(true);
      } catch (err) { refuse(node, err); }
    };
    const isMix = (m) => /^library:/.test(m.uri) && /^(All favorited tracks|Infinite Mix \(|Random (Artist|Album) \(|500 Random tracks|Recently (added|played) tracks)/.test(m.name);
    const small = (u) => u && String(u).replace(/size=0\b/, 'size=160').replace(/\/\d+x\d+(bb|cc|sr)?\./, '/160x160$1.');
    const row = (m, playable = true) => {
      const node = el('div', 'pick'); const go = el('button', 'go'); const art = el('div', 'art'); const fallback = () => art.replaceChildren(icon({ artist: 'mdi:account-music', playlist: 'mdi:playlist-music', album: 'mdi:album' }[m.media_type] || 'mdi:music'));
      const pic = small(m.image || (m.album && m.album.image)); if (pic) { const img = el('img'); img.alt = ''; img.loading = 'lazy'; img.addEventListener('error', fallback); img.src = pic; art.append(img); } else fallback();
      const text = el('div', 'text'); const by = (m.artists || []).map((x) => x.name).join(', '); text.append(el('div', 'title', m.name)); if (by) text.append(el('div', 'sub', by)); go.append(art, text); node.append(go);
      const send = async (enqueue) => {
        node.classList.add('sent'); setTimeout(() => node.classList.remove('sent'), 1200);
        if (enqueue === 'replace') this.filling = (this.filling || 0) + 1;
        /* One song slips in and keeps the queue; an album, artist or playlist replaces it. */
        try { await this._hass.callService('music_assistant', 'play_media', { media_id: m.uri, media_type: m.media_type, enqueue }, { entity_id: room.ma }, false); } catch (err) { refuse(node, err); }
      };
      go.disabled = !playable; go.addEventListener('click', () => send(m.media_type === 'track' ? 'play' : 'replace'));
      if (playable) { go.setAttribute('aria-label', `Play ${m.name}`); const more = el('button', 'round'); more.append(icon('mdi:playlist-plus')); more.setAttribute('aria-label', `Add ${m.name} to up next`); more.addEventListener('click', () => send('add')); node.append(more); }
      if (playable && this.pins && m.media_type !== 'track') {
        const on = this.pins.some((x) => x.uri === m.uri); const pin = el('button', `round pin${on ? ' on' : ''}`); pin.append(icon(on ? 'mdi:pin' : 'mdi:pin-outline')); pin.setAttribute('aria-label', `${on ? 'Unpin' : 'Pin'} ${m.name}`); pin.setAttribute('aria-pressed', String(on));
        pin.addEventListener('click', () => togglePin(m, node)); node.insertBefore(pin, node.lastChild);
      }
      return node;
    };
    const grid = (items, playable) => { const g = el('div', 'grid'); g.append(...items.map((m) => row(m, playable))); return g; };

    const load = async (keep) => {
      const mine = ++turn; const words = box.value.trim(); const top = keep ? list.scrollTop : 0; if (!keep) { list.scrollTop = 0; list.replaceChildren(el('div', 'none', words ? 'Searching' : 'Loading')); }
      for (const b of tabs.children) b.classList.toggle('on', !words && b.dataset.tab === tab);
      try {
        if (!this.pins) { try { this.pins = await readPins(); } catch (err) { console.warn('kitchen-card: pins', err); } if (mine !== turn) return; }
        if (words) {
          const res = await this.ask('search', { name: words, media_type: ['track', 'album', 'artist', 'playlist'], limit: 8 }); if (mine !== turn) return;
          const out = []; for (const [k, title] of [['tracks', 'Songs'], ['albums', 'Albums'], ['artists', 'Artists'], ['playlists', 'Playlists']]) if (res[k] && res[k].length) out.push(el('h3', '', title), grid(res[k]));
          list.replaceChildren(...(out.length ? out : [el('div', 'none', `Nothing found for "${words}"`)])); list.scrollTop = top; return;
        }
        if (tab === 'queue') {
          const head = (await this.ask('get_queue', {}, room.ma))[room.ma]; if (mine !== turn) return;
          const full = head && head.items ? (await this.ask('get_queue', { limit: 50, offset: (head.current_index || 0) + 1 }, room.ma))[room.ma] : null; if (mine !== turn) return;
          const items = ((full && Object.values(full).find(Array.isArray)) || []).map((q) => ({ media_type: 'track', ...(q.media_item || {}), name: (q.media_item && q.media_item.name) || q.name }));
          list.replaceChildren(items.length ? grid(items, false) : el('div', 'none', 'Nothing up next')); return;
        }
        const size = 60; const more = async (offset) => ((await this.ask('get_library', { media_type: tab, limit: size, offset, order_by: tab === 'playlist' ? 'name' : 'sort_name' })).items || []);
        let items = await more(0); if (mine !== turn) return;
        if (!items.length) { list.replaceChildren(el('div', 'none', 'Nothing here yet. Your library may still be loading.')); return; }
        const pinned = (this.pins || []).filter((x) => x.media_type === tab); const g = grid(items.filter((m) => !isMix(m))); const mixes = items.filter(isMix); const out = [];
        if (pinned.length) out.push(el('h3', '', 'Pinned'), grid(pinned), el('h3', '', { playlist: 'All playlists', artist: 'All artists', album: 'All albums' }[tab])); out.push(g);
        if (mixes.length) out.push(el('h3', '', 'Mixes from your library'), grid(mixes)); list.replaceChildren(...out); list.scrollTop = top; let offset = 0;
        const next = () => { if (items.length < size) return; const b = el('button', 'wide', 'Show more'); b.addEventListener('click', async () => { b.disabled = true; offset += size; try { items = await more(offset); if (mine !== turn) return; b.remove(); g.append(...items.map((m) => row(m))); next(); } catch (err) { fail(err); } }); g.append(b); }; next();
      } catch (err) { if (mine === turn) fail(err); }
    };
    for (const [id, name] of [['playlist', 'Playlists'], ['artist', 'Artists'], ['album', 'Albums'], ['queue', 'Up next']]) { const b = el('button', 'pill', name); b.dataset.tab = id; b.addEventListener('click', () => { tab = id; box.value = ''; load(); }); tabs.append(b); }
    /* Keep Home Assistant's own keyboard shortcuts away while typing. */
    for (const e of ['keydown', 'keyup', 'keypress']) box.addEventListener(e, (x) => { x.stopPropagation(); if (e === 'keydown' && x.key === 'Enter') { clearTimeout(typing); box.blur(); load(); } });
    box.addEventListener('input', () => { alive(); clearTimeout(typing); typing = setTimeout(() => load(), 600); });
    this.page.append(d); d.showModal(); if (this.shadowRoot.activeElement === box) box.blur(); alive(); drawRooms(); show(face); this.appTimer = setInterval(drawClock, 1000);
  }

  closeCamera() { this.musicNow = null; clearTimeout(this.closeTimer); clearInterval(this.appTimer); this.liveCard = null; this.wanted = null; const d = this.dialog; this.dialog = null; if (d) { if (d.open) d.close(); d.remove(); } }

  url(path) { return this._hass.hassUrl ? this._hass.hassUrl(path) : path; }
  call(domain, service, entity) { this._hass.callService(domain, service, {}, { entity_id: entity }); }
  moreInfo(entityId) { if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId } })); }
}
if (!customElements.get('kitchen-card')) customElements.define('kitchen-card', KitchenCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'kitchen-card', name: 'Kitchen card', description: 'One-screen kitchen iPad dashboard in the Flatwhite style' });
