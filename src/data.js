// fancy plastic earns extra points and a little reputation, as long as you pick it yourself
export const special = f => f.fx === 'rainbow' ? [5, 'Rainbow'] : f.fx === 'shift' ? [5, f.mat === 'Silk' ? 'Color-shifting silk' : 'Color shift'] : f.fx === 'sprinkles' ? [4, 'Sprinkles'] : f.mat === 'Silk' ? [4, 'Silk'] : f.sparkle ? [3, 'Glitter'] : null;
export const swatch = f => { const dots = c => c.map((q, i) => `radial-gradient(circle at ${[24, 68, 46, 80, 30][i]}% ${[34, 24, 58, 66, 78][i]}%,${q} 0 7%,transparent 8%)`).join(); return f.fx === 'rainbow' ? 'linear-gradient(#ff7eb0,#ffc95e,#79dd9b,#6fb4ff,#c08bff)' : f.fx === 'shift' ? `linear-gradient(135deg,${f.color} 30%,${f.color2} 75%)` : f.fx === 'sprinkles' ? dots(['#e8447a', '#2f9be0', '#f2b21c', '#3fb56a', '#8a55d8']) + ',' + f.color : f.sparkle ? dots(['#fff', '#fff', '#fff', '#fff', '#fff']) + ',' + f.color : f.mat === 'Silk' ? `linear-gradient(120deg,${f.color} 25%,#ffe9cf 48%,${f.color} 70%)` : f.color; };
export const FILAMENTS = [
  { id: 'orange', brand: 'Pollywanna', name: 'PLA, signal orange', mat: 'PLA', color: '#f4702c', rough: .46, trans: .30, noz: 215, bed: 60, price: 15 },
  { id: 'white', brand: 'Pollywanna', name: 'PLA matte, chalk', mat: 'PLA', color: '#dcd8ce', rough: .82, trans: .12, noz: 215, bed: 60, price: 15 },
  { id: 'teal', brand: 'Matter Snackers', name: 'PLA, harbor teal', mat: 'PLA', color: '#128f86', rough: .44, trans: .26, noz: 215, bed: 60, price: 18 },
  { id: 'galaxy', brand: 'Kestrelment', name: 'PLA, galaxy black', mat: 'PLA', color: '#1c1d22', rough: .42, trans: .06, sparkle: .55, noz: 220, bed: 60, price: 24 },
  { id: 'copper', brand: 'Pollywanna', name: 'Silk PLA, copper', mat: 'Silk', color: '#c96f3f', rough: .27, metal: .72, trans: .04, noz: 225, bed: 60, price: 32 },
  { id: 'blue', brand: 'Kestrelment', name: 'PETG, deep blue', mat: 'PETG', color: '#1f5fc2', rough: .24, trans: .46, noz: 240, bed: 80, price: 26, ooze: .35 },
  { id: 'petK', brand: 'Kestrelment', name: 'PETG, jet black', mat: 'PETG', color: '#17181b', rough: 0.24, trans: 0.06, noz: 240, bed: 80, price: 26, ooze: .35 },
  { id: 'petO', brand: 'Kestrelment', name: 'PETG, kestrel orange', mat: 'PETG', color: '#f2641c', rough: 0.24, trans: 0.4, noz: 240, bed: 80, price: 26, ooze: .35 },
  { id: 'petW', brand: 'Pollywanna', name: 'PETG, cockatoo white', mat: 'PETG', color: '#e9e8e2', rough: 0.24, trans: 0.4, noz: 240, bed: 80, price: 24, ooze: .35 },
  { id: 'petG', brand: 'Pollywanna', name: 'PETG, parakeet green', mat: 'PETG', color: '#22a845', rough: 0.24, trans: 0.4, noz: 240, bed: 80, price: 24, ooze: .35 },
  { id: 'petY', brand: 'Pollywanna', name: 'PETG, canary yellow', mat: 'PETG', color: '#f7cf1b', rough: 0.24, trans: 0.4, noz: 240, bed: 80, price: 24, ooze: .35 },
  { id: 'petV', brand: 'Matter Snackers', name: 'PETG, grape soda', mat: 'PETG', color: '#6b35b8', rough: 0.16, trans: 0.6, noz: 240, bed: 80, price: 26, ooze: .35 },
  { id: 'petR', brand: 'Matter Snackers', name: 'PETG, cherry cough drop', mat: 'PETG', color: '#d3202c', rough: 0.12, trans: 0.75, noz: 240, bed: 80, price: 28, ooze: .35 },
  { id: 'petC', brand: 'Matter Snackers', name: 'PETG, frosted ice', mat: 'PETG', color: '#cfe3e6', rough: 0.1, trans: 0.85, noz: 240, bed: 80, price: 28, ooze: .35 },
  { id: 'petB', brand: 'Biscuitcad', name: 'PETG, blue raspberry glitter', mat: 'PETG', color: '#1fb4e8', rough: 0.2, trans: 0.55, sparkle: .8, noz: 240, bed: 80, price: 34, ooze: .35 },
  { id: 'petJ', brand: 'Biscuitcad', name: 'PETG, rainbow gelatin', mat: 'PETG', color: '#ff8fc0', rough: 0.18, trans: 0.5, fx: 'rainbow', noz: 240, bed: 80, price: 38, ooze: .35 },
  { id: 'red', brand: 'Matter Snackers', name: 'PLA, fire red', mat: 'PLA', color: '#c4261d', rough: .46, trans: .24, noz: 215, bed: 60, price: 18 },
  { id: 'ocean', brand: 'Pollywanna', name: 'PLA, kingfisher blue', mat: 'PLA', color: '#1567b8', rough: .44, trans: .24, noz: 215, bed: 60, price: 18 },
  { id: 'macaw', brand: 'Pollywanna', name: 'PLA matte, macaw yellow', mat: 'PLA', color: '#e8b21e', rough: .8, trans: .14, noz: 215, bed: 60, price: 20 },
  { id: 'sprinkle', brand: 'Biscuitcad', name: 'PLA, strawberry glitter', mat: 'PLA', color: '#ec86a6', rough: .4, trans: .3, sparkle: .7, noz: 215, bed: 60, price: 26 },
  { id: 'lime', brand: 'Biscuitcad', name: 'PLA, key lime pie', mat: 'PLA', color: '#a5d62f', rough: .45, trans: .34, noz: 215, bed: 60, price: 20 },
  { id: 'gum', brand: 'Biscuitcad', name: 'PLA, bubblegum', mat: 'PLA', color: '#f0509b', rough: .45, trans: .3, noz: 215, bed: 60, price: 20 },
  { id: 'berry', brand: 'Biscuitcad', name: 'PLA, blueberry glitter', mat: 'PLA', color: '#5a3fc0', rough: .4, trans: .24, sparkle: .8, noz: 215, bed: 60, price: 26 },
  { id: 'funfetti', brand: 'Biscuitcad', name: 'PLA, birthday sprinkles', mat: 'PLA', color: '#f3ead8', rough: .5, trans: .26, fx: 'sprinkles', noz: 215, bed: 60, price: 28 },
  { id: 'syrup', brand: 'Biscuitcad', name: 'Silk PLA, golden syrup', mat: 'Silk', color: '#dfa02c', rough: .26, metal: .7, trans: .04, noz: 225, bed: 60, price: 32 },
  { id: 'mermaid', brand: 'Biscuitcad', name: 'Silk PLA, mermaid icing', mat: 'Silk', color: '#18b5a4', color2: '#a03fd6', rough: .28, metal: .5, trans: .05, fx: 'shift', noz: 225, bed: 60, price: 36 },
  { id: 'unicorn', brand: 'Biscuitcad', name: 'Silk PLA, unicorn swirl', mat: 'Silk', color: '#ff8fc0', rough: .3, metal: .25, trans: .1, fx: 'rainbow', noz: 225, bed: 60, price: 38 },
  { id: 'asaO', brand: 'Pollywanna', name: 'ASA, safety orange', mat: 'ASA', color: '#d9501c', rough: .62, trans: .12, noz: 255, bed: 100, price: 34 },
  { id: 'tpuK', brand: 'Pollywanna', name: 'TPU, beak black', mat: 'TPU', color: '#232427', rough: .5, trans: .08, noz: 230, bed: 50, price: 28, ooze: .12 },
  { id: 'tpuR', brand: 'Pollywanna', name: 'TPU, parrot red', mat: 'TPU', color: '#cf2f25', rough: .42, trans: .3, noz: 230, bed: 50, price: 28, ooze: .12 },
  { id: 'tpuT', brand: 'Pollywanna', name: 'TPU, lagoon teal', mat: 'TPU', color: '#14948c', rough: .42, trans: .3, noz: 230, bed: 50, price: 28, ooze: .12 },
  { id: 'tpuW', brand: 'Pollywanna', name: 'TPU, feather white', mat: 'TPU', color: '#e6e3da', rough: .45, trans: .3, noz: 230, bed: 50, price: 28, ooze: .12 },
  { id: 'gummy', brand: 'Biscuitcad', name: 'TPU, gummy bear glitter', mat: 'TPU', color: '#e23f6d', rough: .22, trans: .55, sparkle: .8, noz: 230, bed: 50, price: 38, ooze: .14 },
  { id: 'jelly', brand: 'Biscuitcad', name: 'TPU, jelly bean confetti', mat: 'TPU', color: '#f4efe2', rough: .3, trans: .45, fx: 'sprinkles', noz: 230, bed: 50, price: 40, ooze: .14 },
  { id: 'taffy', brand: 'Biscuitcad', name: 'TPU, rainbow taffy', mat: 'TPU', color: '#ff8fc0', rough: .3, trans: .4, fx: 'rainbow', noz: 230, bed: 50, price: 42, ooze: .14 },
  { id: 'asaG', brand: 'Kestrelment', name: 'ASA, graphite', mat: 'ASA', color: '#3b3f43', rough: .64, trans: .05, noz: 255, bed: 100, price: 34 },
  { id: 'asaB', brand: 'Matter Snackers', name: 'ASA, workshop blue', mat: 'ASA', color: '#24589c', rough: .62, trans: .1, noz: 255, bed: 100, price: 34 },
  // East3D's house brand, Filament of the Hogs, after West3D's Ambrosia, Filament of the Gods. On cardboard spools
  { id: 'hamR', brand: 'East3D Hambrosia', card: 1, name: 'ASA, Magpie red', mat: 'ASA', color: '#d0101f', rough: 0.5, trans: .1, noz: 255, bed: 100, price: 32, note: 'The one every Magpie builder orders.' },
  { id: 'hamP', brand: 'East3D Hambrosia', card: 1, name: 'ASA, Easter ham', mat: 'ASA', color: '#f79ab0', rough: 0.55, trans: .1, noz: 255, bed: 100, price: 32, note: 'Pink, and proud of it.' },
  { id: 'hamG', brand: 'East3D Hambrosia', card: 1, name: 'ASA, far east green', mat: 'ASA', color: '#1fa34a', rough: 0.55, trans: .1, noz: 255, bed: 100, price: 32, note: 'Go far enough west and you get there.' },
  { id: 'hamY', brand: 'East3D Hambrosia', card: 1, name: 'ASA, pineapple glaze', mat: 'ASA', color: '#ffc414', rough: 0.5, trans: .1, noz: 255, bed: 100, price: 32, note: 'Belongs on ham. Ask anyone.' },
  { id: 'hamS', brand: 'East3D Hambrosia', card: 1, name: 'ASA Hogalactic, plum nebula', mat: 'ASA', color: '#6a2fb5', rough: 0.4, trans: .1, sparkle: .8, noz: 255, bed: 100, price: 38, note: 'In space, no one can hear you oink.' },
  { id: 'hamB', brand: 'East3D Hambrosia', card: 1, name: 'ASA Hogalactic, truffle midnight', mat: 'ASA', color: '#123a8c', rough: 0.4, trans: .1, sparkle: .75, noz: 255, bed: 100, price: 38, note: 'Stars all the way through.' },
  { id: 'hamT', brand: 'East3D Hambrosia', card: 1, name: 'ASA Hogos, titanium trotter', mat: 'ASA', color: '#2f8fe0', rough: 0.34, trans: .1, color2: '#c04fd0', metal: .4, fx: 'shift', noz: 255, bed: 100, price: 42, note: 'Named after the pig of trickery. It changes color when you are not looking.' },
  { id: 'hamV', brand: 'East3D Hambrosia', card: 1, name: 'ASA Hogos, Prince of Pork', mat: 'ASA', color: '#7a2fd0', rough: 0.34, trans: .1, color2: '#f0a030', metal: .4, fx: 'shift', noz: 255, bed: 100, price: 42, note: 'Purple from the front, gold from the side.' },
  { id: 'absK', brand: 'East3D Hambrosia', card: 1, name: 'ABS matte, smoked ham', mat: 'ABS', color: '#26272a', rough: 0.85, trans: .1, noz: 245, bed: 100, price: 24, note: 'Black, but only just.' },
  { id: 'absP', brand: 'East3D Hambrosia', card: 1, name: 'ABS, hot pink hog', mat: 'ABS', color: '#ff2f8e', rough: 0.42, trans: .1, noz: 245, bed: 100, price: 24, note: 'You will not lose this part.' },
  { id: 'absM', brand: 'East3D Hambrosia', card: 1, name: 'ABS, mint sauce', mat: 'ABS', color: '#4fd6a4', rough: 0.42, trans: .1, noz: 245, bed: 100, price: 24, note: 'Wrong meat. Right color.' },
  { id: 'absO', brand: 'East3D Hambrosia', card: 1, name: 'ABS, sizzling orange', mat: 'ABS', color: '#ff5a0a', rough: 0.42, trans: .1, noz: 245, bed: 100, price: 24, note: 'Straight out of the pan.' },
  { id: 'absB', brand: 'East3D Hambrosia', card: 1, name: 'ABS, pigs might fly blue', mat: 'ABS', color: '#28a8f0', rough: 0.42, trans: .1, noz: 245, bed: 100, price: 24, note: 'For parts nobody thought you would finish.' },
  { id: 'absL', brand: 'East3D Hambrosia', card: 1, name: 'ABS, slime green', mat: 'ABS', color: '#7fe01a', rough: 0.42, trans: .1, noz: 245, bed: 100, price: 24, note: 'From the good end of the sty.' },
];
export const hotMat = m => m === 'ASA' || m === 'ABS'; // shrinks as it cools, wants a closed printer
// speeds in mm/s, flow in mm3/s, z0 is how far off the automatic leveling can be
export const MACHINES = [
  { id: 'k3', name: 'Kestrel i3', price: 0, max: 200, def: 80, acc: 1500, accK: 14, vt: 200, v1: 22, flow: 10.5, ring0: 85, ringW: 80, z0: .14, err: 1, spec: 'Open bed slinger, 200 mm/s', text: 'The bed swings back and forth. Honest, loud, and it taught everybody.' },
  { id: 'mini', name: 'Rattan Mini', price: 140, max: 500, def: 220, acc: 10000, accK: 0, vt: 500, v1: 40, flow: 21, ring0: 260, ringW: 240, z0: .05, err: .85, fast: 1, plate: [126, 122, -79, 4], swapT: 40, purge: .3, spec: 'Small bed slinger, 500 mm/s, levels itself', text: 'One arm, no fuss, and quick for its size. Fits up to four copies. Add the Feeder Lite for four colors.' },
  { id: 'smooth', name: 'Smoothie Carbon', price: 185, max: 500, def: 240, acc: 14000, accK: 0, vt: 500, v1: 50, flow: 24, ring0: 280, ringW: 250, z0: .07, err: .9, box: 1, loud: 1, swapT: 38, purge: .32, spec: 'Enclosed CoreXY, 500 mm/s', text: 'The most printer for the money. The side fan sounds like a blender, and your viewers will mention it.' },
  { id: 'r1', name: 'Rattan R1', price: 220, max: 500, def: 250, acc: 10000, accK: 0, vt: 500, v1: 50, flow: 25, ring0: 300, ringW: 260, z0: .06, err: .8, box: 1, swapT: 38, purge: .32, spec: 'Enclosed CoreXY, 500 mm/s', text: 'Carbon rods, a glass door, and prints done before the coffee is.' },
  { id: 'cube', name: 'Kestrel Cube', price: 340, max: 400, def: 220, acc: 9000, accK: 0, vt: 450, v1: 50, flow: 24, ring0: 340, ringW: 240, z0: .04, err: .55, box: 1, swapT: 9, purge: .012, spec: 'Heated chamber CoreXY, linear rails', text: 'The rigid one. Holds size best, and takes the Thumb tool changer.' },
  { id: 'cutie', name: 'Cutie Plus', price: 430, max: 600, def: 260, acc: 15000, accK: 0, vt: 600, v1: 50, flow: 32, ring0: 310, ringW: 260, z0: .06, err: .7, box: 1, hot: 1, power: 2, swapT: 38, purge: .32, spec: 'Actively heated chamber, 600 mm/s', text: 'Bakes at 65 °C, so ASA and ABS lie flat without a fight. Heating the chamber for them adds $2 to the power bill.' },
  { id: 'sv', name: 'So-Low SV-Ate', price: 480, max: 700, def: 280, acc: 20000, accK: 0, vt: 700, v1: 50, flow: 30, ring0: 330, ringW: 280, z0: .05, err: .6, fast: 1, tune: 4, plate: [244, 214, -122, 12], swapT: 38, purge: .32, spec: 'Open CoreXY with a flying gantry, 700 mm/s', text: 'The bed stands still and everything else climbs. Room for twelve copies. It needs four prints to settle in.' },
  { id: 'q4', name: 'Clackmaker Q4', price: 620, max: 500, def: 260, acc: 12000, accK: 0, vt: 500, v1: 50, flow: 30, ring0: 300, ringW: 260, z0: .06, err: .75, box: 1, tools: 4, swapT: 6.5, purge: .012, spec: 'Four toolheads on kinematic docks', text: 'Four complete hotends that click on and off. Color with almost no waste.' },
  { id: 'mag', name: 'Magpie', price: 0, max: 600, def: 280, acc: 15000, accK: 0, vt: 600, v1: 50, flow: 28, ring0: 340, ringW: 260, z0: .05, err: .6, box: 1, swapT: 8, purge: .012, spec: 'Open source CoreXY', text: '' },
];
// how the shop shows them
export const SHELVES = [['Starter', ['k3', 'mini']], ['Fast and enclosed', ['smooth', 'r1', 'cube', 'cutie']], ['Multicolor', ['q4']], ['For tinkerers', ['sv', 'mag']]];
export const UPGRADES = [
  { id: 'feeder', only: 'r1', name: 'Rattan four-spool feeder', price: 120, text: 'Four colors through one nozzle. Every swap purges, so it is slow and makes a pile of scrap.' },
  { id: 'lite', only: 'mini', name: 'Rattan Feeder Lite', price: 75, text: 'The cheapest way to print in four colors. Four open spools on a stand. Every swap flicks a scrap onto your desk.' },
  { id: 'thumb', only: 'cube', name: 'Thumb tool changer', price: 220, text: 'Eight colors in one print. One induction head and a rack of eight slim nozzles, hot in seconds, next to no purge.' },
  { id: 'pstouch', only: 'k3', name: 'PSTouch', price: 45, text: 'Auto leveling for the Kestrel i3. A little pin taps nine spots before each print, so live Z starts nearly right. The enclosed printers already have their own.' },
  { id: 'touch', name: 'Grizzly Touch', price: 40, text: 'A five inch screen on a magnetic dock. Mid-print fixes take half as long.' },
  { id: 'halo', name: 'Grizzly Halo', price: 25, text: 'Status light bar. Goes red the moment something slips, so you get five more seconds.' },
  { id: 'glow', name: 'Grizzly Glow', price: 20, text: 'LED bar over the plate. Shows the target height while you set live Z.' },
  { id: 'claw', name: 'Grizzly Claw gears', price: 50, text: 'Hardened extruder gears that pull through a snagged spool. Fewer tangles stop a print.' },
  { id: 'jet', name: 'Grizzly Jet cooling', price: 60, text: 'A second part fan. Overhangs droop less and fine tips stay sharp.' },
  { id: 'breath', box: 1, name: 'Grizzly Breath heater', price: 65, text: 'Warms the chamber on enclosed printers. Made for ASA and ABS. PLA would rather have the door open.' },
  { id: 'dryer', name: 'Sunlounger dryer', price: 45, text: 'Dry filament oozes less. Far fewer strings, and it dries TPU properly, for free.' },
  { id: 'torch', name: 'Pocket torch', price: 14, text: 'A tiny flame for stringy prints. One quick pass and the hairs are gone, instead of chasing them with hot air.' },
  { id: 'shaper', name: 'CD-3D input shaper', price: 70, text: 'Cancels ringing, so corners stay crisp at speed.' },
  { id: 'sheet', name: 'East3D PEI sheet', price: 55, text: 'Prints grip harder and corners lift less.' },
  { id: 'hiflow', name: 'E4D high-flow nozzle', price: 95, text: 'Quick-swap, 60 W. Melts half as much plastic again each second.' },
  { id: 'cam', name: 'Obi-Cam spaghetti camera', price: 80, text: 'Stops the printer by itself when a print comes loose.' },
];
// infill patterns. ridge: chance that the nozzle starts clipping crossings, str: how much of the infill counts as strength
// bed adhesive: hold = how much of a brim's job it does (a brim is .85), grip = extra stick, n = prints per pack
export const GLUES = [
  { id: 'stick', name: 'Elbow’s Glue Stick', short: 'Elbow’s', price: 4, n: 4, hold: .58, grip: .05, film: .34, text: 'Purple, from the school aisle, and it washes off. Mostly.' },
  { id: 'gloop', name: 'MagicGloop', short: 'Gloop', price: 14, n: 12, hold: .74, grip: .09, film: .16, text: 'Dab-on bottle. Grips while the plate is hot, lets go when it cools.' },
  { id: 'nano', name: 'NanoPolywhatsit', short: 'Nano', price: 32, n: 30, hold: .88, grip: .13, film: .09, text: 'Nobody can say what is nano about it. Holds as well as a brim.' },
];
// plates that print their own pattern into the first layer
export const PLATES = [
  { id: 'pei', short: 'Plain PEI' },
  { id: 'carbon', name: 'Carbon fiber pattern plate', short: 'Carbon', price: 34, text: 'Presses a woven carbon look into the first layer. Smooth, so it grips a little less. Great on gears, hooks, signs and car doors.' },
  { id: 'holo', name: 'Holographic plate', short: 'Holo', price: 42, text: 'A diffraction grating that turns the bottom of a print into a rainbow. Needs a proper squish, and hates glue.' },
];
export const INFILL = {
  grid: { name: 'Grid', ridge: .30, str: 1, d: 'M3 13 13 3M3 21 21 3M11 21 21 11M3 11 13 21M3 3 21 21M11 3 21 13', text: 'Fast and stiff. Its lines cross on every layer, so ridges can build up, catch the nozzle and scar the top.' },
  gyroid: { name: 'Gyroid', ridge: 0, str: 1, d: 'M3 7c3-5 6 5 9 0s6 5 9 0M3 13c3-5 6 5 9 0s6 5 9 0M3 19c3-5 6 5 9 0s6 5 9 0', text: 'Never crosses itself, so nothing to hit and a kinder base for the roof. Dense curves take a little longer.' },
  cubic: { name: 'Cubic', ridge: .05, str: 1.15, d: 'M3 8h18M3 17h18M4 21 14 3M12 21 21 6M20 21 10 3M12 21 3 6', text: 'Stacked cubes, strong from every side. Lines still cross, but somewhere new on each layer.' },
  lightning: { name: 'Lightning', ridge: 0, str: .1, d: 'M3 12h5l4-5h4M8 12l4 5h9M16 7l3-4M12 17l-3 4M16 7l5 3', text: 'Thin branches that only hold up the roof. Quick and light, and no help at all with strength.' },
};
// wants: weights for the final grade
export const JOBS = [
  { id: 'j1', model: 'cube', fil: 'orange', who: 'Imani, school makerspace', text: 'Our printer is off by something. Can you print me a cube that measures a true 20 mm?', pay: 18, wants: { first: 3, accuracy: 4, surface: 2 }, mins: 16, tip: 'Leave the settings as they are for this one. Just nail the first layer.' },
  { id: 'j2', model: 'tug', fil: 'orange', who: 'Tomas, model harbor', text: 'One little tug for the harbor. The windows need clean edges and no hairs.', pay: 26, wants: { surface: 4, clean: 3, first: 2 }, mins: 38, tip: 'Thin layers help the bow. Too hot leaves strings in the windows.' },
  { id: 'j3', model: 'hook', fil: 'any', who: 'Bea, corner café', text: 'A coat hook by the door. Wet winter coats, so please make it strong.', pay: 28, wants: { strength: 5, first: 2, time: 2 }, mins: 16, tip: 'More walls beat more infill.' },
  { id: 'j4', model: 'vase', fil: 'white', who: 'Noor, florist', text: 'A twisted vase for dried stems. I want light sliding down it, not wobbles.', pay: 34, wants: { surface: 6, first: 2, clean: 1 }, mins: 50, tip: 'Tall thin walls show ringing. Slow down.' },
  { id: 'j5', model: 'toadstool', fil: 'any', who: 'Pip, puppet theater', text: 'A toadstool for the forest scene. The underside of the cap is what the front row sees.', pay: 38, wants: { surface: 5, clean: 3, first: 1 }, mins: 52, needs: 'supports', tip: 'That cap starts in mid air. Turn supports on, then peel them off.' },
  { id: 'j6', model: 'gear', fil: 'any', who: 'Ruth, clock repair', text: 'A herringbone gear to replace a stripped one. It has to mesh, and it has to last.', pay: 44, wants: { accuracy: 5, strength: 4, first: 2 }, mins: 62, tip: 'A squashed first layer swells the teeth.' },
  { id: 'j7', model: 'gyroid', fil: 'any', who: 'Leo, math teacher', text: 'A gyroid I can pass round the class. Every hole should be clean.', pay: 46, wants: { clean: 5, surface: 4, first: 1 }, mins: 50, tip: 'Hundreds of travel moves. Run cooler or dry your filament.' },
  { id: 'j8', model: 'rocket', fil: 'any', who: 'Ada, age nine', text: 'A rocket please. It has to stand up by itself and not fall over while you make it.', pay: 40, wants: { first: 4, surface: 3, clean: 2 }, mins: 36, needs: 'brim', tip: 'Tall, on small feet. A brim holds it down.' },
  { id: 'j9', model: 'dragon', fil: 'teal', who: 'Hattie, retired welder', text: 'A Rope Dragon by Built_under_Bot, for my grandson. It has to wiggle. If it does not wiggle, he will know.', pay: 48, wants: { clean: 4, first: 4, surface: 2 }, mins: 80, tip: 'Fourteen pieces, printed already joined. A first layer squashed too flat welds the joints together.' },
  { id: 'j10', model: 'pod', fil: 'any', who: 'Yusuf, bike workshop', text: 'PODULITH Drawers, the Verrari3d ones. I am starting with three. Everybody says they are starting with three.', pay: 64, wants: { accuracy: 5, first: 3, strength: 2 }, mins: 135, tip: 'It prints standing on its back with the drawers already inside. Half a millimeter of air is all that lets them slide.' },
  { id: 'j11', model: 'heep', fil: 'any', who: 'Marit, night bus driver', text: 'A PIP Heep 4x4 by Wreckemdude, for my dashboard. If the wheels do not turn, it is a brick, and I have a brick.', pay: 52, wants: { first: 4, clean: 3, surface: 3 }, mins: 110, tip: 'Prints lying on its side, body and wheels in one go, half a millimeter apart. Every slope is 45 degrees, so leave the supports off.' },
  { id: 'j15', model: 'toasty', fil: 'macaw', who: 'Fern, vet', text: 'A Toasty Duck by KarenWowDesigns, for the waiting room. It has a hat, a scarf and its own toast. The dogs are already jealous.', pay: 42, wants: { surface: 4, first: 3, clean: 2 }, mins: 60, tip: 'It sits on a wide flat base, and everything that sticks out slopes at 45 degrees. No supports. The bill needs good cooling.' },
  { id: 'j17', model: 'druid', fil: 'teal', who: 'Bram, tree surgeon', text: 'A Mini Druid by Wrekster, for the dashboard of my truck. Somebody has to look disappointed when I say it has to come down.', pay: 46, wants: { surface: 4, first: 3, clean: 3 }, mins: 80, tip: 'Boots and cloak stand on the plate, and nearly everything else slopes at 45 degrees. No supports. The antlers are thin, so give them good cooling.' },
  { id: 'j14', model: 'rigid', fil: 'any', who: 'Walt, repair café', text: 'A Rigid Organizer by K2_Heaven, for the front counter. Something rigid. The last one was a cereal box.', pay: 60, wants: { accuracy: 4, first: 3, clean: 3 }, mins: 130, tip: 'It stands on its flat bottom and needs no supports. The mesh is all short hops, so keep it cool and dry or it will string.' },
  { id: 'j13', model: 'vase7', fil: 'any', who: 'Ms Moneypurge, front desk', text: 'A Vase 007 by StubblePrinter, for reception. It has a license to hold tulips.', pay: 36, wants: { surface: 6, first: 2, clean: 2 }, mins: 55, tip: 'One thin wall all the way up, and the ridges show every wobble. Slow is smooth.' },
  { id: 'j12', model: 'wacky', fil: 'any', who: 'Gus, community garden', text: 'A WackyStacky Organizer by ZombieHamster, for the seed packets. The beans and the peas are not speaking.', pay: 62, wants: { accuracy: 4, first: 4, clean: 2 }, mins: 130, tip: 'Prints on its back with all eleven bins already in place. Too much squish welds them to the case, so go easy on the first layer.' },
  { id: 'j16', model: 'gyroid', fil: 'any', who: 'Sister Agnes, bell ringer', text: 'A stress ball, please. A gyroid in TPU, soft enough to squeeze through a whole wedding rehearsal.', pay: 60, wants: { clean: 4, first: 3, surface: 2 }, mins: 150, need: { mat: 'TPU' }, tip: 'TPU is slow and thirsty. Dry the roll, print at the speed it suggests, and expect strings.' },
  { id: 'm1', multi: 1, model: 'toadstool', who: 'Pip, puppet theater', text: 'The last toadstool was a hit. This time red with white spots, straight off the printer. No paint.', pay: 62, wants: { surface: 4, clean: 3, first: 1, time: 1 }, mins: 90, needs: 'supports', tip: 'Two colors, and the cap still starts in mid air. Turn supports on.' },
  { id: 'm2', multi: 1, model: 'rocket', who: 'Ada, age nine and a half', text: 'Can the fins be red? And blue windows? Rockets need windows.', pay: 58, wants: { first: 4, surface: 3, clean: 2 }, mins: 110, needs: 'brim', tip: 'Most layers use two tools. The brim still matters more than anything.' },
  { id: 'm3', multi: 1, model: 'tug', who: 'Tomas, model harbor', text: 'The whole harbor wants the tug now. Red below the waterline, black hull, white house.', pay: 74, wants: { surface: 4, clean: 3, first: 2, time: 1 }, mins: 95, tip: 'Four colors. Print with thicker layers and you halve the swaps.' },
  { id: 'm4', multi: 1, model: 'fisher', who: 'Wren, river trust', text: 'A kingfisher for the visitor center desk. Blue back, orange belly, and that beak has to be sharp.', pay: 96, wants: { surface: 5, clean: 3, first: 2, time: 2 }, mins: 70, tip: 'About three hundred tool swaps. A single nozzle will never make the deadline.' },
  { id: 'm5', multi: 1, model: 'dragon', who: 'Hattie, retired welder', text: 'The grandson took the last one to school. Now the whole class needs a Rope Dragon, starting with this one. White spikes, black eyes.', pay: 78, wants: { clean: 4, first: 3, surface: 3 }, mins: 150, tip: 'The spikes and toes are tiny color changes on almost every layer.' },
  { id: 'm6', multi: 1, model: 'pod', who: 'Yusuf, bike workshop', text: 'I need more PODULITH Drawers. Colored fronts this time, so I can remember which drawer the other drawers are in.', pay: 92, wants: { accuracy: 4, surface: 3, first: 3 }, mins: 330, tip: 'All the color is in the last few millimeters, so it costs hardly any swaps.' },
  { id: 'm7', multi: 1, model: 'heep', who: 'Marit, night bus driver', text: 'The other drivers all want a PIP Heep 4x4 now. Black tires and a white hardtop, please. We are starting a club.', pay: 84, wants: { surface: 4, first: 3, clean: 3 }, mins: 170, tip: 'Lying on its side, the hardtop shows up on every layer and the tires on most. A tool changer shrugs, a single nozzle sighs.' },
  { id: 'm10', multi: 1, model: 'toasty', who: 'Fern, vet', text: 'Another Toasty Duck, in full color. Red knitwear, orange bill, and jam on the toast. The first one gets more visitors than I do.', pay: 82, wants: { surface: 5, clean: 3, first: 2 }, mins: 150, tip: 'Four colors, and most layers use two or three. The eyes are tiny, so keep the purge clean.' },
  { id: 'm11', multi: 1, model: 'druid', who: 'Bram, tree surgeon', text: 'The crew wants a Mini Druid for every truck. Full color this time. White beard, dark antlers, and keep the frown. The frown is the whole point.', pay: 88, wants: { surface: 5, clean: 3, first: 2 }, mins: 170, tip: 'Four colors, and most layers use two or three. The eyes are tiny, so keep the purge clean.' },
  { id: 'm9', multi: 1, model: 'rigid', who: 'Walt, repair café', text: 'Another Rigid Organizer, black with an orange base and an orange top. People keep walking off with the plain one.', pay: 84, wants: { accuracy: 4, surface: 3, first: 3 }, mins: 150, tip: 'The color changes by height, so there are only three swaps in the whole print.' },
  { id: 'm8', multi: 1, model: 'wacky', who: 'Gus, community garden', text: 'Another WackyStacky Organizer, please, with a color for each row. Red for tomatoes, yellow for squash, blue for things I have forgotten.', pay: 92, wants: { accuracy: 4, surface: 3, first: 3 }, mins: 330, tip: 'Only the fronts change color, so every swap comes near the end of the print.' },
];
// shops and brands of this world. c: banner color, k: icon drawn on the banner
export const SPONSORS = [
  { id: 'yonder', name: 'East3D', line: 'Parts from where the sun comes up', perk: '20% off printers, parts and Hambrosia filament.', c: '#b4481a', ink: '#fff3df', rep: 30, swag: ['A $15 voucher', { money: 15 }] },
  { id: 'qwerty', name: 'CD-3D', line: 'Kits and rails, now in stereo', perk: 'Tuned frame parts. 40% less ringing, 4 more seconds on every fault.', c: '#23262b', ink: '#f2f2ee', rep: 30, swag: ['A stiffer frame brace. A little forgiveness in your event', { tol: .02 }] },
  { id: 'polly', name: 'Pollywanna', line: 'Filament worth repeating', perk: 'Rolls at half price, and no plastic bill on color orders.', c: '#0b6b4a', ink: '#fdf6e0', rep: 90, swag: ['A free roll', { roll: 1 }] },
  { id: 'biscuit', name: 'Biscuitcad', line: 'Cutters, glitter and crumbs', perk: 'Streams grow a third faster and tips are doubled.', c: '#e58aa8', ink: '#4a1f2d', rep: 90, swag: ['Glitter for the table. The judges smile', { talk: 2 }] },
  { id: 'snack', name: 'Matter Snackers', line: 'Bring your own napkins', perk: '+2 reputation with every order you ship.', c: '#1c4f8f', ink: '#ffe9a8', rep: 170, swag: ['A pretzel. Steadier hands in your event', { slow: .72 }] },
];
