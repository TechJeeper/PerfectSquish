// The version number on the loading screen, and what changed in each one. Newest first.
// Every update that goes live gets an entry here: 0.x for new things, 0.x.y for fixes only.
export const LOG = [
  { v: '0.43', name: 'Belt it out', date: 'January 2, 2027', added: [
    'BubbleBelt Pro, a belt printer you build from a kit. East3D sends the hardware, your own printer makes the body, and the last job is getting the belt tension right.',
    'It prints in slanted 45 degree layers, and the finished part rides off the end into a bin. Then the next one starts by itself: as many as you ask for, or until the roll is empty.',
    'Not every model likes a belt. The slicer rates each one Good, Tricky or Poor, shows what would start in mid air, and lets you choose which side goes first.',
  ] },
  { v: '0.42', name: 'Now playing', date: 'January 1, 2027', added: [
    'Vintage Bluetooth Speaker by VintageMaker, a new kit in the shop: print an old table radio, hide the little speaker inside, then turn it on.',
    'A MakerCrisp from VintageMaker to swap for. That makes 13, and a slightly bigger case to hang them in.',
  ] },
  { v: '0.41', name: 'Mix it up', date: 'January 1, 2027', added: [
    'Printers that hold more than one color can change color at a layer too, on any model, painted or not. Look for Color changes under Paint. The printer changes over by itself.',
    'Glow in the dark filament in the paint box, and in its own row when you pick a color for a tool. Glow PLA mixes with any other PLA.',
  ], fixed: [
    'Decorating your shop is now the Space button, in the same row as Printers, Parts, Filament and Kits.',
  ] },
  { v: '0.40', name: 'Peanut butter and unjam', date: 'January 1, 2027', added: [
    'Biscuitcad PB&Unjam, $14 under Parts: a brass rod in a mint handle. When the nozzle clogs or a color gets stuck, an “Unjam it” button appears, and one click clears it.',
  ], fixed: [] },
  { v: '0.39', name: 'Print Sets', date: 'January 1, 2027', added: [
    'Print Sets: one project in a box, with the hardware, two or three parts to print and a snack. The shop has one at a time and brings a different one after every 8 finished prints. There are 12 to collect. Look under Shop, Kits.',
    'Every finished set does something. Put it on your bench and press its button, or tap it: a clock that tells the real time, a marble run, a catapult that knows where your mug is, a tiny arcade you can play and eight more.',
    'Finished sets can go on your table at a fest, and finishing all 12 earns an achievement.',
    'The game icon has a dark orange background, so it stands out on light and dark screens.',
    'The spaghetti camera has an on/off switch, under Parts and next to Supports before you print. Turn it off if you want to meet the blob of death.',
    'A Buy Merch button on the title screen and in Settings. The title screen is tidier and easier to read, too.',
  ], fixed: [
    'Spools now fit inside the four-spool feeder on the Rattan R1, under a lid that closes over them.',
  ] },
  { v: '0.38', name: 'Make it yours', date: 'January 1, 2027', added: [
    'Decorate your shop: wall paint, wood or brick, pegboard colors, a light strip, desk mats, a corkboard and one of your own prints on the desk. Tap anything to try it on before you pay. Look under Shop.',
    'One poster to start with and seven to earn, from fests, sponsors, shows and the filament you own.',
    'Customers who give you five stars send a photo for the corkboard.',
    'Nozzle sizes: buy 0.2, 0.6 and 0.8 mm nozzles under Parts and pick one before you print. Small ones draw fine detail slowly, big ones are quick and strong. Some customers now ask for one.',
    'Sandbox: every printer, filament, model and decoration unlocked, with no money and no achievements. Your real shop stays just as you left it. Look in Settings.',
  ], fixed: [] },
  { v: '0.37', name: 'Stab or no stab', date: 'December 31, 2026', added: [
    'Opening a new roll is now in your hands. Tear it: drag across the top of the bag, with a slide bar that shows how far to go. Stab it: pick the exact spot where the blade goes in.',
    'The bag looks like a real one: film sucked tight onto the roll you just bought, crumpled at the corners. The first hole lets the air in and it all goes slack.',
    'How straight you tear, and what is under the blade, nudges what the community says about it. Or press Do it for me.',
    'MakerCrisps have an In one color button, next to Print a plate.',
  ], fixed: [
    'StubblePrinter now takes any MakerCrisp made in one color. Silk, glitter and glow used to be refused, and with a multi-color printer no crisp ever counted. Your last one-color crisp is also kept for StubblePrinter.',
  ] },
  { v: '0.36', name: 'Some assembly required', date: 'December 31, 2026', added: [
    'HugeForge Flower by BizLiz, a peony painted with nothing but thickness. It prints solid in 0.08 mm layers, dark colors first, and the thin light ones let the dark ones show through.',
    'With one nozzle the color changes are already set from the rolls you own. With a multi-color printer it runs by itself. On your shelf and at a fest it sits on a plate stand.',
    'View kit: stand a finished kit on your bench, as big as on a fest table, and turn it around. Look under Models, in Your kits.',
    'Kit parts print much closer to real size: headphones a third bigger, speakers 40%, the DeathSmasher 60% and the blaster 70%. They need more filament too.',
    'Kits have their own section in the shop, next to Printers, Parts and Filament.',
  ], fixed: [
    'Big kit parts no longer print past the edge of a small bed. The game offers your bigger printer instead.',
    'Back in the slicer returns to the kit you were printing a part for.',
    'Models with a license can now be printed for yourself, as the Library always promised. Look for the Print button.',
    'The spools of the Rattan Feeder Lite no longer stand in front of your finished print, on the bench or at a fest.',
  ] },
  { v: '0.35.2', name: 'Stay in your lane', date: 'December 31, 2026', added: [], fixed: [
    'The text on the 2027 party headband card no longer slips under the picture.',
  ] },
  { v: '0.35.1', name: 'New sign out front', date: 'December 31, 2026', added: [
    'A new icon: a little printer making a rainbow PS. If you installed the game, your device may keep the old icon for a while.',
  ], fixed: [] },
  { v: '0.35', name: 'Midnight snap', date: 'December 31, 2026', added: [
    'A 2027 party headband, free to print until the end of January 1. The zero is a clock, one minute to midnight. After that it is gone, but any you print are yours to keep.',
    'Share your headband with #SquishInto2027. The first share earns 20 bonus reputation.',
  ], fixed: [] },
  { v: '0.34', name: 'Layer by layer', date: 'December 30, 2026', added: [
    'A simpler loading screen: strands of dark filament go down back and forth and build up the screen like a print.',
  ], fixed: [] },
  { v: '0.33', name: 'Warming up', date: 'December 30, 2026', added: [
    'The loading screen is no longer just black: a printer builds the tugboat, layer by layer, while the game loads.',
  ], fixed: [] },
  { v: '0.32', name: 'Slide to flex', date: 'December 30, 2026', added: [
    'A slide line under the plate when you flex it: the knob follows your finger, and the lit end shows which way to slide next and how far.',
  ], fixed: [] },
  { v: '0.31', name: 'Trophy shelf', date: 'December 30, 2026', added: [
    '21 new achievements, 40 in all: from a hundred prints shipped, eight colors in one print and glow in the dark, to all five fests won and a print that survived a blackout.',
    'Achievements you count, like fests won or five-star reviews, show how far along you are. The ones you have come first.',
    'Shops that already did the work get the credit right away.',
  ], fixed: [] },
  { v: '0.30.1', name: 'Tune-up', date: 'December 30, 2026', added: [], fixed: [
    'The first visit downloads less and loads its files all at once.',
    'Slicing is faster, and the slices are exactly the same.',
    'Less work every frame, so prints should run smoother and cooler on phones and laptops.',
    'Switching printers and spaghetti failures no longer use up more and more memory.',
    'After stopping a print, the camera stays where it should instead of chasing the nozzle.',
    'Buying the Thumb with a Kestrel Cube+ on the bench fits it right away.',
    'The status light no longer stays red after you stop a failed print.',
  ] },
  { v: '0.30', name: 'Top shelf', date: 'December 30, 2026', added: [
    'Rattan H3O, $1,900: nine tools, swaps in under six seconds, a chamber that heats to 65 °C and a nine-spool feeder on top. Eight tools print color. The ninth feeds soft TPU three times as fast.',
    'Kestrel Cube+, $760: the most accurate printer in the shop. Its chamber heats to 55 °C, the vents open by themselves for PLA, and it wipes its own nozzle, so blobs are rare. It takes the Thumb tool changer for eight colors.',
  ], fixed: [] },
  { v: '0.29.1', name: 'Sold out', date: 'December 29, 2026', added: [
    'Pollywanna Z-Flex, the bendy PETG everybody wants, is in the filament shop in three colors. All of them are sold out.',
  ], fixed: [] },
  { v: '0.29', name: 'Moving day', date: 'December 29, 2026', added: [
    'Back up or move your shop, in Settings. Save a file with everything in it, or copy a code and paste it on another device.',
    'Loading a shop shows what is in it first, and Settings can bring back the one you had before.',
  ], fixed: [] },
  { v: '0.28.1', name: 'All PETG', date: 'December 29, 2026', added: [
    'PETGAmerica, a shop that sells nothing but PETG: seventeen rolls in basic, matte, clear, shimmer, silk, fade, two-tone, carbon fiber and glow. They dry it well, so it strings less than other PETG.',
    'Fade filament goes from one color to another and back as the print gets taller.',
    'Two-tone filament has two colors side by side in one strand, so a print changes color as you walk around it.',
    'Carbon fiber PETG: stiff and matte. Like glow filament, it needs the hardened nozzle.',
  ], fixed: [] },
  { v: '0.28', name: 'Open top', date: 'December 29, 2026', added: [
    'Top layers and Bottom layers in the slicer, from 0 to 8. With no top layers the infill stays open for everybody to see. With no bottom layers only walls and infill touch the plate, so it holds on less.',
    'Too few top layers for the infill underneath, and the roof sinks between the lines.',
    'A new kind of order: somebody who wants to see the gyroid.',
    'Extra benches: open an order and pick which printer it goes to. In the shop you choose which printer stands on which bench.',
    'It matters which printer you leave alone: a precise or closed one fails less often, ASA and ABS want a closed one, and fussy orders are riskier.',
    'The third bench costs $1200 instead of $1500.',
  ], fixed: [
    'An order you opened always printed on your main printer, even with a second bench.',
    'Tapping Flex it for me again and again kept the plate from ever finishing.',
    'Gyroid infill now reaches the walls.',
    'Messages no longer hide behind the menu on a computer.',
  ] },
  { v: '0.27.4', name: 'Lights out', date: 'December 29, 2026', added: [], fixed: [
    'The UV light button only shows up when the print has glow filament in it.',
  ] },
  { v: '0.27.3', name: 'Look around', date: 'December 29, 2026', added: [
    'On a phone you can tuck the menu away: tap the handle at its top edge, or swipe it down. Then drag to look around your bench, and use two fingers to move and zoom. The handle, a swipe up or any tab brings it back.',
  ], fixed: [] },
  { v: '0.27.2', name: 'Family size bag', date: 'December 29, 2026', added: [
    'Parts that do not touch each other now come off the plate one by one when you flex it. Each one rides the bend, pops loose and hops by itself. That goes for crisps, several copies and kits with loose parts.',
  ], fixed: [
    'The glue stick only stands on the bench while you own bed adhesive.',
    '“Print a plate” fills the plate with MakerCrisps: 20 on a standard bed, 9 on the Rattan Mini. If you are short on filament, it prints as many as you have enough for.',
    'Crisps sit closer together and use lighter infill. Because they lie flat, a full plate is no riskier than six were.',
  ] },
  { v: '0.27.1', name: 'Extra crispy', date: 'December 29, 2026', added: [
    'Community has a MakerCrisps card above the fests, and the bowl and the case can be tapped to see your collection.',
    'With two rolls that go together, your crisps start out in two colors, with the color change already set.',
    'More kinds of visitors come over for the crisps, and one maker only wants a plain one.',
    'A full crisp case is worth 3 extra points at every fest.',
  ], fixed: [
    'Crisps and their bowl are shown at real size on fest tables: 40 mm across, like the real thing.',
    'Prints you make for yourself no longer count toward your star rating. Only customers do.',
    'Closing the page in the middle of a fest no longer lets you go in again and swap some more.',
    'The swap screen says which crisp you give away, how many swaps are left and why a rare one is out of reach.',
    'Back in the slicer returns to MakerCrisps, Escape closes the letters box, and the leaning crisp stands on the bench instead of just above it.',
  ] },
  { v: '0.27', name: 'Crisp exchange', date: 'December 28, 2026', added: [
    'MakerCrisps, by K2_Heaven: calling cards the size of a poker chip, with your own letters on them. Print a plate under Models. A color change at the letters makes them two colors on any printer.',
    'Take your crisp bowl to a fest. It brings a fourth visitor to your table, and only your best three answers count.',
    'Swap crisps with other makers, two at each fest. There are twelve to collect, two of them rare. The rare ones want a special crisp that scored 85 or better. Your collection hangs in a case under the shelf.',
    'A new achievement for the full set.',
    'Solar Filament, fifteen new rolls from Troy, Michigan, with Old Computer colors: platinum, the same platinum after thirty years by the window, and two old laptop grays.',
    'Mystery spools: a cheap full roll of Solar Filament. You find out which one when you open the bag.',
  ], fixed: [
    'On a computer, the menu no longer covers part of the pop-up windows.',
  ] },
  { v: '0.26', name: 'Rack them up', date: 'December 28, 2026', added: [
    'Your filament has a RepRack along the top of the pegboard: printed brackets, two rails, and room for fifteen rolls. It fills up as you buy more, and each roll shows how much is left. Open Filament in the shop to look up at it.',
    'The pliers, the drivers and the ruler moved down to make room.',
  ], fixed: [
    'Going from close-up to time lapse turns the camera back to the whole print.',
    'The strand held by a K2_Klip has the color of its roll again instead of black.',
  ] },
  { v: '0.25.3', name: 'Tidy shelves', date: 'December 28, 2026', fixed: [
    'Models only lists the kits you own. The others wait in the shop.',
    'Hambrosia no longer has a button of its own among the filament types. Its rolls are under ASA and ABS, where they belong. Glow PLA shows up under PLA too.',
  ] },
  { v: '0.25.2', name: 'Right way up', date: 'December 28, 2026', fixed: [
    'The heat gun was upside down. It has a proper pistol grip, a trigger at the front, a cord that goes somewhere, and hot air that no longer looks like whiskers.',
    'The heat gun and the pocket torch have solid metal nozzles now. You could see straight through them.',
  ] },
  { v: '0.25.1', name: 'Steady glow', date: 'December 28, 2026', added: [
    'On a computer, the Orders, Models, Community and Shop menu stays at the top of the sidebar while you scroll.',
  ], fixed: [
    'The room no longer flickers under the UV light.',
  ] },
  { v: '0.25', name: 'Lights out', date: 'December 28, 2026', added: [
    'Glow in the dark PLA. Six Pollychroma Luminous rolls keep their color day and night: green, blue, yellow, orange, pink and a gradient rainbow. Three Glow rolls are pale by day and light up green, blue or purple.',
    'The powder that glows grinds brass away, so glow rolls need the new hardened steel nozzle.',
    'A UV light for looking at finished prints. The workshop goes dark, the glow charges up, and glow rolls and prints on the shelf light up too.',
    'Once you own the hardened nozzle, Odile the night nurse has an order that glows.',
  ] },
  { v: '0.24.4', name: 'Small druid', date: 'December 28, 2026', added: [
    'Mini Druid by Wrekster, a grumpy little block of a man with a big beard and antlers. He prints standing up with no supports, in one color or four.',
    'Bram the tree surgeon has two orders for him, and he might turn up on CoolMakes and MakerSet.',
  ] },
  { v: '0.24.3', name: 'Eight is enough', date: 'December 28, 2026', fixed: [
    'A Kestrel Cube or Magpie with the Thumb tool changer could always print eight colors, but only showed four rolls. All eight now hang on its sides.',
  ] },
  { v: '0.24.2', name: 'Lights up', date: 'December 28, 2026', added: [
    'The pocket torch is a real torch now, with a flame that flickers and roars. Strings go out with a spark and a curl of smoke.',
    'No torch yet? You can see the heat gun you are cleaning up with.',
    'Finished kits stand on your fest table at the size of the real thing, and the camera makes room for them.',
  ] },
  { v: '0.24.1', name: 'Jelly shelf', date: 'December 28, 2026', added: [
    'Ten more colors of PETG: five solids, three translucent ones, a glitter and a rainbow.',
  ] },
  { v: '0.24', name: 'Filament of the Hogs', date: 'December 28, 2026', added: [
    'East3D has its own filament now: Hambrosia. Eight colors of ASA, with two that glitter and two that change color, and six colors of ABS, all on cardboard spools.',
    'ABS is new. It is cheap and tough, but it smells, it warps on an open printer, and it does not like the sun. Some customers will ask for it, and the hot parts of a Magpie can be ABS too.',
    'The filament shop has buttons to show one kind of plastic at a time.',
  ] },
  { v: '0.23.2', name: 'Sticky fingers', date: 'December 28, 2026', added: [
    'The plate gets dirty bit by bit. Every print leaves fingerprints, smears, or a ghost of the part, never in the same place twice. If it is still clean enough you go straight to printing. If you leave it, it gets worse, and prints start to let go.',
    'Every printer and every build plate keeps its own dirt.',
  ], fixed: [
    'Rolls of rainbow, color shift, sprinkle and glitter filament now look like the plastic they print.',
  ] },
  { v: '0.23.1', name: 'Turn it up', date: 'December 28, 2026', added: [
    'A new kit at East3D: the DesperationSound Geoid, a pair of bookshelf speakers. Print the cabinets, baffles, rings and stand-offs, and give the cabinets thick walls so they do not buzz.',
  ], fixed: [
    'On phones, the photo you send to get your Magpie’s serial number now shows the whole printer.',
    'On small phones, the number of people watching MakerSet no longer covers its name.',
  ] },
  { v: '0.23', name: 'New trouble', date: 'December 28, 2026', added: [
    'Four new things can go wrong while you print: a strand of plastic stops the fan, the nozzle clogs, a color change jams in the feeder, or a support breaks loose. Each has its own clues and its own fix.',
    'The first time you meet one of them, the card tells you what it is.',
    'Very rarely, the power goes out.',
    'Two new kits at East3D: Headamommy headphones and the OutOfParts Preacher, a foam dart blaster. Print the parts, finish the kit for reputation, and show it off at a fest.',
    'Everything that takes more than one print now has its own folder under Models, in Kits.',
    'Your finished DeathSmasher can go on your fest table, or to CoolMakes. The loose parts of a build no longer show up there one by one.',
  ], fixed: [
    'Fest games keep their big button on screen on small phones.',
    'On an upright phone, the camera moves so you can see what broke under the card.',
    'The clues for a stuck spool are clearer, so you can tell it from a clogged nozzle.',
    'Cleaning the nozzle is now called wiping it, because you can unclog it too.',
  ] },
  { v: '0.22.2', name: 'Fresh coffee', date: 'December 28, 2026', added: [
    'There is a different mug on the desk every time you open the game. To stick with a favorite, choose Keep this one in Settings.',
  ] },
  { v: '0.22.1', name: 'Unblocked', date: 'December 28, 2026', added: [
    'If a browser or an ad blocker stops the game from running, the page now says so and tells you what to change.',
    'The installed game checks for a new version when you open it, and starts straight into it.',
  ], fixed: [
    'No more plain white page when a blocker stops part of the site.',
    'Browsers that scramble graphics to stop tracking no longer get a patchy, camouflage colored workshop.',
  ] },
  { v: '0.22', name: 'New faces', date: 'December 28, 2026', added: [
    'Zed, Zee and UnrealSam have been completely resculpted: real faces, hair, hands and clothes, eyes that look around, and mouths that move when they talk.',
    'A gentler start: the first repair comes with a hint, the nozzle help stays for three prints, and the slicer hides what you do not need yet.',
    'UnrealSam watches from the corner during a DeathSmasher fight, and you can leave a match early.',
  ], fixed: [
    'The picture no longer stays blurry for the rest of the visit after a slow moment.',
    'The Models tab opens at once, and the pictures fill in as you look.',
    'Phones with fast screens stay cooler and use less battery.',
    'Fests, the DeathSmasher arena and MakerSet give their memory back when you leave.',
    'Updates download much less, because the parts that did not change are kept.',
    'Going to the title screen while painting no longer breaks touch and mouse.',
    'Repainting an order no longer pays you twice, and the paint bonus needs some actual paint.',
    'Pressing Escape while the game is working on a model now cancels it properly.',
    'Colors you brush on are never merged away. Fill stops at other colors, and Undo is always in reach.',
    'DeathSmasher results say where you finished, and list all five drivers.',
    'The top bar fits on small phones and no longer slips behind the panel in landscape.',
    'The Cutie Plus only adds to the power bill when it heats its chamber for ASA.',
  ] },
  { v: '0.21.5', name: 'Ship shape', date: 'December 28, 2026', fixed: [
    'Tugboat regatta: every boat now races all the way to the finish line, and you see who came first, second and third.',
  ] },
  { v: '0.21.4', name: 'Ghost busted', date: 'December 28, 2026', fixed: [
    'A finished print no longer leaves a ghost trail when the score slides in.',
  ] },
  { v: '0.21.3', name: 'Found the clips', date: 'December 28, 2026', fixed: [
    'K2_Klips are listed under Models too, at the top of the Library.',
  ] },
  { v: '0.21.2', name: 'Get a grip', date: 'December 28, 2026', fixed: [
    'K2_Klips now clip onto a strand of the roll instead of resting on top of it.',
    'It is clear which sponsor you have, and that signing another one replaces it.',
  ] },
  { v: '0.21.1', name: 'Hex appeal', date: 'December 28, 2026', fixed: [
    'K2_Klips are hexagons now.',
  ] },
  { v: '0.21', name: 'Paint job', date: 'December 28, 2026', added: [
    'Paint any model right in the slicer, library models and orders included. Brush colors on or fill whole faces, and it prints that way. Needs a printer with more than one color.',
    'Hand painted prints score 4 extra points, and keep their colors on the shelf and at fests.',
  ] },
  { v: '0.20', name: 'Brush with greatness', date: 'December 28, 2026', added: [
    'Paint your own models. Upload an STL or 3MF, choose Paint this model, and use a brush or fill whole faces. Needs a printer with more than one color.',
    'Your very first print now tells you whether to press Closer or Higher, and about how many times.',
  ] },
  { v: '0.19', name: 'Everything in its place', date: 'December 28, 2026', added: [
    'K2_Klips by K2_Heaven, in the shop under Filament. Print nine at a time and they go on your rolls. Clipped rolls tangle half as often, and even less with PETG clips.',
    'The Sunlounger dryer stands on your desk once you buy it, with a roll inside.',
    'The bench and the printer only show filament you own, and each roll shows how much is left.',
    'The shelf shows your six best prints, one of each model.',
  ], fixed: [
    'Prints on the shelf no longer stand inside each other.',
    'Every build plate has its own label, including the East3D sheet.',
    'Red dots from the last sliced model no longer show under a model you upload.',
  ] },
  { v: '0.18', name: 'New kids on the bench', date: 'December 28, 2026', added: [
    'Rattan Mini: a small, quick bed slinger with one arm that levels itself. Its plate fits up to four copies',
    'Rattan Feeder Lite: four open spools for the Mini, and the cheapest way to print in four colors. Every swap flicks a scrap onto your desk',
    'Smoothie Carbon: a lot of enclosed printer for the money, with a side fan your viewers will complain about',
    'Cutie Plus: a heated chamber that keeps ASA flat, and a power bill to match',
    'So-Low SV-Ate: the bed stands still and the whole gantry climbs. Fits twelve copies, and gets better over its first four prints',
    'The printer shop is sorted into Starter, Fast and enclosed, Multicolor and For tinkerers',
  ] },
  { v: '0.17.2', name: 'Three of a kind', date: 'December 28, 2026', fixed: [
    'CoolMakes is now hosted by Cal, Jose and Tim, and all three have something to say about your print',
  ] },
  { v: '0.17.1', name: 'Poultry in motion', date: 'December 28, 2026', fixed: [
    'The CoolMakes mug now has a freezing cold chicken on it instead of an ice cube',
  ] },
  { v: '0.17', name: 'Mug life', date: 'December 27, 2026', added: [
    'The mug on the desk has a print on it now. Seven to choose from: Printventory, CoolMakes, Verrari3D, ZombieHamster, one for each side of the bag debate, and one covered in stickers',
    'Tap the mug to swap it, or pick one in Settings',
  ] },
  { v: '0.16.1', name: 'Longer bouts', date: 'December 27, 2026', added: [
    'A new icon: one very happy squish',
    'More things for UnrealSam to shout',
  ], fixed: [
    'DeathSmasher rounds last about three times as long. Heads take more hits and lean further as the neck gives way',
  ] },
  { v: '0.16', name: 'Off with their heads', date: 'December 27, 2026', added: [
    'DeathSmasher, rebuilt after proper research into the real thing. Five tracked cars with little riders, clubs mounted on the back, and a kill switch in the neck. Knock a head off and that car stops',
    'UnrealSam, announcer, referee and author of the rulebook',
    'New DeathSmasher parts to print: chassis, rider and head, bonker, and TPU tracks. Parts you already printed still count',
    'Hints for the Shop and Community tabs if you have not opened them yet, based on how your last print went',
  ], fixed: [
    'The DeathSmasher arena is concrete with race barriers and a crowd fence. The health bars and the giant nozzle are gone',
  ] },
  { v: '0.15', name: 'Hammer time', date: 'December 27, 2026', added: [
    'Zed-n-Zee, a weekly live show with two hosts, a whiteboard and a chat. Eight episodes about real printing problems, with questions that earn reputation',
    'Color changes on printers with one nozzle. Pick a layer in the slicer, change the roll when it pauses, and purge the old color. Great for signs with colored letters',
    'TPU, which prints soft and squishy. Solid colors from Pollywanna, glitter, confetti and rainbow from Biscuitcad. It is slow, it strings, and it has to be dried first',
    'Orders for squishy prints, two-color signs and patterned bottoms',
    'Carbon fiber and holographic build plates that press their pattern into the first layer, with bonus points on prints where it shows',
    'Pick a finished print up and look underneath. TPU prints can be squeezed',
    'The blob of death. Ignore spaghetti for too long and it can swallow the hotend, and then you need a new nozzle',
    'A pocket torch that clears strings in one quick pass',
    'Every fest now lets you pick one of three events: squish-off, name that defect, eyeball it, support snap, spool untangle or tugboat regatta',
    'DeathSmasher, a combat robot kit. Buy it, print the chassis, armor, hammer and tires, then fight two rivals in the arena at a fest',
    'Three new achievements to share',
  ], fixed: [
    'Printers with several tools no longer let you mix kinds of plastic in one print, and you now pick each color from a row instead of tapping through them',
    'A print with a color change counts as multi-color for Harbor Layer Jam',
  ] },
  { v: '0.14.1', name: 'Color me consistent', date: 'December 27, 2026', fixed: [
    'All the text in the game now uses American English spelling',
    'Orders for models that need a license now say “Commercial license included”, so it is clear you do not have to buy one',
    'Sharing the “Spaghetti patrol” achievement no longer leads to a missing page',
  ] },
  { v: '0.14', name: 'Toast of the town', date: 'December 27, 2026', added: [
    'Toasty Duck by KarenWowDesigns, a duck in a pom-pom hat, scarf and mittens with a slice of jam toast. It prints sitting up with no supports',
    'Two new orders for it from Fern the vet, one of them in four colors',
  ], fixed: [
    'Rigid Organizer, WackyStacky Organizer and Vase 007 keep their capital letters in order notes',
  ] },
  { v: '0.13', name: 'Spaghetti patrol', date: 'December 27, 2026', added: [
    'MakerSet, under Community: six makers printing live around the clock. Talk in chat, answer questions, and report spaghetti when you spot it',
    'Helping on MakerSet earns reputation, and the people you meet there join your next stream',
    'A new achievement for reporting ten failed prints',
  ] },
  { v: '0.12', name: 'Heavens, that is rigid', date: 'December 27, 2026', added: [
    'Rigid Organizer by K2_Heaven, a stepped desk organizer with eight bins, a slot at the back and mesh sides. It prints upright on its flat bottom with no supports',
    'Two new orders for it from Walt at the repair café, one of them in two colors',
  ] },
  { v: '0.11', name: 'License to spill', date: 'December 27, 2026', added: [
    'Vase 007 by StubblePrinter, a thin spiral vase with eighteen swirling ridges, and an order for one from the front desk',
    'Colors painted on in Bambu Studio, Orca or PrusaSlicer now come through when you add a 3MF. You need a multi-color printer to print them',
  ] },
  { v: '0.10', name: 'Bring your own', date: 'December 27, 2026', added: [
    'Print your own STL and 3MF files. Add one under Models, or drop it on the page. Files are read on your device and never sent anywhere',
    '3MF colors are kept: standard colors, and the filament given to each part in Bambu Studio, Orca or PrusaSlicer. Extra colors are merged to suit your printer',
    'Turn a model, find its best side and set its size before you save it. Your files can go on your stall, to fests and to CoolMakes',
  ], fixed: [
    'Working out supports no longer makes the game stutter on large models',
  ] },
  { v: '0.9', name: 'A place for everything', date: 'December 26, 2026', added: [
    'WackyStacky Organizer by ZombieHamster, a little cabinet with eleven bins and a grid top. It prints on its back in one go, then stands up',
    'Two new orders for it from Gus at the community garden, one of them with a color for each row',
  ] },
  { v: '0.8.4', name: 'Read the manual', date: 'December 26, 2026', fixed: [
    'The About page now explains the objectives, how to play step by step, scoring, how to fix a failing print, and the controls',
  ] },
  { v: '0.8.3', name: 'Side parked', date: 'December 26, 2026', fixed: [
    'The PIP Heep 4x4 now prints on its side like a real print-in-place car, with cone axles, open windows and no supports',
    'When it comes off the plate it tips over and lands on its wheels',
  ] },
  { v: '0.8.2', name: 'Eyes on the plate', date: 'December 26, 2026', fixed: [
    'The 3D view no longer goes blank and stays blank when the mouse wheel sends a value the game cannot use, seen by a player on Firefox',
  ] },
  { v: '0.8.1', name: 'Mind the toolheads', date: 'December 26, 2026', fixed: [
    'Tool changers no longer pass through their parked toolheads. The carriage now reaches in from the front, locks on with a lever and backs straight out',
    'Eight-tool heads no longer jump up when they are picked up, and the induction coil is open at the back so a tool can slide in',
    'Bed rods in the enclosed printers stop below the moving parts',
  ] },
  { v: '0.8', name: 'Pocket size', date: 'December 26, 2026', added: [
    'On phones and tablets, a note on the title screen shows how to install the game like an app. Dismiss it once and it stays gone',
  ], fixed: [
    'The Install button no longer goes missing when the browser offers it while the game is loading',
  ] },
  { v: '0.7.1', name: 'Coffee break', date: 'December 26, 2026', fixed: [
    'The support link on the title screen and in Settings is now Buy me a coffee',
  ] },
  { v: '0.7', name: 'Off the plate, off the desk', date: 'December 26, 2026', added: [
    'PIP Heep 4x4 by Wreckemdude, a little off-roader that prints in one go with wheels that turn',
    'Two new orders for it from Marit the night bus driver, one of them in three colors',
  ] },
  { v: '0.6', name: 'Chatty chat', date: 'December 26, 2026', added: [
    'Stream chat has far more to say, about your model, filament, printer and settings',
    'Dozens of new viewers, regulars with their own habits, and little conversations between them',
    'More questions to answer on stream, and messages with the tips',
  ] },
  { v: '0.5', name: 'Sprinkles', date: 'December 26, 2026', added: [
    'Seven new Biscuitcad filaments, from key lime pie to birthday sprinkles, mermaid icing and unicorn swirl',
    'Glitter, silk and other special filaments earn bonus points and a little extra reputation',
  ], fixed: [
    'On phones the live stream no longer covers the message when something goes wrong',
  ] },
  { v: '0.4', name: 'Skip the first layer', date: 'December 26, 2026', added: [
    'Happy with the squish? Finish this layer lays the rest at the height you set and moves on',
  ] },
  { v: '0.3.3', name: 'A proper probe and a better pause', date: 'December 26, 2026', fixed: [
    'The print goes back to timelapse after a problem, even one you miss, and when you leave the close-up',
    'Pausing puts your prints in the middle of the picture, and fixing something moves to that exact spot',
    'The PSTouch looks like a real probe now, with a stepped body, a cable and a rounded pin',
    'Its pin drops, touches the plate and snaps back up, and stays tucked away while printing',
  ] },
  { v: '0.3.2', name: 'Calmer timelapse', date: 'December 26, 2026', fixed: [
    'The printer parks smoothly before a timelapse speeds up, instead of jumping around',
  ] },
  { v: '0.3.1', name: 'Better on phones', date: 'December 26, 2026', fixed: [
    'Scrolling past a slider no longer changes it. Drag it sideways or tap it instead',
    'Rubbing on after the plate is clean no longer swings the camera around',
  ] },
  { v: '0.3', name: 'Rope and drawers', date: 'December 26, 2026', added: [
    'Rope Dragon by Built_under_Bot, a wiggly dragon that prints in one go',
    'PODULITH Drawers by Verrari3d, three drawers that print inside their case',
    'Orders for both, in one color and in several',
  ] },
  { v: '0.2', name: 'About page', date: 'December 26, 2026', added: [
    'An About page with pictures and answers to common questions, linked from the title screen',
    'A new picture and description when you share the game’s link',
  ], fixed: [
    'Wiping the plate all the way now leaves no marks behind',
  ] },
  { v: '0.1', name: 'Initial Release', date: 'December 26, 2026', added: [
    'A whole print shop: orders, a real slicer, first layers tuned by hand, faults to fix, and prints to pop off the plate',
    'Five printers, from a squeaky bed slinger to a tool changer, and the Magpie you build yourself',
    'Four infill patterns, and grid is not to be trusted',
    'Pause a print to fix it, at the risk of a line',
    'Bed adhesives, and PSTouch auto leveling for the Kestrel i3',
    'Up to nine copies on one plate, with more that can go wrong',
    'Filament that runs out, and new rolls you can stab or open neatly',
    'Your own designs, streaming, print help, RepRap fests, and a spot on CoolMakes',
    'Achievements to share. Plays offline once installed',
  ], fixed: [
    'Purge lines bend with the plate',
    'The side fan on the Kestrel i3 no longer clips into its bracket',
    'Timelapses no longer flash black',
  ] },
];
export const VERSION = LOG[0].v;
const list = (t, a) => a?.length ? `<h4>${t}</h4><ul>${a.map(q => `<li>${q}</li>`).join('')}</ul>` : '';
export function openLog() {
  let d = document.getElementById('log'); if (!d) {
    d = document.createElement('dialog'); d.id = 'log'; d.setAttribute('aria-labelledby', 'logT');
    d.innerHTML = `<div class="lb"><h2 id="logT">What’s new</h2>${LOG.map(q => `<section><h3>${q.v} ${q.name || ''}</h3><p>${q.date}</p>${list('Added', q.added)}${list('Fixed', q.fixed)}</section>`).join('')}</div><button class="go" type="button">Close</button>`;
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('button')) d.close(); }); d.addEventListener('keydown', e => e.stopPropagation()); document.body.append(d);
  }
  if (!d.open) d.showModal(); d.querySelector('.lb').scrollTop = 0;
}
document.addEventListener('click', e => { if (e.target.closest?.('[data-log]')) openLog(); });
const b = document.getElementById('ver'); if (b) b.textContent = `Version ${VERSION}`;
