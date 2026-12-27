// fancy plastic earns extra points and a little reputation, as long as you pick it yourself
export const special = f => f.fx === 'rainbow' ? [5, 'Rainbow'] : f.fx === 'shift' ? [5, 'Colour-shifting silk'] : f.fx === 'sprinkles' ? [4, 'Sprinkles'] : f.mat === 'Silk' ? [4, 'Silk'] : f.sparkle ? [3, 'Glitter'] : null;
export const swatch = f => { const dots = c => c.map((q, i) => `radial-gradient(circle at ${[24, 68, 46, 80, 30][i]}% ${[34, 24, 58, 66, 78][i]}%,${q} 0 7%,transparent 8%)`).join(); return f.fx === 'rainbow' ? 'linear-gradient(#ff7eb0,#ffc95e,#79dd9b,#6fb4ff,#c08bff)' : f.fx === 'shift' ? `linear-gradient(135deg,${f.color} 30%,${f.color2} 75%)` : f.fx === 'sprinkles' ? dots(['#e8447a', '#2f9be0', '#f2b21c', '#3fb56a', '#8a55d8']) + ',' + f.color : f.sparkle ? dots(['#fff', '#fff', '#fff', '#fff', '#fff']) + ',' + f.color : f.mat === 'Silk' ? `linear-gradient(120deg,${f.color} 25%,#ffe9cf 48%,${f.color} 70%)` : f.color; };
export const FILAMENTS = [
  { id: 'orange', brand: 'Pollywanna', name: 'PLA, signal orange', mat: 'PLA', color: '#f4702c', rough: .46, trans: .30, noz: 215, bed: 60, price: 15 },
  { id: 'white', brand: 'Pollywanna', name: 'PLA matte, chalk', mat: 'PLA', color: '#dcd8ce', rough: .82, trans: .12, noz: 215, bed: 60, price: 15 },
  { id: 'teal', brand: 'Matter Snackers', name: 'PLA, harbour teal', mat: 'PLA', color: '#128f86', rough: .44, trans: .26, noz: 215, bed: 60, price: 18 },
  { id: 'galaxy', brand: 'Kestrelment', name: 'PLA, galaxy black', mat: 'PLA', color: '#1c1d22', rough: .42, trans: .06, sparkle: .55, noz: 220, bed: 60, price: 24 },
  { id: 'copper', brand: 'Pollywanna', name: 'Silk PLA, copper', mat: 'Silk', color: '#c96f3f', rough: .27, metal: .72, trans: .04, noz: 225, bed: 60, price: 32 },
  { id: 'blue', brand: 'Kestrelment', name: 'PETG, deep blue', mat: 'PETG', color: '#1f5fc2', rough: .24, trans: .46, noz: 240, bed: 80, price: 26, ooze: .35 },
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
  { id: 'asaG', brand: 'Kestrelment', name: 'ASA, graphite', mat: 'ASA', color: '#3b3f43', rough: .64, trans: .05, noz: 255, bed: 100, price: 34 },
  { id: 'asaB', brand: 'Matter Snackers', name: 'ASA, workshop blue', mat: 'ASA', color: '#24589c', rough: .62, trans: .1, noz: 255, bed: 100, price: 34 },
];
// speeds in mm/s, flow in mm3/s, z0 is how far off the automatic levelling can be
export const MACHINES = [
  { id: 'k3', name: 'Kestrel i3', price: 0, max: 200, def: 80, acc: 1500, accK: 14, vt: 200, v1: 22, flow: 10.5, ring0: 85, ringW: 80, z0: .14, err: 1, spec: 'Open bed slinger, 200 mm/s', text: 'The bed swings back and forth. Honest, loud, and it taught everybody.' },
  { id: 'r1', name: 'Rattan R1', price: 220, max: 500, def: 250, acc: 10000, accK: 0, vt: 500, v1: 50, flow: 25, ring0: 300, ringW: 260, z0: .06, err: .8, box: 1, swapT: 38, purge: .32, spec: 'Enclosed CoreXY, 500 mm/s', text: 'Carbon rods, a glass door, and prints done before the coffee is.' },
  { id: 'cube', name: 'Kestrel Cube', price: 340, max: 400, def: 220, acc: 9000, accK: 0, vt: 450, v1: 50, flow: 24, ring0: 340, ringW: 240, z0: .04, err: .55, box: 1, swapT: 9, purge: .012, spec: 'Heated chamber CoreXY, linear rails', text: 'The rigid one. Holds size best, and takes the Thumb tool changer.' },
  { id: 'q4', name: 'Clackmaker Q4', price: 620, max: 500, def: 260, acc: 12000, accK: 0, vt: 500, v1: 50, flow: 30, ring0: 300, ringW: 260, z0: .06, err: .75, box: 1, tools: 4, swapT: 6.5, purge: .012, spec: 'Four toolheads on kinematic docks', text: 'Four complete hotends that click on and off. Colour with almost no waste.' },
  { id: 'mag', name: 'Magpie', price: 0, max: 600, def: 280, acc: 15000, accK: 0, vt: 600, v1: 50, flow: 28, ring0: 340, ringW: 260, z0: .05, err: .6, box: 1, swapT: 8, purge: .012, spec: 'Open source CoreXY', text: '' },
];
export const UPGRADES = [
  { id: 'feeder', only: 'r1', name: 'Rattan four-spool feeder', price: 120, text: 'Four colours through one nozzle. Every swap purges, so it is slow and makes a pile of scrap.' },
  { id: 'thumb', only: 'cube', name: 'Thumb tool changer', price: 220, text: 'One induction head and a rack of slim passive nozzles. Hot in seconds, next to no purge.' },
  { id: 'pstouch', only: 'k3', name: 'PSTouch', price: 45, text: 'Auto levelling for the Kestrel i3. A little pin taps nine spots before each print, so live Z starts nearly right. The enclosed printers already have their own.' },
  { id: 'touch', name: 'Grizzly Touch', price: 40, text: 'A five inch screen on a magnetic dock. Mid-print fixes take half as long.' },
  { id: 'halo', name: 'Grizzly Halo', price: 25, text: 'Status light bar. Goes red the moment something slips, so you get five more seconds.' },
  { id: 'glow', name: 'Grizzly Glow', price: 20, text: 'LED bar over the plate. Shows the target height while you set live Z.' },
  { id: 'claw', name: 'Grizzly Claw gears', price: 50, text: 'Hardened extruder gears that pull through a snagged spool. Fewer tangles stop a print.' },
  { id: 'jet', name: 'Grizzly Jet cooling', price: 60, text: 'A second part fan. Overhangs droop less and fine tips stay sharp.' },
  { id: 'breath', box: 1, name: 'Grizzly Breath heater', price: 65, text: 'Warms the chamber on enclosed printers. Made for ASA. PLA would rather have the door open.' },
  { id: 'dryer', name: 'Sunlounger dryer', price: 45, text: 'Dry filament oozes less. Far fewer strings.' },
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
export const INFILL = {
  grid: { name: 'Grid', ridge: .30, str: 1, d: 'M3 13 13 3M3 21 21 3M11 21 21 11M3 11 13 21M3 3 21 21M11 3 21 13', text: 'Fast and stiff. Its lines cross on every layer, so ridges can build up, catch the nozzle and scar the top.' },
  gyroid: { name: 'Gyroid', ridge: 0, str: 1, d: 'M3 7c3-5 6 5 9 0s6 5 9 0M3 13c3-5 6 5 9 0s6 5 9 0M3 19c3-5 6 5 9 0s6 5 9 0', text: 'Never crosses itself, so nothing to hit and a kinder base for the roof. Dense curves take a little longer.' },
  cubic: { name: 'Cubic', ridge: .05, str: 1.15, d: 'M3 8h18M3 17h18M4 21 14 3M12 21 21 6M20 21 10 3M12 21 3 6', text: 'Stacked cubes, strong from every side. Lines still cross, but somewhere new on each layer.' },
  lightning: { name: 'Lightning', ridge: 0, str: .1, d: 'M3 12h5l4-5h4M8 12l4 5h9M16 7l3-4M12 17l-3 4M16 7l5 3', text: 'Thin branches that only hold up the roof. Quick and light, and no help at all with strength.' },
};
// wants: weights for the final grade
export const JOBS = [
  { id: 'j1', model: 'cube', fil: 'orange', who: 'Imani, school makerspace', text: 'Our printer is off by something. Can you print me a cube that measures a true 20 mm?', pay: 18, wants: { first: 3, accuracy: 4, surface: 2 }, mins: 16, tip: 'Leave the settings as they are for this one. Just nail the first layer.' },
  { id: 'j2', model: 'tug', fil: 'orange', who: 'Tomas, model harbour', text: 'One little tug for the harbour. The windows need clean edges and no hairs.', pay: 26, wants: { surface: 4, clean: 3, first: 2 }, mins: 38, tip: 'Thin layers help the bow. Too hot leaves strings in the windows.' },
  { id: 'j3', model: 'hook', fil: 'any', who: 'Bea, corner café', text: 'A coat hook by the door. Wet winter coats, so please make it strong.', pay: 28, wants: { strength: 5, first: 2, time: 2 }, mins: 16, tip: 'More walls beat more infill.' },
  { id: 'j4', model: 'vase', fil: 'white', who: 'Noor, florist', text: 'A twisted vase for dried stems. I want light sliding down it, not wobbles.', pay: 34, wants: { surface: 6, first: 2, clean: 1 }, mins: 50, tip: 'Tall thin walls show ringing. Slow down.' },
  { id: 'j5', model: 'toadstool', fil: 'any', who: 'Pip, puppet theatre', text: 'A toadstool for the forest scene. The underside of the cap is what the front row sees.', pay: 38, wants: { surface: 5, clean: 3, first: 1 }, mins: 52, needs: 'supports', tip: 'That cap starts in mid air. Turn supports on, then peel them off.' },
  { id: 'j6', model: 'gear', fil: 'any', who: 'Ruth, clock repair', text: 'A herringbone gear to replace a stripped one. It has to mesh, and it has to last.', pay: 44, wants: { accuracy: 5, strength: 4, first: 2 }, mins: 62, tip: 'A squashed first layer swells the teeth.' },
  { id: 'j7', model: 'gyroid', fil: 'any', who: 'Leo, maths teacher', text: 'A gyroid I can pass round the class. Every hole should be clean.', pay: 46, wants: { clean: 5, surface: 4, first: 1 }, mins: 50, tip: 'Hundreds of travel moves. Run cooler or dry your filament.' },
  { id: 'j8', model: 'rocket', fil: 'any', who: 'Ada, age nine', text: 'A rocket please. It has to stand up by itself and not fall over while you make it.', pay: 40, wants: { first: 4, surface: 3, clean: 2 }, mins: 36, needs: 'brim', tip: 'Tall, on small feet. A brim holds it down.' },
  { id: 'j9', model: 'dragon', fil: 'teal', who: 'Hattie, retired welder', text: 'A Rope Dragon by Built_under_Bot, for my grandson. It has to wiggle. If it does not wiggle, he will know.', pay: 48, wants: { clean: 4, first: 4, surface: 2 }, mins: 80, tip: 'Fourteen pieces, printed already joined. A first layer squashed too flat welds the joints together.' },
  { id: 'j10', model: 'pod', fil: 'any', who: 'Yusuf, bike workshop', text: 'PODULITH Drawers, the Verrari3d ones. I am starting with three. Everybody says they are starting with three.', pay: 64, wants: { accuracy: 5, first: 3, strength: 2 }, mins: 135, tip: 'It prints standing on its back with the drawers already inside. Half a millimetre of air is all that lets them slide.' },
  { id: 'j11', model: 'heep', fil: 'any', who: 'Marit, night bus driver', text: 'A PIP Heep 4x4 by Wreckemdude, for my dashboard. If the wheels do not turn, it is a brick, and I have a brick.', pay: 52, wants: { first: 4, clean: 3, surface: 3 }, mins: 110, tip: 'Prints lying on its side, body and wheels in one go, half a millimetre apart. Every slope is 45 degrees, so leave the supports off.' },
  { id: 'j15', model: 'toasty', fil: 'macaw', who: 'Fern, vet', text: 'A Toasty Duck by KarenWowDesigns, for the waiting room. It has a hat, a scarf and its own toast. The dogs are already jealous.', pay: 42, wants: { surface: 4, first: 3, clean: 2 }, mins: 60, tip: 'It sits on a wide flat base, and everything that sticks out slopes at 45 degrees. No supports. The bill needs good cooling.' },
  { id: 'j14', model: 'rigid', fil: 'any', who: 'Walt, repair café', text: 'A Rigid Organizer by K2_Heaven, for the front counter. Something rigid. The last one was a cereal box.', pay: 60, wants: { accuracy: 4, first: 3, clean: 3 }, mins: 130, tip: 'It stands on its flat bottom and needs no supports. The mesh is all short hops, so keep it cool and dry or it will string.' },
  { id: 'j13', model: 'vase7', fil: 'any', who: 'Ms Moneypurge, front desk', text: 'A Vase 007 by StubblePrinter, for reception. It has a licence to hold tulips.', pay: 36, wants: { surface: 6, first: 2, clean: 2 }, mins: 55, tip: 'One thin wall all the way up, and the ridges show every wobble. Slow is smooth.' },
  { id: 'j12', model: 'wacky', fil: 'any', who: 'Gus, allotment society', text: 'A WackyStacky Organizer by ZombieHamster, for the seed packets. The beans and the peas are not speaking.', pay: 62, wants: { accuracy: 4, first: 4, clean: 2 }, mins: 130, tip: 'Prints on its back with all eleven bins already in place. Too much squish welds them to the case, so go easy on the first layer.' },
  { id: 'm1', multi: 1, model: 'toadstool', who: 'Pip, puppet theatre', text: 'The last toadstool was a hit. This time red with white spots, straight off the printer. No paint.', pay: 62, wants: { surface: 4, clean: 3, first: 1, time: 1 }, mins: 90, needs: 'supports', tip: 'Two colours, and the cap still starts in mid air. Turn supports on.' },
  { id: 'm2', multi: 1, model: 'rocket', who: 'Ada, age nine and a half', text: 'Can the fins be red? And blue windows? Rockets need windows.', pay: 58, wants: { first: 4, surface: 3, clean: 2 }, mins: 110, needs: 'brim', tip: 'Most layers use two tools. The brim still matters more than anything.' },
  { id: 'm3', multi: 1, model: 'tug', who: 'Tomas, model harbour', text: 'The whole harbour wants the tug now. Red below the waterline, black hull, white house.', pay: 74, wants: { surface: 4, clean: 3, first: 2, time: 1 }, mins: 95, tip: 'Four colours. Print with thicker layers and you halve the swaps.' },
  { id: 'm4', multi: 1, model: 'fisher', who: 'Wren, river trust', text: 'A kingfisher for the visitor centre desk. Blue back, orange belly, and that beak has to be sharp.', pay: 96, wants: { surface: 5, clean: 3, first: 2, time: 2 }, mins: 70, tip: 'About three hundred tool swaps. A single nozzle will never make the deadline.' },
  { id: 'm5', multi: 1, model: 'dragon', who: 'Hattie, retired welder', text: 'The grandson took the last one to school. Now the whole class needs a Rope Dragon, starting with this one. White spikes, black eyes.', pay: 78, wants: { clean: 4, first: 3, surface: 3 }, mins: 150, tip: 'The spikes and toes are tiny colour changes on almost every layer.' },
  { id: 'm6', multi: 1, model: 'pod', who: 'Yusuf, bike workshop', text: 'I need more PODULITH Drawers. Coloured fronts this time, so I can remember which drawer the other drawers are in.', pay: 92, wants: { accuracy: 4, surface: 3, first: 3 }, mins: 330, tip: 'All the colour is in the last few millimetres, so it costs hardly any swaps.' },
  { id: 'm7', multi: 1, model: 'heep', who: 'Marit, night bus driver', text: 'The other drivers all want a PIP Heep 4x4 now. Black tyres and a white hardtop, please. We are starting a club.', pay: 84, wants: { surface: 4, first: 3, clean: 3 }, mins: 170, tip: 'Lying on its side, the hardtop shows up on every layer and the tyres on most. A tool changer shrugs, a single nozzle sighs.' },
  { id: 'm10', multi: 1, model: 'toasty', who: 'Fern, vet', text: 'Another Toasty Duck, in full colour. Red woollies, orange bill, and jam on the toast. The first one gets more visitors than I do.', pay: 82, wants: { surface: 5, clean: 3, first: 2 }, mins: 150, tip: 'Four colours, and most layers use two or three. The eyes are tiny, so keep the purge clean.' },
  { id: 'm9', multi: 1, model: 'rigid', who: 'Walt, repair café', text: 'Another Rigid Organizer, black with an orange base and an orange top. People keep walking off with the plain one.', pay: 84, wants: { accuracy: 4, surface: 3, first: 3 }, mins: 150, tip: 'The colour changes by height, so there are only three swaps in the whole print.' },
  { id: 'm8', multi: 1, model: 'wacky', who: 'Gus, allotment society', text: 'Another WackyStacky Organizer, please, with a colour for each row. Red for tomatoes, yellow for squash, blue for things I have forgotten.', pay: 92, wants: { accuracy: 4, surface: 3, first: 3 }, mins: 330, tip: 'Only the fronts change colour, so every swap comes near the end of the print.' },
];
// shops and brands of this world. c: banner colour, k: icon drawn on the banner
export const SPONSORS = [
  { id: 'yonder', name: 'East3D', line: 'Parts from where the sun comes up', perk: '20% off printers and parts.', c: '#b4481a', ink: '#fff3df', rep: 30, swag: ['A $15 voucher', { money: 15 }] },
  { id: 'qwerty', name: 'CD-3D', line: 'Kits and rails, now in stereo', perk: 'Tuned frame parts. 40% less ringing, 4 more seconds on every fault.', c: '#23262b', ink: '#f2f2ee', rep: 30, swag: ['A stiffer frame brace. Forgiving squish-off', { tol: .02 }] },
  { id: 'polly', name: 'Pollywanna', line: 'Filament worth repeating', perk: 'Rolls at half price, and no plastic bill on colour orders.', c: '#0b6b4a', ink: '#fdf6e0', rep: 90, swag: ['A free roll', { roll: 1 }] },
  { id: 'biscuit', name: 'Biscuitcad', line: 'Cutters, glitter and crumbs', perk: 'Streams grow a third faster and tips are doubled.', c: '#e58aa8', ink: '#4a1f2d', rep: 90, swag: ['Glitter for the table. The judges smile', { talk: 2 }] },
  { id: 'snack', name: 'Matter Snackers', line: 'Bring your own napkins', perk: '+2 reputation with every order you ship.', c: '#1c4f8f', ink: '#ffe9a8', rep: 170, swag: ['A pretzel. Steadier hands in the squish-off', { slow: .72 }] },
];
