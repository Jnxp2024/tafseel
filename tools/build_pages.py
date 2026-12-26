#!/usr/bin/env python3
"""Builds one landing page per search topic from the catalogue in index.html.
Run after tools/build_langs.py:  python3 tools/build_pages.py"""
import html, json, pathlib, re, datetime
ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://tafseelinteriors.ae"
WA = "https://wa.me/971562422121?text="
# slug, catalogue groups, short name, title, h1, lead, [(question, answer)]
PAGES = [
 ("custom-sofas-uae", ["living"], "Custom sofas",
  "Custom Sofa in Dubai, Sharjah and Abu Dhabi | Made to Your Size | Tafseel",
  "Custom sofas, made to your room size.",
  "Curved, corner, modular or circle: we build the sofa to the exact length your room takes, in the fabric you choose. Made in our own factory in Sharjah and delivered across the UAE.",
  [("Can you copy a sofa I saw somewhere else?", "Yes. Send us a photo and your room size. We draw it to fit, you choose the fabric, and we build it in our factory."),
   ("Which fabrics can I choose?", "Bouclé, velvet, linen and leather are the most asked for. We bring samples so you can see and touch them before we start."),
   ("How long does a custom sofa take?", "Single pieces are quicker than a full home. A whole home is designed and built in 30 days.")]),
 ("majlis-design-uae", ["majlis"], "Majlis design",
  "Majlis Design and Majlis Sofa in Dubai and the UAE | Tafseel",
  "Majlis design and seating, built for your space.",
  "U-shape or L-shape seating, wall cladding, an Arabic coffee corner and an oud cabinet, designed as one room. We design the majlis free and build every part ourselves.",
  [("Do you design the whole majlis or only the seating?", "Both. We can make the seating alone, or design the full room with walls, ceiling, lighting and the coffee corner."),
   ("Can the seating be made to the exact wall length?", "Yes. Every set is built to your measurements, so it fits wall to wall with no gaps."),
   ("Do you work outside Sharjah?", "Yes. We deliver and install across all seven emirates, and ship worldwide.")]),
 ("bedroom-design-uae", ["bedroom"], "Bedrooms",
  "Bedroom Design, Custom Beds and Walk-in Wardrobes in the UAE | Tafseel",
  "Bedrooms: custom beds, wardrobes and dressing tables.",
  "Tufted, round, floating or fold-away beds, walk-in wardrobes and dressing tables, all built to your room. One team designs the bedroom and makes every piece in it.",
  [("Can you build a bed in a custom size?", "Yes. Queen, king or any size you need, with the headboard height and fabric you choose."),
   ("Do you make walk-in wardrobes?", "Yes. We design the wardrobe around your room, with lighting, an island and a dressing table if you want them."),
   ("Is the design really free?", "Yes. We design your room at no charge. You pay only when you decide to build.")]),
 ("dining-room-furniture-uae", ["dining"], "Dining rooms",
  "Dining Table in Dubai and the UAE | Custom Tables, Sideboards, Bar Counters | Tafseel",
  "Dining rooms: tables, sideboards and bar counters.",
  "Round stone tables for four to ten, fluted sideboards and backlit bar counters, built to the size of your dining room in the finish you choose.",
  [("Can the table be made for more than ten seats?", "Yes. Tell us how many people you seat and the room size, and we size the table to it."),
   ("Which table tops do you make?", "Stone, stone-look and wood tops. We show you samples before we build."),
   ("Do you also make the chairs?", "Yes. Chairs are made to match the table, in your fabric.")]),
 ("kids-room-furniture-uae", ["kids"], "Kids rooms",
  "Kids Room Furniture and Custom Kids Beds in the UAE | Tafseel",
  "Kids rooms: house beds, loft beds and study desks.",
  "House beds, race car beds, playhouse loft beds with a slide, tree bookshelves and study desks. Built to your child's room, in any colour.",
  [("Are the beds made to a custom size?", "Yes. Single, bunk or loft, sized to the room and to your child's age."),
   ("Can you design the whole kids room?", "Yes. Bed, desk, wardrobe, reading corner and toy storage are designed together as one room."),
   ("What guarantee do you give?", "Two years on all our work, including repairs.")]),
 ("office-furniture-fit-out-uae", ["office"], "Offices",
  "Office Furniture in Dubai, Sharjah and Ajman | Office Fit-out | Tafseel",
  "Offices and study rooms, designed and built.",
  "Desks with shelf walls, bookcases with hidden doors, reading pods and meeting rooms. We fit out home offices, company offices and shops with our own team.",
  [("Do you fit out company offices and shops?", "Yes. Homes, offices, shops, hotels and yachts. We design the space and build the furniture for it."),
   ("Can you make a meeting room table to size?", "Yes. Conference tables, credenzas and screen walls are built to the room."),
   ("Who does the installation?", "Our own team. No third party is involved at any stage.")]),
 ("custom-kitchens-bathroom-vanities-uae", ["kitchenbath"], "Kitchens and bathrooms",
  "Kitchen Cabinets and Bathroom Vanities in the UAE | Made to Measure | Tafseel",
  "Fitted kitchens and bathroom vanities.",
  "Kitchen cabinets, worktops and islands, floating vanities with lit mirrors and laundry cabinet walls, built around your appliances and your space.",
  [("Do you supply the worktop as well?", "Yes. Cabinets, worktops and the backsplash are made and fitted by us."),
   ("Can the kitchen be built around my existing appliances?", "Yes. Send us the appliance sizes and we design the cabinets around them."),
   ("Do you remove the old kitchen?", "Ask us when you message. We plan the removal and the new fitting together.")]),
 ("flooring-uae", ["floors"], "Flooring",
  "Wooden Flooring, Parquet and Marble Floors in the UAE | Tafseel",
  "Flooring: wood, marble, rugs and decking.",
  "Herringbone wood, marble with inlay borders, custom rugs and outdoor decking. We supply the floor and lay it ourselves.",
  [("Do you supply and install?", "Yes. We supply the material and our own team lays it."),
   ("Can you make a rug in a custom size?", "Yes. Any size, pattern and colour."),
   ("Do you do flooring on its own, without furniture?", "Yes. You can order flooring alone or as part of a full design.")]),
 ("glass-partitions-shower-glass-uae", ["glass"], "Glass work",
  "Glass Partition and Shower Glass in Dubai and the UAE | Tafseel",
  "Glass partitions, shower glass and mirror walls.",
  "Framed or frameless partition walls, shower glass cut to size, glass stair railings and mirror walls in clear, bronze or grey.",
  [("Is the glass cut to my measurements?", "Yes. Every panel is measured on site and cut to size."),
   ("Do you make frameless shower glass?", "Yes. Frameless or framed, with the fittings you choose."),
   ("Can you add glass to a staircase?", "Yes. Glass railings are made with a wood or steel handrail.")]),
 ("custom-doors-uae", ["doors"], "Doors and curtains",
  "Custom Doors, Pivot Doors and Curtains in the UAE | Tafseel",
  "Doors and curtains, made to measure.",
  "Solid wood pivot entrance doors at any height, hidden flush doors that disappear into wall panels, sliding glass doors, and curtains made and fitted to size.",
  [("Can you make a door taller than standard?", "Yes. Pivot doors are made in solid wood at any height."),
   ("What is a hidden flush door?", "A door finished like the wall panels around it, so it reads as part of the wall when closed."),
   ("Do you make and hang the curtains?", "Yes. Curtains and sheers are made to measure and fitted by our team.")]),
 ("gypsum-ceilings-wall-cladding-uae", ["ceilings", "stairs"], "Ceilings, walls and stairs",
  "Gypsum Ceiling Design, False Ceilings and Feature Walls in the UAE | Tafseel",
  "Ceilings, feature walls and staircases.",
  "Cove-lit gypsum ceilings, wood slat ceilings, bookmatched marble feature walls, custom chandeliers and floating stairs with lit treads.",
  [("Do you do the lighting in the ceiling?", "Yes. Hidden LED and linear lights are planned with the ceiling design."),
   ("Can you clad one wall only?", "Yes. A single feature wall or the whole room."),
   ("Do you build staircases?", "Yes. Floating stairs with wood treads and lighting.")]),
 ("outdoor-furniture-pergolas-uae", ["outdoor", "decor"], "Outdoor and decor",
  "Pergola, Outdoor Furniture and Decor Pieces in the UAE | Tafseel",
  "Outdoor furniture, pergolas and decor pieces.",
  "Garden daybeds with a canopy, pergolas with louvered roofs in any size, chess tables, sculptures, console tables, pet houses and cat towers.",
  [("Can the pergola be made to the size of my garden?", "Yes. Any size, with a louvered roof."),
   ("Are the outdoor pieces made for UAE weather?", "Tell us where the piece will stand and we choose materials and finishes for that spot."),
   ("Do you make pieces for pets?", "Yes. Pet houses sized to your pet, and cat towers with platforms and pods to order.")]),
 ("interior-design-sharjah", ["rooms"], "Interior design in Sharjah",
  "Interior Design Company in Sharjah | Free Design, Built in 30 Days | Tafseel",
  "Interior design in Sharjah, with our own factory.",
  "We design your whole home or one room free, then build everything in it ourselves in 30 days. Our factory is in Sharjah, so nothing goes to a third party.",
  [("How much does the design cost?", "Nothing. The design is free. You pay only when you decide to build."),
   ("How long does a full home take?", "30 days to design and build."),
   ("What if I already have a quote from someone else?", "Send us the written quote. We beat any written quote for the same work.")]),
 ("villa-interior-design-dubai", ["rooms"], "Villa interior design in Dubai",
  "Villa Interior Design Company in Dubai | Design and Build in One Team | Tafseel",
  "Villa interior design in Dubai, designed and built by one team.",
  "Every room, floor and wall planned before anything is built, then made in our own factory and installed by our own people. Two years of cover on all the work.",
  [("Do you work in Dubai?", "Yes. We design, deliver and install across Dubai and all seven emirates."),
   ("Can I take the design only?", "Yes. You can have us build it too, or take the design on its own."),
   ("Can I see my villa before it is built?", "Yes. We can build your unit in 3D and send you a video that walks through every room.")]),
 ("custom-furniture-dubai", ["living", "bedroom"], "Custom furniture in Dubai",
  "Custom Furniture in Dubai | Bespoke, Made to Order and Installed | Tafseel",
  "Custom furniture in Dubai, made to order.",
  "Sofas, beds, wardrobes, dining tables and TV walls built to your measurements in our own factory, then delivered and installed at your home in Dubai by our own team.",
  [("Do you deliver and install in Dubai?", "Yes. Our own team delivers and installs across Dubai."),
   ("Can you make furniture from a photo?", "Yes. Send a photo and the size of your room. We draw it to fit and build it."),
   ("How do I get a price?", "Message us on WhatsApp with what you need. The design is free and we send a price with it.")]),
 ("custom-furniture-sharjah", ["living", "dining"], "Custom furniture in Sharjah",
  "Custom Furniture in Sharjah | Direct From Our Factory | Tafseel",
  "Custom furniture in Sharjah, direct from our factory.",
  "Our factory is in Sharjah, so you deal with the people who make the furniture. Any piece, any size, in the material and colour you choose.",
  [("Where is the furniture made?", "In our own factory in Sharjah. Nothing is sent to a third party."),
   ("Can I order a single piece?", "Yes. One sofa, one table or a whole home."),
   ("What guarantee do I get?", "Two years on all our work, including repairs.")]),
 ("custom-furniture-abu-dhabi", ["living", "bedroom"], "Custom furniture in Abu Dhabi",
  "Custom Furniture in Abu Dhabi | Made to Order | Tafseel",
  "Custom furniture for homes in Abu Dhabi.",
  "Made-to-order sofas, beds, wardrobes and majlis seating, built in our factory and delivered and installed in Abu Dhabi by our own team.",
  [("Do you deliver to Abu Dhabi?", "Yes. We deliver and install in Abu Dhabi and across all seven emirates."),
   ("Is there an extra charge for design?", "No. The design is free."),
   ("How long does it take?", "A whole home is designed and built in 30 days. Single pieces are quicker.")]),
 ("custom-furniture-ajman", ["living", "kids"], "Custom furniture in Ajman",
  "Custom Furniture in Ajman | Made to Order | Tafseel",
  "Custom furniture for homes in Ajman.",
  "Sofas, beds, kids rooms and storage made to the size of your rooms, from our factory in Sharjah, a short drive from Ajman.",
  [("Do you deliver to Ajman?", "Yes. Ajman is next to our factory in Sharjah, and our own team delivers and installs."),
   ("Can you furnish a whole apartment?", "Yes. We design the whole home free and build every piece."),
   ("Do you beat other quotes?", "Yes. Send us a written quote for the same work and we beat it.")]),
 ("fit-out-company-dubai", ["office", "ceilings", "glass"], "Fit-out company",
  "Fit-out Company in Dubai and Sharjah | Interior Fit-out Contractors | Tafseel",
  "Interior fit-out for offices, shops and homes.",
  "Ceilings, partitions, glass, flooring, doors and furniture done by one in-house team, so there is one contact and one guarantee for the whole fit-out.",
  [("What does your fit-out include?", "Ceilings, walls, glass partitions, flooring, doors, lighting and all the furniture."),
   ("Do you use subcontractors?", "No. Everything is done in-house by our own team."),
   ("Which places do you fit out?", "Offices, shops, hotels, homes and yachts, across the UAE.")]),
 ("walk-in-closet-dubai", ["bedroom"], "Walk-in closets",
  "Custom Walk-in Closet in Dubai and the UAE | Walk-in Wardrobes | Tafseel",
  "Walk-in closets, designed around your room.",
  "Lit wardrobes, an island, a dressing table and a bench, planned to the exact size of your room and built in our own factory.",
  [("Can you turn a spare room into a walk-in closet?", "Yes. Send us the room size and we design the wardrobes, island and lighting to fit."),
   ("Can I choose the finish and handles?", "Yes. You choose the finish, the handles and the lighting before we build."),
   ("How much does a walk-in closet cost?", "It depends on the size and finish. The design is free, and we send the price with it.")]),
 ("curtains-uae", ["doors"], "Curtains",
  "Curtains in Dubai, Sharjah and the UAE | Blackout and Sheer, Made to Measure | Tafseel",
  "Curtains, made and fitted to measure.",
  "Blackout curtains and sheers made to the size of your windows and fitted by our team, on their own or together with the rest of the room.",
  [("Do you measure the windows?", "Yes. We measure on site so the curtains fit exactly."),
   ("Do you make blackout curtains?", "Yes. Blackout, sheer, or both together on a double track."),
   ("Do you fit the tracks as well?", "Yes. Tracks and curtains are fitted by our own team.")]),
 ("interior-design-company-dubai", ["rooms"], "Interior design company in Dubai",
  "Interior Design Company in Dubai | Free Design, Built by One Team | Tafseel",
  "An interior design company in Dubai that also builds it.",
  "We design your apartment, villa or office free, then make the furniture, ceilings, floors and doors in our own factory and install them with our own team.",
  [("How much do you charge for interior design in Dubai?", "The design is free. You pay only when you decide to build with us."),
   ("Do you design apartments as well as villas?", "Yes. Studios, apartments, villas, offices and shops."),
   ("Can I see the design before I pay?", "Yes. We can build your unit in 3D and send a video that walks through every room.")]),
 ("interior-design-company-abu-dhabi", ["rooms"], "Interior design company in Abu Dhabi",
  "Interior Design Company in Abu Dhabi | Design and Build | Tafseel",
  "Interior design in Abu Dhabi, designed and built by one team.",
  "Whole homes and single rooms designed free, built in our own factory and installed in Abu Dhabi by our own people, with two years of cover on the work.",
  [("Do you work in Abu Dhabi?", "Yes. We design, deliver and install in Abu Dhabi and across all seven emirates."),
   ("How long does a full home take?", "30 days to design and build."),
   ("Is the design free in Abu Dhabi too?", "Yes. The design is free wherever you are in the UAE.")]),
 ("kitchen-cabinets-dubai", ["kitchenbath"], "Kitchen cabinets in Dubai and Sharjah",
  "Kitchen Cabinets in Dubai and Sharjah | Made to Measure | Tafseel",
  "Kitchen cabinets, made to measure.",
  "Wall and base cabinets, tall pantry units, islands and worktops built to the size of your kitchen in our factory in Sharjah, then fitted by our own team in Dubai, Sharjah and across the UAE.",
  [("Can I replace only the cabinets and keep my appliances?", "Yes. Send us the appliance sizes and we build the cabinets around them."),
   ("Which finishes can I choose?", "Wood, matt and gloss finishes in the colour you want. We show you samples before we build."),
   ("How do I get a price for kitchen cabinets?", "Message us the kitchen size or a photo. The design is free and the price comes with it.")]),
 ("custom-wardrobes-dubai", ["bedroom"], "Custom wardrobes",
  "Custom Wardrobe in Dubai and the UAE | Built-in Wardrobes Made to Size | Tafseel",
  "Custom wardrobes, built wall to wall.",
  "Built-in wardrobes made to the exact width and height of your wall, with the shelves, drawers, hanging space and lighting you ask for.",
  [("Can the wardrobe go up to the ceiling?", "Yes. We measure on site and build it floor to ceiling with no gap."),
   ("Sliding doors or hinged doors?", "Either. Tell us how much space is in front of the wardrobe and we advise which works."),
   ("Can I plan the inside myself?", "Yes. You choose how many shelves, drawers and rails, and where they go.")]),
 ("tv-unit-dubai", ["living"], "TV units and TV walls",
  "TV Unit in Dubai and the UAE | Custom TV Walls and Media Units | Tafseel",
  "TV units and TV walls, made for your wall.",
  "Floating TV units, full media walls with cladding, shelves and hidden lighting, built to the width of your wall and the size of your screen.",
  [("Can you hide the cables?", "Yes. The wall is built with cable routes, so nothing shows."),
   ("Can the TV wall match my sofa and tables?", "Yes. We make all of it, so the wood, colour and finish match."),
   ("Do you install the unit?", "Yes. Our own team delivers and installs it.")]),
 ("pergola-dubai", ["stairs", "outdoor"], "Pergolas",
  "Pergola in Dubai and the UAE | Louvered Roof, Any Size | Tafseel",
  "Pergolas, built to the size of your garden.",
  "Pergolas with louvered roofs for gardens, terraces and rooftops, made to your measurements and installed by our own team, with outdoor seating to go under them.",
  [("Can the roof open and close?", "Yes. A louvered roof lets you open it for air and close it for shade."),
   ("Can you fit a pergola on a terrace or roof?", "Yes. Send us photos and the size, and we design it for that spot."),
   ("Do you make the seating as well?", "Yes. Daybeds, sofas and tables are made to fit under the pergola.")]),
 ("ikea-kitchen-alternative-uae", ["kitchenbath"], "IKEA kitchen or custom kitchen",
  "IKEA Kitchen Alternative in the UAE | Custom Kitchens Made to Measure | Tafseel",
  "Thinking about an IKEA kitchen? Compare it with one made to measure.",
  "IKEA kitchens come in set cabinet sizes that you plan around your room. We build every cabinet to the exact size of your kitchen in our own factory, then fit it with our own team.",
  [("What is the difference between an IKEA kitchen and a custom kitchen?", "A ready-made kitchen uses cabinets in set sizes, so gaps are closed with filler panels. A custom kitchen is built to your walls, ceiling and appliances, so nothing is filled in."),
   ("Is a custom kitchen much more expensive?", "It depends on the size and finish. Send us your kitchen size or your IKEA plan and we will price the same layout made to measure. The design is free."),
   ("Are you connected to IKEA?", "No. Tafseel is an independent factory in Sharjah. We make our own kitchens and do not sell or install IKEA products.")]),
 ("ikea-wardrobe-alternative-uae", ["bedroom"], "IKEA wardrobe or built-in wardrobe",
  "IKEA PAX Wardrobe Alternative in the UAE | Built-in Wardrobes | Tafseel",
  "Looking at an IKEA wardrobe? See what a built-in one gives you.",
  "IKEA wardrobes such as PAX come in set widths and heights. We build the wardrobe to your wall, corner to corner and floor to ceiling, with the inside planned your way.",
  [("Why choose a built-in wardrobe over a ready-made one?", "It uses the whole wall. There is no gap at the side or the top, and odd corners, beams and sloped ceilings are built around."),
   ("Can you match a wardrobe design I saw at IKEA?", "Send us a photo of the look you like and the size of your wall. We design our own version to fit your room."),
   ("Are you connected to IKEA?", "No. Tafseel is an independent factory in Sharjah. We make our own wardrobes and do not sell or install IKEA products.")]),
 ("custom-sofa-vs-ready-made-uae", ["living"], "Ready-made sofa or custom sofa",
  "IKEA or Home Centre Sofa? Compare a Custom Sofa in the UAE | Tafseel",
  "Before you buy a ready-made sofa, see it made to your size.",
  "Sofas from stores such as IKEA, Home Centre, Pan Emirates and Danube Home come in the sizes and fabrics on the shop floor. We build yours to the length of your wall, in the fabric and firmness you choose.",
  [("When is a ready-made sofa the better choice?", "When a standard size fits your room and you need it this week. A store sofa is quick to buy and take home."),
   ("When is a custom sofa the better choice?", "When the room needs an exact length, a corner on a certain side, a deeper seat or a fabric the stores do not carry."),
   ("Are you connected to these stores?", "No. Tafseel is an independent factory in Sharjah. We make our own furniture and are not linked to any of the stores named here.")]),
 ("ready-made-vs-custom-furniture-uae", ["living", "bedroom", "dining"], "Store furniture or made to order",
  "Home Centre, Pan Emirates or Made to Order? Custom Furniture UAE | Tafseel",
  "Store furniture or made to order: how to choose in the UAE.",
  "Stores such as Home Centre, Pan Emirates, Danube Home, Home Box, 2XL, Royal Furniture, Marina Home and The One sell furniture in set sizes you can take home quickly. We make each piece to your room, direct from our factory.",
  [("What do I gain by ordering made-to-order furniture?", "The piece fits your room exactly, you choose the material and colour, and every piece in the room matches because one team makes them all."),
   ("What do I give up?", "Time. A store piece can come home the same day. A made-to-order piece has to be built, and a whole home takes 30 days to design and build."),
   ("Are you connected to these stores?", "No. Tafseel is an independent factory in Sharjah. We make our own furniture and are not linked to any of the stores named here.")]),
]
PICK = {"villa-interior-design-dubai": 1, "interior-design-company-dubai": 2, "interior-design-company-abu-dhabi": 3, "tv-unit-dubai": 1, "custom-wardrobes-dubai": 1, "ikea-wardrobe-alternative-uae": 1, "custom-sofa-vs-ready-made-uae": 1, "ready-made-vs-custom-furniture-uae": 2}
# catalogue items left off a page because they are off its topic
DROP = {"pergola-dubai": ["Floating staircase", "Pet house", "Cat tower"], "tv-unit-dubai": ["Curved bouclé sofa", "Deep modular corner sofa", "Circle conversation sofa", "Barrel accent chair", "Hanging pod chair"], "custom-wardrobes-dubai": ["Channel-tufted bed", "Round bed", "Floating LED bed", "Fold-away wall bed"], "kitchen-cabinets-dubai": ["Floating bathroom vanity"], "ikea-kitchen-alternative-uae": ["Floating bathroom vanity"], "ikea-wardrobe-alternative-uae": ["Channel-tufted bed", "Round bed", "Floating LED bed", "Fold-away wall bed"]}
src = (ROOT / "index.html").read_text()
styles = "".join(re.findall(r"<style.*?</style>", src[:src.index('<script id="tr">')], re.S))
fonts = "\n".join(re.findall(r'<link[^>]+(?:fonts\.g|favicon)[^>]*>', src))
sc = src[src.index('id="showcase"'):]
sc = sc[:sc.index("</section>")]
def group(gid):
    m = re.search(r'<div class="grp[^"]*" id="%s"' % gid, sc)
    start = m.start(); nxt = sc.find('<div class="grp', start + 10)
    blk = sc[start:nxt if nxt > 0 else len(sc)]
    return re.sub(r'<button type="button" class="btn showmore".*?</button>', "", blk, flags=re.S).replace('class="grp more', 'class="grp')
links = "".join(f'<a href="/{p[0]}/">{p[2]}</a>' for p in PAGES)
CSS = """<style>
.lp-top{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.94);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.lp-top .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:68px}
.lp-top nav{display:flex;gap:4px;font-size:14.5px}.lp-top nav a{padding:10px 14px;border-radius:999px;text-decoration:none;color:var(--ink)}.lp-top nav a:hover{background:var(--shell)}
.lp-hero{padding:clamp(40px,6vw,88px) 0 clamp(20px,3vw,40px)}
.lp-hero .crumb{font-size:14px;color:var(--mute);margin-bottom:18px}.lp-hero .crumb a{color:inherit}.lp-hero .crumb span{margin-inline-start:.9em;padding-inline-start:.9em;border-inline-start:1px solid var(--line)}
.lp-hero h1{font:600 clamp(34px,5vw,64px)/1.04 var(--display);letter-spacing:-.02em;max-width:18ch;margin:0 0 .4em}
.lp-hero p{font-size:clamp(17px,1.4vw,20px);max-width:62ch;color:var(--mute);margin:0 0 28px}
.lp-split{display:grid;grid-template-columns:minmax(0,6fr) minmax(0,5fr);gap:clamp(24px,4vw,64px);align-items:center}.lp-split img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:20px}
@media (max-width:860px){.lp-split{grid-template-columns:1fr}}
.lp-facts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:clamp(28px,4vw,48px) 0}
.lp-facts div{padding:22px 18px;border-inline-start:1px solid var(--line)}.lp-facts div:first-child{border:0;padding-inline-start:0}
.lp-facts b{display:block;font:600 clamp(26px,2.6vw,38px)/1 var(--display);color:var(--walnut)}.lp-facts span{font-size:14.5px;color:var(--mute)}
.lp-more{padding:clamp(32px,5vw,64px) 0}.lp-more h2{font:600 clamp(22px,2.2vw,30px)/1.15 var(--display);margin:0 0 18px}
.lp-more div{display:flex;flex-wrap:wrap;gap:8px}.lp-more a{padding:11px 16px;border:1px solid var(--line);border-radius:999px;text-decoration:none;color:var(--ink);font-size:15px}.lp-more a:hover{background:var(--shell)}
@media (max-width:760px){.lp-top nav{display:none}.lp-facts{grid-template-columns:1fr 1fr}.lp-facts div:nth-child(3){border-inline-start:0;padding-inline-start:0}.lp-facts div{border-top:0}}
</style>"""
TODAY = datetime.date.today().isoformat(); NICE = datetime.date.today().strftime("%-d %B %Y")
def page(slug, groups, name, title, h1, lead, faqs):
    url = f"{SITE}/{slug}/"
    items = "".join(group(g) for g in groups)
    for t in DROP.get(slug, []):
        items, n = re.subn(r'\s*<a class="item"(?:(?!</a>).)*?<h3>%s</h3>.*?</a>' % re.escape(t), "", items, flags=re.S); assert n == 1, (slug, t)
    if slug in DROP: items = re.sub(r" <small>\d+ designs?</small>", "", items)
    imgs = re.findall(r'<img src="(/img/[^"]+)"', items); img = imgs[min(PICK.get(slug, 0), len(imgs) - 1)]
    wa = WA + html.escape("Hi Tafseel, I want a free design: " + name).replace(" ", "%20")
    ld = [{"@context": "https://schema.org", "@type": "Service", "name": name, "serviceType": name, "url": url, "description": lead, "areaServed": {"@type": "Country", "name": "United Arab Emirates"}, "provider": {"@type": "FurnitureStore", "name": "Tafseel", "url": SITE + "/", "telephone": "+971562422121", "address": {"@type": "PostalAddress", "addressLocality": "Sharjah", "addressCountry": "AE"}}, "image": SITE + img},
          {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faqs]},
          {"@context": "https://schema.org", "@type": "WebPage", "url": url, "name": title, "description": lead, "inLanguage": "en", "dateModified": TODAY, "publisher": {"@type": "FurnitureStore", "name": "Tafseel", "url": SITE + "/"}},
          {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Tafseel", "item": SITE + "/"}, {"@type": "ListItem", "position": 2, "name": name, "item": url}]}]
    e = html.escape
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(lead[:158])}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website"><meta property="og:site_name" content="Tafseel"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(lead[:158])}"><meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}{img}">
<meta name="twitter:card" content="summary_large_image">
{fonts}
<link rel="preload" href="/fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
{styles}
{CSS}
{"".join('<script type="application/ld+json">' + json.dumps(x, ensure_ascii=False) + '</script>' for x in ld)}
</head>
<body>
<header class="lp-top"><div class="wrap">
  <a class="brand" href="/" aria-label="Tafseel home"><b lang="ar">تفصيل</b><i>Tafseel</i></a>
  <nav aria-label="Site"><a href="/#rooms">Full rooms</a><a href="/#showcase">Catalogue</a><a href="/#walk">3D walkthrough</a><a href="/#faq">FAQ</a></nav>
  <a class="btn" href="{wa}">WhatsApp us</a>
</div></header>
<main>
<section class="lp-hero"><div class="wrap">
  <p class="crumb"><a href="/">Tafseel</a> / {e(name)} <span>Updated {NICE}</span></p>
  <div class="lp-split"><div>
  <h1>{e(h1)}</h1>
  <p>{e(lead)}</p>
  <a class="btn" href="{wa}">Book your free design</a>
  </div><img src="{img}" alt="{e(name)} by Tafseel" width="800" height="600" fetchpriority="high"></div>
  <div class="lp-facts"><div><b>0 AED</b><span>Free design</span></div><div><b>30 days</b><span>Designed and built</span></div><div><b>1 team</b><span>All in-house, no third party</span></div><div><b>2 years</b><span>Guarantee on all our work</span></div></div>
</div></section>
<section class="wrap show">{items}</section>
<section class="wrap faq"><h2>{e(name)}: common questions</h2>
{"".join(f'<details class="qa"><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in faqs)}
</section>
<section class="wrap lp-more"><h2>More from Tafseel</h2><div>{"".join(f'<a href="/{p[0]}/">{p[2]}</a>' for p in PAGES if p[0] != slug)}</div></section>
</main>
<footer class="end"><div class="wrap">
  <h2>Your free design starts with <em>one message.</em></h2>
  <a class="btn" href="{wa}">Chat on WhatsApp</a>
  <small><a href="tel:+971562422121">+971 56 242 2121</a> · Sharjah, United Arab Emirates</small>
</div></footer>
<div class="float"><a class="btn call" href="tel:+971562422121" aria-label="Call Tafseel on +971 56 242 2121"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7A2 2 0 0 1 22 16.9z"/></svg><span dir="ltr">056 242 2121</span></a><a class="btn" href="{wa}" aria-label="Chat on WhatsApp">WhatsApp</a></div>
</body></html>
"""
for p in PAGES:
    d = ROOT / p[0]; d.mkdir(exist_ok=True); (d / "index.html").write_text(page(*p))
# home page: links to every topic page (kept between markers so re-runs replace it)
block = f'<!--topics--><nav class="wrap lp-more" aria-label="Popular"><h2>Popular</h2><div>{links}</div></nav><!--/topics-->'
home_css = "<style>.lp-more{padding:clamp(32px,5vw,64px) 0}.lp-more h2{font:600 clamp(22px,2.2vw,30px)/1.15 var(--display);margin:0 0 18px}.lp-more div{display:flex;flex-wrap:wrap;gap:8px}.lp-more a{padding:11px 16px;border:1px solid var(--line);border-radius:999px;text-decoration:none;color:var(--ink);font-size:15px}.lp-more a:hover{background:var(--shell)}</style>"
for f in [ROOT / "index.html"] + [ROOT / l / "index.html" for l in ("ar", "fa", "ru", "ur", "hi")]:
    s = f.read_text()
    if "<!--topics-->" in s: s = re.sub(r"<!--topics-->.*?<!--/topics-->", block, s, flags=re.S)
    else: s = s.replace('<footer class="end">', home_css + block + '\n<footer class="end">', 1)
    f.write_text(s)
sm = (ROOT / "sitemap.xml").read_text()
sm = re.sub(r"  <url><loc>[^<]+</loc><lastmod>[^<]+</lastmod></url>\n", "", sm)
today = datetime.date.today().isoformat()
sm = sm.replace("</urlset>", "".join(f"  <url><loc>{SITE}/{p[0]}/</loc><lastmod>{today}</lastmod></url>\n" for p in PAGES) + "</urlset>")
(ROOT / "sitemap.xml").write_text(sm)
print(len(PAGES), "pages built")
