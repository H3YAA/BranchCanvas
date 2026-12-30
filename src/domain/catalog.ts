// A fixed, reviewable catalog. All prices are example component costs in USD cents.
export const products = {
  stand: ['Laptop stand', 'Design a laptop stand for university students with a budget of $40.'],
  lamp: ['Desk lamp', 'Create a desk lamp for a shared dorm room under $35.'],
  bottle: ['Water bottle', 'Design a refillable water bottle for everyday cycling under $25.'],
  chair: ['Chair', 'Design a reading chair for a small apartment under $80.'],
  pack: ['Backpack', 'Design a campus backpack for a 14-inch laptop under $50.'],
} as const
export type Product = keyof typeof products
export const focuses = ['Balanced', 'Portability', 'Ergonomics', 'Stability', 'Economy'] as const
export type Focus = (typeof focuses)[number]
export type Part = [string, number]
export type Recipe = {
  name: string
  description: string
  features: string[]
  materials: string
  parts: Part[]
  tradeoff: string
  validate: string
}
function recipe(
  name: string,
  description: string,
  features: string[],
  materials: string,
  parts: Part[],
  tradeoff: string,
  validate: string
): Recipe {
  return { name, description, features, materials, parts, tradeoff, validate }
}

export const catalog: Record<Product, Record<Focus, Recipe>> = {
  stand: {
    Balanced: recipe(
      'Fold-Adjust',
      'A folding platform with a notched rear support for everyday desk use.',
      ['Three tilt positions', 'Ventilated top plate', 'Fold-flat base'],
      'Aluminium plate, steel pivot and silicone pads',
      [
        ['Slotted platform', 1420],
        ['Pivot and support', 870],
        ['Pads and assembly', 540],
      ],
      'The hinge adds weight and can loosen with repeated folding.',
      'Cycle the hinge, measure deflection under load and check grip at each tilt angle.'
    ),
    Portability: recipe(
      'Compact-Fold',
      'Two folding side frames close around a locking cross-brace for easy travel.',
      ['Slim folding rails', 'Locking cross-brace', 'Non-slip silicone grips'],
      'Anodised aluminium rails, steel hinge pins and silicone',
      [
        ['Folding frame', 1320],
        ['Hinges and lock', 640],
        ['Grips and assembly', 480],
      ],
      'Thinner rails save weight but may flex under heavier laptops.',
      'Measure rail deflection, test the lock over repeated cycles and check bag clearance.'
    ),
    Ergonomics: recipe(
      'Adjustable-Rail',
      'Twin sliding rails let users adjust screen height and tilt independently.',
      ['Adjustable viewing height', 'Multi-angle tilt mechanism', 'Non-slip silicone pads'],
      'Brushed aluminium frame, steel locking pins and silicone pads',
      [
        ['Aluminium rails', 1640],
        ['Tilt mechanism', 980],
        ['Pads and assembly', 620],
      ],
      'More moving parts improve adjustability but add weight and assembly time.',
      'Check lock retention, tipping at full extension and posture with a range of users.'
    ),
    Stability: recipe(
      'Tri-Brace',
      'A triangular frame spreads the laptop load across a wide, rigid base.',
      ['Triangulated side supports', 'Wide footprint', 'High-friction feet'],
      'Bent aluminium struts, steel fasteners and rubber feet',
      [
        ['Braced frame', 1450],
        ['Cross supports', 690],
        ['Feet and assembly', 500],
      ],
      'A wider footprint resists wobble but takes up more desk space.',
      'Apply lateral loads, measure tipping angles and test edge stability on smooth desks.'
    ),
    Economy: recipe(
      'Slot-Fit',
      'Two slotted panels interlock to create a fixed-angle platform without hinges.',
      ['Two-piece frame', 'Tool-free assembly', 'Replaceable edge pads'],
      'Birch plywood and cork strips',
      [
        ['Cut panels', 810],
        ['Edge finishing', 260],
        ['Pads and assembly', 270],
      ],
      'A fixed angle keeps the part count low but limits posture adjustments.',
      'Check slot wear, edge splintering and stiffness after humidity exposure.'
    ),
  },
  lamp: {
    Balanced: recipe(
      'Arc Light',
      'A curved neck holds a diffused LED bar over a compact base.',
      ['Tilting light bar', 'Diffused task light', 'Low-profile switch'],
      'Aluminium tube, polycarbonate diffuser and ABS base',
      [
        ['LED and diffuser', 960],
        ['Neck and base', 850],
        ['Power and assembly', 650],
      ],
      'A compact base limits horizontal reach.',
      'Measure glare, heat rise and tip resistance at maximum reach.'
    ),
    Portability: recipe(
      'Booklight',
      'A folding stem clips to the edge of a book or shelf.',
      ['Fold-away stem', 'Spring clip', 'USB power'],
      'Nylon shell, steel clip and silicone liner',
      [
        ['LED module', 680],
        ['Clip and stem', 490],
        ['Cable and assembly', 380],
      ],
      'The clip needs a thin edge and may mark soft surfaces.',
      'Measure clamp force, clip fatigue and grip on different finishes.'
    ),
    Ergonomics: recipe(
      'Pivot Beam',
      'A two-joint arm positions a shielded light bar above the work surface.',
      ['Independent pivots', 'Glare shield', 'Dimming dial'],
      'Aluminium links, frosted acrylic and steel base',
      [
        ['Arm and base', 1390],
        ['Dimmable LED', 1190],
        ['Wiring and assembly', 870],
      ],
      'Extra reach requires a counterweight and more desk space.',
      'Measure glare at eye level, lux uniformity and pivot creep.'
    ),
    Stability: recipe(
      'Anchor Glow',
      'A short support and a wide weighted foot keep the light steady.',
      ['Low centre of gravity', 'Rubber perimeter', 'Recessed power cable'],
      'Steel ballast, ABS shell and rubber',
      [
        ['Weighted foot', 1140],
        ['LED head', 920],
        ['Wiring and assembly', 690],
      ],
      'The weighted base is harder to move between desks.',
      'Check cord pulls, surface grip and lateral tip resistance.'
    ),
    Economy: recipe(
      'Single Bend',
      'A single bent strip supports a fixed light source.',
      ['One-piece stem', 'Inline switch', 'Standard light module'],
      'Bent steel and frosted polycarbonate',
      [
        ['Bent frame', 510],
        ['LED module', 540],
        ['Cable and assembly', 430],
      ],
      'A fixed beam can cause glare at different seating heights.',
      'Check heat, switch durability and beam position.'
    ),
  },
  bottle: {
    Balanced: recipe(
      'Daily Flow',
      'A straight-sided bottle pairs a wide opening with a sealed screw cap.',
      ['Wide mouth', 'Replaceable gasket', 'Carry loop'],
      'Copolyester and silicone',
      [
        ['Bottle body', 570],
        ['Cap and gasket', 320],
        ['Loop and assembly', 240],
      ],
      'A large opening can splash during movement.',
      'Run leak, drop and wash cycles. Verify food contact requirements.'
    ),
    Portability: recipe(
      'Flex Flask',
      'An accordion section collapses as the bottle empties.',
      ['Compressible wall', 'Tethered cap', 'Attachment loop'],
      'Silicone and polypropylene',
      [
        ['Flexible body', 760],
        ['Cap and neck', 360],
        ['Loop and assembly', 230],
      ],
      'Folds can trap residue during cleaning.',
      'Test collapse cycles, leaks and cleaning between folds.'
    ),
    Ergonomics: recipe(
      'Grip Sip',
      'A contoured waist and a thumb latch support one-handed use.',
      ['Textured grip', 'Thumb latch', 'Angled spout'],
      'Copolyester, silicone and polypropylene',
      [
        ['Contoured body', 790],
        ['Lid mechanism', 570],
        ['Grip and assembly', 310],
      ],
      'The latch and spout need extra cleaning.',
      'Test grip with wet hands, latch force and seal wear.'
    ),
    Stability: recipe(
      'Wide Base',
      'A tapered vessel sits in a broad rubber boot.',
      ['Wide base', 'Grippy boot', 'Low shoulder'],
      'Stainless steel and silicone',
      [
        ['Steel body', 1020],
        ['Lid and seal', 390],
        ['Boot and assembly', 360],
      ],
      'The broad foot may not fit a bike bottle cage.',
      'Measure lateral tipping and try common cup holders.'
    ),
    Economy: recipe(
      'Twist Lite',
      'A moulded bottle uses a standard threaded closure.',
      ['Single-wall shell', 'Simple screw top', 'Two-part construction'],
      'Polypropylene and silicone',
      [
        ['Moulded body', 330],
        ['Cap', 190],
        ['Seal and assembly', 150],
      ],
      'The thin wall offers little insulation.',
      'Check cap torque and repeated squeeze recovery.'
    ),
  },
  chair: {
    Balanced: recipe(
      'Curve Seat',
      'A curved back and a four-leg frame support a slightly reclined seat.',
      ['Curved back', 'Padded seat', 'Replaceable feet'],
      'Plywood, steel tubes and foam',
      [
        ['Seat and back', 2140],
        ['Leg frame', 2090],
        ['Padding and assembly', 970],
      ],
      'A single seat depth will not fit every user.',
      'Check seat load, fatigue and user fit.'
    ),
    Portability: recipe(
      'Flat Pack',
      'Two hinged frames support a tensioned seat and back.',
      ['Folding frame', 'Fabric sling', 'Carry handle'],
      'Aluminium tube and woven polyester',
      [
        ['Frame', 1830],
        ['Fabric sling', 920],
        ['Hinges and assembly', 850],
      ],
      'A sling seat gives less support over long sessions.',
      'Load-test the frame and check pinch clearances.'
    ),
    Ergonomics: recipe(
      'Contour Rest',
      'An adjustable lumbar pad follows the curve of the back.',
      ['Sliding lumbar pad', 'Rounded seat edge', 'Reclining back'],
      'Steel frame, moulded foam and mesh',
      [
        ['Frame and seat', 3150],
        ['Adjusters', 1930],
        ['Upholstery and assembly', 1690],
      ],
      'More fit adjustments increase maintenance.',
      'Check posture, pressure distribution and latch fatigue.'
    ),
    Stability: recipe(
      'Splay Frame',
      'Outward-splayed legs and cross rails spread the seating load.',
      ['Cross-braced legs', 'Wide stance', 'Rubber feet'],
      'Beech, steel and rubber',
      [
        ['Frame', 2430],
        ['Seat shell', 1570],
        ['Bracing and assembly', 1230],
      ],
      'Splayed legs require more floor space.',
      'Check side loads, stability and joint fatigue.'
    ),
    Economy: recipe(
      'Loop Seat',
      'A bent tubular frame carries two simple wooden panels.',
      ['Bent frame', 'Flat-pack panels', 'Common fasteners'],
      'Steel tube and plywood',
      [
        ['Frame', 1230],
        ['Panels', 910],
        ['Hardware and assembly', 490],
      ],
      'The rigid back offers little cushioning.',
      'Test frame fatigue, coating wear and seat comfort.'
    ),
  },
  pack: {
    Balanced: recipe(
      'Campus Carry',
      'A padded sleeve and a divided main pocket separate devices from books.',
      ['Laptop sleeve', 'Twin straps', 'External pocket'],
      'Woven polyester and EVA foam',
      [
        ['Shell', 1390],
        ['Padding and straps', 980],
        ['Zip and assembly', 680],
      ],
      'Dividers reduce the space available for bulky items.',
      'Check fit, seam strength and zip cycling.'
    ),
    Portability: recipe(
      'Roll-Away',
      'A light shell packs inside its front pocket when empty.',
      ['Packable shell', 'Compression straps', 'Light webbing'],
      'Ripstop nylon and polyester webbing',
      [
        ['Ripstop shell', 1060],
        ['Webbing', 470],
        ['Zip and assembly', 680],
      ],
      'A soft structure provides limited impact protection.',
      'Check fabric wear and packed volume.'
    ),
    Ergonomics: recipe(
      'Air Mesh',
      'A contoured harness distributes the load across shoulders and hips.',
      ['Contoured straps', 'Ventilated back', 'Adjustable chest strap'],
      'Mesh, EVA foam and woven nylon',
      [
        ['Shell and mesh', 1530],
        ['Harness', 1650],
        ['Hardware and assembly', 1010],
      ],
      'Thick padding reduces usable volume.',
      'Check pressure points and comfort across torso sizes.'
    ),
    Stability: recipe(
      'Base Camp',
      'A rigid bottom panel keeps the pack upright while loading.',
      ['Flat bottom', 'Side compression', 'Internal frame sheet'],
      'Nylon, HDPE and rubber',
      [
        ['Shell', 1490],
        ['Reinforced base', 1160],
        ['Straps and assembly', 810],
      ],
      'The stiff base prevents folding for storage.',
      'Check stability with asymmetric loads and abrasion at the corners.'
    ),
    Economy: recipe(
      'Simple Haul',
      'A drawcord closes a single compartment with stitched straps.',
      ['Drawcord closure', 'Single compartment', 'Reinforced seams'],
      'Polyester and nylon cord',
      [
        ['Shell', 710],
        ['Straps and cord', 420],
        ['Stitching and assembly', 480],
      ],
      'A single pocket leaves devices unprotected.',
      'Check strap pull-out and fabric tear resistance.'
    ),
  },
}
