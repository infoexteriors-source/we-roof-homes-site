export const business = {
  // Must match the Google Business Profile name exactly (checked 2026-10-14).
  // "WeRoof" stays as the logo/brand shorthand (alternateName in schema).
  name: "We Roof Homes",
  shortName: "WeRoof",
  // As registered with the Maryland Home Improvement Commission: "WEROOF LLC".
  legalName: "WeRoof LLC",
  phone: "(240) 667-5275",
  tel: "+12406675275",
  email: "info@weroofhomes.com",
  // Written exactly as on the Google profile ("Dr", not "Drive"): constitution 11.4.3.
  address: "14837 Fireside Dr",
  city: "Silver Spring",
  state: "MD",
  zip: "20905",
  license: "MHIC #164924",
};
/** Where a service's page lives. Insurance help moved to its own page (Eric, 2026-10-28). */
export const serviceHref = (slug: string) => (slug === "insurance-assistance" ? "/insurance-claims" : `/services/${slug}`);
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.weroofhomes.com";
export const offer = {
  headline: "New roofs starting at $2,999",
  finance: "$0 down financing",
  terms:
    "Starting price applies to qualifying roof replacement projects. Roof size, pitch, materials, decking repairs and project scope affect the final price. A site inspection and written estimate are required. Financing is subject to credit approval and lender terms. Ask for current eligibility and offer details.",
};
export type Photo = { src: string; alt: string; caption?: string };
// Each photo appears in exactly one place on the site. Keys are homepage slots, core page keys or service slugs.
export const photos = {
  hero: "/assets/photos/roof-home.webp",
  homeServices: { src: "/assets/photos/shingle-install.webp", alt: "Roofer fastening architectural asphalt shingles on a brick colonial home" },
  homeProof: { src: "/assets/photos/estimate-checklist.webp", alt: "" },
};
export const pagePhotos: Record<string, Photo> = {
  services: { src: "/assets/photos/finished-exterior.webp", alt: "Two-story home with a new charcoal shingle roof, white lap siding and white gutters", caption: "Roof, siding and gutters." },
  financing: { src: "/assets/photos/homeowners-new-roof.webp", alt: "Homeowners on their front walk looking up at a newly roofed brick Cape Cod house", caption: "A plan that fits your budget." },
  about: { src: "/assets/photos/crew-unloading-weroof.webp", alt: "Illustrative roofing crew unloading shingles, with WeRoof branding added to the truck and a hoodie", caption: "WeRoof branding · Illustrative photo" },
  "roof-replacement": { src: "/assets/photos/roof-tear-off.webp", alt: "Roof tear-off in progress with exposed decking and a roll-off dumpster in the driveway", caption: "Down to the deck." },
  "roof-repair": { src: "/assets/photos/roof-repair-flashing.webp", alt: "Gloved hands sealing shingles around a pipe boot flashing", caption: "Targeted, lasting repairs." },
  "roof-inspection": { src: "/assets/photos/roof-inspection.webp", alt: "Inspector on a ladder checking shingles at the eave of a two-story home", caption: "What we look for." },
  "storm-damage": { src: "/assets/photos/storm-damage-detail.webp", alt: "Illustrative view of wind-lifted and missing asphalt shingles exposing roof underlayment", caption: "Storm damage, up close. Illustrative image." },
  "insurance-assistance": { src: "/assets/photos/hail-documentation.webp", alt: "Hail impacts marked in chalk on shingles being photographed with a tablet", caption: "Documented, photo by photo." },
  siding: { src: "/assets/photos/siding-install-weroof.webp", alt: "Illustrative siding installer fastening a vinyl panel, with a WeRoof logo added to the shirt sleeve", caption: "WeRoof branding · Illustrative photo" },
  gutters: { src: "/assets/photos/seamless-gutters.webp", alt: "White seamless gutter and downspout draining onto a splash block beside a brick home", caption: "Water, sent away." },
};
export type Section = { heading: string; text: string; bullets?: string[] };
export type ContentPage = {
  slug: string;
  title: string;
  /** Search-result title when it should differ from the on-page H1. */
  seoTitle?: string;
  /** On-page H1 when it should name the city (Core 30 C8); `title` stays the short name used in menus and schema. */
  h1?: string;
  description: string;
  eyebrow: string;
  intro: string;
  sections: Section[];
  kind?: "service" | "location" | "article";
  verified?: boolean;
  updated?: string;
  author?: string;
  sources?: { label: string; url: string }[];
  /** Page-specific questions; rendered with FAQ structured data. */
  faqs?: { question: string; answer: string }[];
};
export const services: ContentPage[] = [
  {
    slug: "roof-replacement",
    title: "Roof Replacement in Maryland",
    h1: "Roof Replacement in Silver Spring, MD",
    seoTitle: "Roof Replacement in Silver Spring, MD",
    description:
      "Plan your Maryland roof replacement with WeRoof. Get a free inspection, a clear written estimate and financing options for qualified homeowners.",
    eyebrow: "A fresh start for your roof",
    intro:
      "A roof replacement should leave you with more than new shingles. We inspect the system underneath, explain the work your home needs, and give you a clear scope before installation.",
    kind: "service",
    sections: [
      {
        heading: "Start with the whole roof",
        text: "The condition of the decking, flashing, ventilation and drainage matters as much as the surface. Your inspection helps identify what can stay, what needs attention and which materials suit your home.",
        bullets: [
          "Roof measurement and condition assessment",
          "Written material and installation scope",
          "Decking, flashing and ventilation review",
          "Removal, installation and site cleanup",
        ],
      },
      {
        heading: "Know what is included",
        text: "Ask us to walk through your written estimate, including tear-off, disposal, replacement materials and the allowance or unit price for concealed decking damage. Any changes should be documented before extra work begins.",
      },
      {
        heading: "A roof that works with your budget",
        text: "New roofs start at $2,999 for qualifying projects. Actual pricing depends on size, complexity and condition. Ask about $0 down financing for qualified applicants and compare the full loan terms before choosing.",
      },
      {
        heading: "Signs your roof is ready to be replaced",
        text: "Asphalt shingles wear out gradually, and the warning signs tend to show up in several places at once. If more than one of these sounds familiar, an inspection can tell you whether replacement now makes more sense than another repair.",
        bullets: [
          "Shingles curling, cupping or cracking across whole slopes",
          "Bald patches where granules have washed into the gutters",
          "Leaks that return in new spots after earlier repairs",
          "Damp or stained decking when you look up from the attic",
          "A ridge line or roof plane that looks wavy from the street",
        ],
      },
      {
        heading: "More than shingles: the parts of a new roof",
        text: "Most homes here are reroofed with architectural asphalt shingles, which are thicker and more dimensional than older three-tab styles. The shingle is only the top layer. A complete replacement also covers metal drip edge, ice and water barrier at the eaves and valleys, synthetic underlayment, new pipe boots, step and counter flashing, and ridge ventilation. Your estimate lists each component so you can compare bids line by line.",
      },
      {
        heading: "What replacement day looks like",
        text: "The crew protects landscaping, siding and the driveway, strips the old roof down to the decking and replaces soft or rotted boards before new layers go on. Many single-family homes are finished in one to two working days, depending on size, pitch and weather. Magnetic sweeps for loose nails and a final walkthrough with you close out the job.",
      },
    ],
    faqs: [
      { question: "How long does a roof replacement take?", answer: "Many single-family homes are finished in one to two working days once materials arrive. Steep pitches, several layers of old shingles, decking repairs and rain can add time. Your estimate includes the expected schedule." },
      { question: "Do you tear off the old shingles or roof over them?", answer: "We recommend a full tear-off. Removing the old layers lets the crew find and replace damaged decking, install ice and water barrier and underlayment properly, and avoid the extra weight of a second layer of shingles." },
      { question: "What happens if the crew finds rotted decking?", answer: "Hidden decking damage can only be confirmed once the old roof is off. Your written estimate states how replacement boards are priced, and any added work is shown to you and documented before it goes ahead." },
    ],
  },
  {
    slug: "roof-repair",
    title: "Roof Repair in Maryland",
    h1: "Roof Repair in Silver Spring, MD",
    seoTitle: "Roof Repair in Silver Spring, MD",
    description:
      "Get help with roof leaks, missing shingles and flashing issues in Maryland. WeRoof offers free inspections and clear repair recommendations.",
    eyebrow: "Small problems deserve attention",
    intro:
      "A stain on the ceiling or a missing shingle is a reason to investigate. We help locate the problem and explain whether a targeted repair is appropriate.",
    kind: "service",
    sections: [
      {
        heading: "Find the source, not just the stain",
        text: "Water can travel before it becomes visible indoors. An inspection considers shingles, pipe boots, roof-to-wall transitions, flashing and nearby drainage instead of assuming the stain is directly below the leak.",
      },
      {
        heading: "Repair or replace?",
        text: "Localized damage on an otherwise sound roof may be repairable. Widespread deterioration, repeated leaks or compromised decking can make replacement the more practical option. We explain the tradeoff in writing.",
      },
      {
        heading: "What to do while you wait",
        text: "Protect belongings from interior water, photograph visible damage from a safe location and call us. Avoid climbing on a damaged or wet roof. If there is an immediate electrical or structural hazard, contact the appropriate emergency service.",
      },
      {
        heading: "The repairs most roofs need",
        text: "Most leaks begin at a detail rather than in the middle of a slope. Targeted repairs focus on the places where the roof is pierced, changes direction or meets another surface.",
        bullets: [
          "Replacing cracked or wind-blown shingles with the closest available match",
          "Swapping out split rubber pipe boots around plumbing vents",
          "Rebuilding step flashing where the roof meets a wall or dormer",
          "Resetting chimney counter flashing and sealing the chimney cap",
          "Refastening loose drip edge and lifted ridge caps",
        ],
      },
      {
        heading: "How a leak gets traced",
        text: "A repair visit starts indoors when it can. Ceiling stains, wet insulation and darkened attic boards show where water has been running. From there the path is followed uphill to the likely entry point, and the cause is photographed so you can see it before you approve the repair.",
      },
      {
        heading: "Matching shingles on an older roof",
        text: "Shingles fade with sun exposure and manufacturers retire colors, so a patch on a roof that is 15 years old may not blend perfectly. You will know before the work starts if an exact match is unlikely and whether the repair will be noticeable from the ground.",
      },
    ],
    faqs: [
      { question: "How much does a roof repair cost?", answer: "It depends on what failed and how hard it is to reach. Replacing a pipe boot is a very different job from rebuilding the flashing around a chimney. After the inspection you get a written price for that specific repair before any work begins." },
      { question: "Can you fix one leak on an old roof?", answer: "Often, yes. If the rest of the roof is sound, a targeted repair can buy useful years. If shingles are failing across the whole roof, you will hear why another patch may not hold and what replacement would involve." },
      { question: "Is a roof leak an emergency?", answer: "Water coming inside should be dealt with quickly to limit damage to ceilings, insulation and light fixtures. Move belongings, catch the drips, keep clear of wet electrical fixtures and call us. Never go up on a wet roof yourself." },
    ],
  },
  {
    slug: "roof-inspection",
    title: "Free Roof Inspection in Maryland",
    h1: "Free Roof Inspection in Silver Spring, MD",
    seoTitle: "Free Roof Inspection in Silver Spring, MD",
    description:
      "Request a free WeRoof inspection and estimate for your Maryland home. Understand roof condition, repair options, replacement scope and next steps.",
    eyebrow: "Clarity starts here",
    intro:
      "Know what is happening above your ceiling. A roof inspection gives you a clearer picture of visible conditions and a practical next step.",
    kind: "service",
    sections: [
      {
        heading: "What we look at",
        text: "We assess accessible roof surfaces and visible signs of wear, storm damage or drainage problems. Where access and conditions allow, the inspection also considers flashing, ventilation and attic indicators.",
        bullets: [
          "Missing, damaged or aging shingles",
          "Roof penetrations and transition flashing",
          "Gutter drainage and edge conditions",
          "Visible signs of moisture or ventilation issues",
        ],
      },
      {
        heading: "What you receive",
        text: "We explain the findings, discuss repair or replacement options and provide an estimate for proposed work. An inspection request is not a confirmed appointment; our team contacts you to arrange access and timing.",
      },
      {
        heading: "When an inspection is useful",
        text: "Request an inspection after a significant storm, when you notice water stains, before a planned replacement or when you are unsure about the condition of an aging roof.",
      },
      {
        heading: "What the attic can reveal",
        text: "Many roof problems show up underneath long before they show on the shingles. Where the attic is accessible, it is worth a look for:",
        bullets: [
          "Water stains or dark rings on the underside of the decking",
          "Frost, rusty nail tips or condensation that point to poor ventilation",
          "Daylight around vent pipes, chimneys and skylights",
          "Insulation that is compressed, matted or damp",
        ],
      },
      {
        heading: "How your roof’s age fits in",
        text: "Asphalt shingle roofs often last somewhere around 20 to 30 years, depending on the product, attic ventilation and sun exposure. Knowing roughly when yours was installed puts the findings in context, so have any paperwork from a previous owner or contractor handy.",
      },
      {
        heading: "Buying or selling a home",
        text: "A roof inspection before listing a house, or during a purchase, gives both sides a clearer picture of the roof’s condition and remaining life. It does not replace a general home inspection, but it looks at the roof in more detail.",
      },
      {
        heading: "Getting ready for the visit",
        text: "Clear a path to the attic hatch if you have one, note the rooms where you have seen stains, and keep pets inside. Plan to be home so the findings and photos can be walked through with you. You never need to climb a ladder yourself.",
      },
    ],
    faqs: [
      { question: "Does a free inspection commit me to anything?", answer: "No. The inspection is a $200 value offered free. You get the findings and, where work is needed, a written estimate. What you do next is up to you." },
      { question: "How often should a roof be inspected?", answer: "Every year or two is a sensible rhythm, plus a check after any major wind or hail storm. Older roofs and roofs with a history of leaks benefit from more frequent looks." },
      { question: "Will the inspector go up on my roof?", answer: "When it is safe. Steep pitches, wet surfaces or fragile materials can limit access. In those cases the inspection relies on ground-level and attic observations, and you are told what could not be seen." },
    ],
  },
  {
    slug: "storm-damage",
    title: "Storm Damage Roofing in Maryland",
    h1: "Storm Damage Roofing in Silver Spring, MD",
    seoTitle: "Storm Damage Roofing in Silver Spring, MD",
    description:
      "WeRoof helps Maryland homeowners assess wind and storm roof damage, document visible conditions and plan appropriate repairs or replacement.",
    eyebrow: "After the weather clears",
    intro:
      "Wind and storms can damage more than the shingles you can see from the ground. Start with a safe inspection and a documented plan.",
    kind: "service",
    sections: [
      {
        heading: "Document what you can safely see",
        text: "Take photographs from the ground, note when the storm occurred and preserve records of any temporary measures. Do not climb onto the roof or disturb damaged materials.",
      },
      {
        heading: "Understand the scope of damage",
        text: "We inspect visible conditions and explain proposed work. Damage at flashing, penetrations and roof edges can require attention even when much of the roof still appears intact.",
      },
      {
        heading: "Insurance decisions belong to your carrier",
        text: "We can provide inspection findings, photographs and an estimate for your claim. Coverage, deductibles and payment decisions are determined by your policy and insurer.",
      },
      {
        heading: "Wind and hail leave different marks",
        text: "High winds lift shingle tabs and break the adhesive strip that holds them down. That can leave a crease across the shingle or tear whole pieces off, usually along ridges, rakes and roof edges first. Hail leaves round bruises or dark spots where granules are knocked loose, and it often shows up first on soft metal such as roof vents, gutters and downspouts.",
      },
      {
        heading: "Damage that is easy to miss from the ground",
        text: "Some of the most important storm damage is invisible from the driveway, and some of it will not leak until the next heavy rain.",
        bullets: [
          "Shingles that lifted and laid back down but no longer seal",
          "Cracked pipe boots and dented roof vents",
          "Flashing pulled loose at chimneys, walls and skylights",
          "Piles of granules at the bottom of downspouts",
          "Branch strikes that cracked the decking under intact shingles",
        ],
      },
      {
        heading: "Temporary protection until repairs",
        text: "If water is getting in, a properly secured tarp can limit interior damage until permanent repairs are made. Keep receipts for any temporary work and take photos before and after. Tarping belongs to someone with fall protection, not to a homeowner on a ladder in the wind.",
      },
    ],
    faqs: [
      { question: "How soon after a storm should my roof be checked?", answer: "As soon as it is safe to do so. A shingle with a broken seal may hold for weeks and then leak during the next heavy rain, so an early inspection gives you a clear record of the roof’s condition right after the event." },
      { question: "Can a roof have storm damage if nothing is leaking?", answer: "Yes. Lifted shingles, bruised mats and loose flashing may not leak right away, but they can shorten the life of the roof and let water in during later storms." },
      { question: "Do you check gutters and siding after a storm too?", answer: "Yes. Wind and hail often dent gutters and downspouts, crack siding and loosen window trim. Exterior damage we see is noted so the whole repair can be planned together." },
    ],
  },
  {
    slug: "insurance-assistance",
    title: "Roof Insurance Claim Assistance in Maryland",
    description:
      "Get roof inspection documentation and a clear repair estimate from WeRoof. Your insurer determines coverage and claim decisions.",
    eyebrow: "Documentation, clearly explained",
    intro:
      "We help you understand the roofing work and gather useful documentation. Your insurance company determines what your policy covers.",
    kind: "service",
    sections: [
      {
        heading: "Our role in the process",
        text: "We document visible roof conditions, prepare a work estimate and answer questions about the proposed repair or replacement. We do not guarantee claim approval or act as your insurance adjuster.",
      },
      {
        heading: "Your first steps",
        text: "Review your policy, contact your insurer about reporting requirements and retain photos, inspection notes and receipts. Ask your insurer about the deductible and the process for reviewing contractor estimates.",
      },
      {
        heading: "No promises of a free roof",
        text: "Insurance coverage varies by policy and loss. Financing is a separate payment option and is not a substitute for understanding your insurance obligations.",
      },
    ],
  },
  {
    slug: "siding",
    title: "Siding Replacement in Maryland",
    description:
      "Protect and refresh your Maryland home with siding replacement from WeRoof. Request an inspection and a clear exterior project estimate.",
    eyebrow: "Protection with curb appeal",
    intro:
      "Your siding helps manage weather at the walls of your home. We plan replacement around the surface you see and the details that keep moisture moving out.",
    kind: "service",
    sections: [
      {
        heading: "Look beyond the finish",
        text: "A siding assessment considers existing condition, transitions, trim and visible moisture concerns. Material selection should account for your priorities, maintenance expectations and the home’s existing details.",
      },
      {
        heading: "Coordinate the exterior",
        text: "Roof edges, gutters, windows and siding meet at important transitions. Planning those details together helps keep the scope clear and reduces surprises during installation.",
      },
      {
        heading: "Compare a complete scope",
        text: "Your estimate should identify material, trim, removal and disposal, moisture-management details and how concealed damage will be handled.",
      },
    ],
  },
  {
    slug: "gutters",
    title: "Gutter Replacement in Maryland",
    description:
      "Request a WeRoof gutter replacement estimate in Maryland. Plan drainage, downspouts and coordinated roof-edge details for your home.",
    eyebrow: "Give rain a better route",
    intro:
      "Gutters move water away from your roofline. The right layout considers the entire route, from the roof edge to the downspout discharge.",
    kind: "service",
    sections: [
      {
        heading: "A connected drainage system",
        text: "We review gutter condition, visible fascia concerns, downspout placement and drainage paths. Sagging, leaks at joints and repeated overflow are reasons to request an assessment.",
      },
      {
        heading: "Plan for your home",
        text: "Roof area and geometry influence the gutter system your home needs. An on-site assessment helps establish size, layout and scope instead of relying on a one-size-fits-all quote.",
      },
      {
        heading: "Pair it with roofing or siding",
        text: "Exterior work is easier to coordinate when connected components are considered together. Ask us whether gutter replacement should be included in your broader project.",
      },
    ],
  },
];
export const commercialServices: ContentPage[] = [
  {
    slug: "tpo-roofing",
    title: "TPO Roofing in Maryland",
    h1: "TPO Roofing in Silver Spring, MD",
    seoTitle: "TPO Roofing in Silver Spring, MD",
    description: "Explore TPO roofing for Maryland commercial and low-slope buildings. Request a site assessment and a written roof scope from WeRoof.",
    eyebrow: "COMMERCIAL ROOFING · TPO",
    intro: "TPO is a single-ply membrane used on many low-slope roofs. We start with the building, drainage and existing assembly before recommending a system.",
    kind: "service",
    sections: [
      { heading: "A roof designed around its details", text: "TPO membranes rely on carefully planned seams, roof edges, penetrations and drainage. An assessment should document the existing roof, insulation, rooftop equipment and access before a replacement scope is written." },
      { heading: "Questions worth settling before installation", text: "We review how the roof will be attached, how water reaches drains or gutters, and how equipment curbs and transitions will be flashed. Your estimate should identify the proposed assembly and any work that depends on conditions uncovered during the project.", bullets: ["Existing roof and substrate condition", "Drainage, ponding and tapered-insulation needs", "Seams, penetrations and perimeter details", "Work sequencing around building operations"] },
      { heading: "Compare the complete proposal", text: "A membrane name alone does not define the whole roof. Ask about insulation, cover board, flashing, removal or recover, and the applicable manufacturer documentation for the specified system." },
      { heading: "Why owners choose TPO", text: "TPO (thermoplastic polyolefin) is a reinforced single-ply sheet whose seams are fused with hot air instead of glued, so each lap becomes one continuous piece of membrane. White TPO reflects much of the sun’s heat, which can help with cooling loads on buildings that have occupied or conditioned space right below the roof." },
      { heading: "Fastened, adhered or recovered", text: "TPO can be mechanically fastened through the insulation into the deck, fully adhered with bonding adhesive, or sometimes installed over an existing roof as a recover. The right choice depends on the deck type, wind exposure, how many roofs are already on the building and whether occupants can tolerate adhesive odors during the work." },
      { heading: "Thickness and upkeep", text: "TPO is commonly sold in 45, 60 and 80 mil sheets, with thicker sheets adding more material over the reinforcing scrim. Whatever the thickness, the roof benefits from periodic checks of welded seams, curb and drain flashing, and clearing debris that holds water against the membrane." },
    ],
    faqs: [
      { question: "Is TPO the same as PVC roofing?", answer: "No. Both are heat-welded thermoplastic membranes, but they are different materials with different chemical resistance and cost. Restaurants and buildings that vent grease or oils onto the roof are one place where the difference matters." },
      { question: "Can TPO go over my existing roof?", answer: "Sometimes. A recover may be possible when the existing roof is dry and the building has no more layers than code allows. Core cuts and a moisture check help decide whether tear-off is needed." },
      { question: "What colors does TPO come in?", answer: "White is the most common because of its reflectivity. Many manufacturers also offer gray and tan for roofs that are visible from the street or neighboring buildings." },
    ],
    sources: [{ label: "GAF guide to TPO roofing", url: "https://www.gaf.com/en-us/roofing-materials/commercial-single-ply/tpo-roofing" }],
  },
  {
    slug: "commercial-metal-roofing",
    title: "Commercial Metal Roofing in Maryland",
    h1: "Commercial Metal Roofing in Silver Spring, MD",
    seoTitle: "Commercial Metal Roofing in Silver Spring",
    description: "Plan a commercial metal roof in Maryland with attention to panels, slope, seams, drainage and building use. Request a WeRoof assessment.",
    eyebrow: "COMMERCIAL ROOFING · METAL",
    intro: "Commercial metal roofing is not one panel or one detail. The right scope depends on roof geometry, substrate, exposure and the way the building is used.",
    kind: "service",
    sections: [
      { heading: "Choose the assembly, not just the color", text: "Panel profile, fastening method, finish and underlayment all belong in the conversation. We evaluate the existing deck and roof geometry before proposing a metal system." },
      { heading: "The transitions do the hard work", text: "Roof edges, parapets, penetrations, valleys and equipment connections deserve clear drawings and written scope. Movement and drainage should be considered alongside appearance.", bullets: ["Panel and finish specification", "Deck and substrate review", "Flashing and penetrations", "Access, staging and protection during work"] },
      { heading: "A practical installation plan", text: "We discuss how the project will be staged around the building and what the estimate includes for removal, preparation, installation and cleanup. Product and warranty terms belong in the final written proposal." },
      { heading: "Standing seam or exposed fastener", text: "Standing seam panels lock together at raised seams over hidden clips that let the metal expand and contract with temperature swings. Exposed-fastener panels, often called R-panel or corrugated, are screwed through the face and cost less up front, but their screws and rubber washers need periodic checks and tightening as the years go by." },
      { heading: "Coatings, gauge and corrosion", text: "Steel roof panels usually carry a metallic coating such as Galvalume under a paint system like PVDF (Kynar 500) or SMP. Panel gauge, finish and the building’s exposure to moisture, salt or chemicals all affect how the roof weathers. Aluminum can be the better fit where corrosion is a particular concern." },
      { heading: "Adding pitch over a flat roof", text: "On some low-slope buildings, a metal roof can be built over the existing roof on a light-gauge framing system that creates pitch and sheds water faster. A retrofit like this needs an engineering review of loads and attachment before it is proposed." },
    ],
    faqs: [
      { question: "Is a metal roof noisy in the rain?", answer: "Over a solid deck with insulation, rain noise is usually close to other roof types. Open-framed buildings with no insulation, such as some warehouses and barns, are noticeably louder." },
      { question: "Can solar panels attach to a metal roof?", answer: "Standing seam roofs often accept clamp-on mounts that grip the seams without drilling through the panel. Exposed-fastener roofs use different brackets. Planning the layout before installation avoids extra penetrations later." },
      { question: "Do metal roofs need maintenance?", answer: "Less than many systems, but yes. Check fasteners and sealants, keep gutters and valleys clear, and remove leaves or debris that hold moisture against the finish." },
    ],
  },
  {
    slug: "commercial-asphalt-roofing",
    title: "Commercial Asphalt Roofing in Maryland",
    h1: "Commercial Asphalt Roofing in Silver Spring, MD",
    seoTitle: "Commercial Asphalt Roofing in Silver Spring",
    description: "Understand asphalt roofing options for sloped commercial buildings in Maryland. Get a site-specific scope for replacement or repair.",
    eyebrow: "COMMERCIAL ROOFING · ASPHALT",
    intro: "Some commercial buildings have steep-slope asphalt roofs. We assess the full assembly, not only the visible shingles, before recommending repair or replacement.",
    kind: "service",
    sections: [
      { heading: "Start with slope and condition", text: "Asphalt roofing is suited to roof slopes and assemblies that support its intended use. We examine visible wear, decking concerns, ventilation and water-shedding details as part of the assessment." },
      { heading: "Where commercial roofs get complicated", text: "Larger roof areas, multiple elevations, entrances and rooftop equipment can change access and sequencing. Flashing at walls, valleys and penetrations needs explicit attention in the estimate.", bullets: ["Existing surface and underlayment", "Flashing and edge conditions", "Drainage and ventilation", "Business access during work"] },
      { heading: "A written scope you can compare", text: "The proposal should make materials, tear-off, disposal, repairs and cleanup easy to understand. If concealed conditions are possible, ask how they will be documented and priced." },
      { heading: "Buildings that suit shingles", text: "Asphalt shingles are common on sloped commercial roofs: offices built in a residential style, churches, apartment and condominium buildings, retail with mansard faces and mixed-use properties. Shingles generally need a slope of at least 2:12, and manufacturers call for extra underlayment on slopes between 2:12 and 4:12." },
      { heading: "Working around tenants and the public", text: "Commercial shingle projects often sit above entrances, parking and sidewalks. The plan should say where the dumpster and material deliveries go, how doorways stay safe, and which sections are worked on each day so tenants and customers can keep using the building." },
      { heading: "Ventilation on larger attics", text: "Big attics, cathedral ceilings and mixed roof shapes make airflow harder to balance. Intake at the eaves and exhaust at the ridge should be sized to the attic area, because trapped heat and moisture shorten shingle life and can affect manufacturer warranty eligibility." },
    ],
    faqs: [
      { question: "Can a commercial shingle roof be replaced in phases?", answer: "Often. Large or multi-building properties can be scheduled section by section to fit budgets, tenant calendars and weather windows." },
      { question: "Can the estimate be prepared for a board or property manager?", answer: "Yes. The written scope lays out materials, tear-off, decking repairs and cleanup so condo boards, HOAs and managers can compare it with other bids." },
      { question: "What is the difference between three-tab and architectural shingles?", answer: "Architectural, or dimensional, shingles are made of laminated layers, which makes them thicker and more textured than single-layer three-tab shingles. They are now the standard choice for most replacements." },
    ],
  },
  {
    slug: "epdm-roofing",
    title: "EPDM Roofing in Maryland",
    h1: "EPDM Roofing in Silver Spring, MD",
    seoTitle: "EPDM Roofing in Silver Spring, MD",
    description: "Explore EPDM membrane roofing for Maryland commercial and low-slope properties. Request a roof assessment and written scope.",
    eyebrow: "COMMERCIAL ROOFING · EPDM",
    intro: "EPDM is a rubber roofing membrane commonly used on low-slope buildings. Performance depends on the complete assembly and careful treatment of seams and transitions.",
    kind: "service",
    sections: [
      { heading: "Look at the whole low-slope roof", text: "Before choosing a membrane, we review the roof deck, insulation, drainage and existing materials. The condition underneath influences whether repair, recover or replacement should be considered." },
      { heading: "Details that need a defined scope", text: "Seams, perimeter edges, drains, penetrations and rooftop equipment each need compatible details. An estimate should identify the proposed membrane assembly and how these transitions are addressed.", bullets: ["Drain and scupper conditions", "Seams and flashing", "Attachment method and substrate", "Protection around rooftop equipment"] },
      { heading: "Understand the proposal", text: "Ask for the specified membrane, insulation, accessory materials and manufacturer documentation. The written scope should also explain access, disposal and any contingent repairs." },
      { heading: "How EPDM differs from TPO", text: "EPDM (ethylene propylene diene monomer) is a synthetic rubber sheet, usually black, that stays flexible in cold weather. Its seams are joined with primer and seam tape rather than heat welding, and it comes in very large sheets, so a small or simple roof may have only a few seams in total." },
      { heading: "Adhered, attached or ballasted", text: "EPDM can be fully adhered, mechanically attached at the seams, or held down with river stone or pavers where the structure can carry the extra weight. Sheets of 45 and 60 mil are common, and reinforced versions add a polyester scrim for puncture and tear resistance." },
      { heading: "Repairing an aging rubber roof", text: "Older EPDM roofs often fail at seams, flashing and around penetrations as adhesives age, while the field of the sheet is still serviceable. Cleaning and re-taping seams or adding cover strips can extend its service life. Shrinkage that pulls the rubber away from walls and edges is a sign a broader plan is due." },
    ],
    faqs: [
      { question: "Can EPDM be patched?", answer: "Yes. Punctures and small tears can be repaired with compatible EPDM patches and primer once the area is cleaned. Repeated seam failures usually point to a bigger issue than a single patch can fix." },
      { question: "Why is EPDM usually black?", answer: "Carbon black helps the rubber resist ultraviolet light, and the dark color absorbs heat. White EPDM is available where reflectivity matters, typically at a higher cost." },
      { question: "Is EPDM used on smaller buildings too?", answer: "Yes. Garages, additions, porch roofs and small offices use EPDM as well. The same attention to edges, drains and wall flashing applies at any size." },
    ],
    sources: [{ label: "Elevate commercial EPDM overview", url: "https://www.elevatecommercialbp.com/us-en/roofing/epdm-roofing-systems" }],
  },
  {
    slug: "flat-roofing",
    title: "Flat Roofing in Maryland",
    h1: "Flat Roofing in Silver Spring, MD",
    seoTitle: "Flat Roofing in Silver Spring, MD",
    description: "Get a clear plan for commercial flat and low-slope roof repair or replacement in Maryland. Compare drainage, membrane and scope options.",
    eyebrow: "COMMERCIAL ROOFING · LOW-SLOPE",
    intro: "A “flat” roof still needs a reliable path for water. We assess the roof assembly, drainage and building use before recommending a repair or replacement approach.",
    kind: "service",
    sections: [
      { heading: "Find the reason water is staying", text: "Leaks and ponding can involve drains, slope, flashing, seams or equipment penetrations. A site assessment helps separate a localized problem from a broader system concern." },
      { heading: "Compare roof-system choices", text: "TPO, EPDM and other low-slope systems have different details and compatibility considerations. We explain the proposed assembly in plain language and document what will be installed.", bullets: ["Drainage and tapered-slope options", "Existing membrane and insulation condition", "Penetrations, parapets and roof edges", "Repair, recover or replacement scope"] },
      { heading: "Keep the building in the plan", text: "Access, occupied spaces, rooftop equipment and weather windows can affect the work sequence. We include those practical constraints in the project conversation and written estimate." },
      { heading: "Flat is never perfectly flat", text: "Most flat roofs are built with a slight pitch, often about a quarter inch per foot, so water can reach drains, scuppers or gutters. Rowhouses, additions, porches and garages use low-slope roofs as well as offices, retail and warehouses." },
      { heading: "Ponding water and why it matters", text: "Water still standing on a roof about 48 hours after rain is generally treated as ponding. It adds weight, collects dirt and speeds up wear at seams. Fixes range from clearing drains and adding scuppers to installing tapered insulation that rebuilds the slope." },
      { heading: "Modified bitumen and coatings", text: "Beyond single-ply membranes, modified bitumen rolls (torch-applied or self-adhered) remain a common low-slope choice, especially where the roof sees foot traffic. Fluid-applied coatings can renew a roof that is still dry and sound underneath, but they do not fix wet insulation." },
      { heading: "Check drains after the leaves fall", text: "Drains, scuppers and gutters on low-slope roofs clog with leaves and windblown debris. A look in late fall and after major storms keeps water moving and catches small seam or flashing problems early." },
    ],
    faqs: [
      { question: "Can a flat roof be coated instead of replaced?", answer: "Sometimes. A coating can extend the life of a roof that is mostly dry and structurally sound. If insulation is wet or the membrane is failing broadly, coating over it only traps the problem." },
      { question: "How can I tell if my flat roof has wet insulation?", answer: "Soft spots, blisters and stains on the ceiling below are clues. Core samples or a moisture survey confirm it and help decide between repair, recover and replacement." },
      { question: "Is flat roofing only for commercial buildings?", answer: "No. Rowhouses, additions, porches and garages often have low-slope roofs, and the same drainage and membrane principles apply to them." },
    ],
  },
];
// Tegora (Oct 2026): the eight one-paragraph drafts that were here are replaced
// by twelve town pages with sourced local content (see lib/local-towns.ts).
export { verifiedTownPages as locations } from "@/lib/local-towns";
export const articles: ContentPage[] = [
  {
    slug: "maryland-roof-replacement-cost",
    title: "What Determines Roof Replacement Cost in Maryland?",
    description:
      "Understand roof size, pitch, materials, decking, flashing and disposal costs before comparing Maryland roof replacement estimates.",
    eyebrow: "Homeowner guide",
    intro:
      "The useful price is the one attached to a complete scope. Roof size is only one of the variables behind a replacement estimate.",
    kind: "article",
    sections: [
      {
        heading: "Size and access",
        text: "Contractors measure the roof surface, not just the home’s floor area. Steep sections, multiple valleys, roof height and difficult access can affect labor, staging and material needs.",
      },
      {
        heading: "Materials and underlying condition",
        text: "Shingles are only part of the system. Underlayment, flashing, vents, edge details and damaged decking can change the final cost. Compare written scopes with the same assumptions.",
      },
      {
        heading: "What does “starting at $2,999” mean?",
        text: "It is the starting price for qualifying WeRoof roof replacement projects, not an estimate for every home. Your inspection determines eligibility, roof dimensions and the final written price.",
      },
      {
        heading: "Questions to ask before signing",
        text: "Ask whether removal, disposal, flashing, ventilation and cleanup are included. Ask how concealed damage is priced and request written terms for warranties and financing.",
      },
    ],
  },
  {
    slug: "repair-or-replace",
    title: "Should You Repair or Replace Your Roof?",
    description:
      "Compare localized repairs with full roof replacement by considering roof condition, repeat leaks and long-term scope.",
    eyebrow: "Make an informed choice",
    intro:
      "A repair is worth considering when the damage is limited and the rest of the roof is sound. Replacement becomes a stronger option when problems are widespread.",
    kind: "article",
    sections: [
      {
        heading: "When repair may make sense",
        text: "A localized flashing issue or small damaged area can sometimes be addressed without replacing the full roof. An inspection should establish the cause and the condition of surrounding materials.",
      },
      {
        heading: "When replacement deserves a closer look",
        text: "Multiple leaks, widespread deterioration or extensive underlying damage can make repeated patching less practical. Age provides context, but condition and the overall system should guide the recommendation.",
      },
      {
        heading: "Compare the outcome",
        text: "Ask what the repair will address, what it will not address and what remaining concerns exist. Compare that with a replacement scope and your plans for the home.",
      },
    ],
  },
  {
    slug: "storm-damage-checklist",
    title: "A Safe Roof Storm-Damage Checklist",
    description:
      "Document roof concerns safely after a Maryland storm and prepare for your contractor inspection and insurer conversation.",
    eyebrow: "After a storm",
    intro:
      "Start from a safe place. You do not need to climb onto a roof to begin documenting a concern.",
    kind: "article",
    sections: [
      {
        heading: "Look from the ground",
        text: "Note fallen branches, displaced shingles, damaged gutters and visible debris. Stay away from power lines and unstable trees. Photograph what is safely visible.",
      },
      {
        heading: "Check inside",
        text: "Look for new ceiling stains or water entry. Move belongings where safe. Avoid wet electrical fixtures and areas where ceilings appear unstable.",
      },
      {
        heading: "Keep a record",
        text: "Record the storm date and preserve photos and receipts. Contact your insurer about its reporting requirements and arrange a professional roof inspection.",
      },
      {
        heading: "Review contractor claims carefully",
        text: "A contractor can document roof conditions and provide an estimate. Your insurer determines coverage. Be cautious about promises of guaranteed approval or a free roof.",
      },
    ],
    sources: [
      {
        label:
          "Maryland Insurance Administration: consumer advisory on free-roof offers",
        url: "https://insurance.maryland.gov/Consumer/Documents/publicnew/Consumer-Advisory-Free-Roof-Offers.pdf",
      },
    ],
  },
  {
    slug: "roof-financing",
    title: "How to Compare Roof Financing Options",
    description:
      "Understand down payments, APR, loan terms, fees and total repayment when considering roof financing in Maryland.",
    eyebrow: "Understand your options",
    intro:
      "Financing can spread a project’s cost over time. Compare the total repayment and terms, as well as the monthly payment.",
    kind: "article",
    sections: [
      {
        heading: "$0 down is not 0% interest",
        text: "A zero-down offer refers to the initial down payment. It does not state an interest rate or guarantee approval. Ask the lender for APR, payment schedule, fees and total repayment.",
      },
      {
        heading: "Read promotional terms",
        text: "Confirm whether an offer involves deferred interest, when payments begin, whether early repayment has fees and what happens if a promotional period ends with a balance.",
      },
      {
        heading: "Make an informed decision",
        text: "Compare the cash project price with the financed cost and choose a payment arrangement you understand. WeRoof can explain the project scope; the lender supplies financing terms.",
      },
    ],
  },
  {
    slug: "roof-warning-signs",
    title: "Signs Your Roof Needs an Inspection",
    description:
      "Learn which roof and interior warning signs call for a professional assessment, from missing shingles to ceiling stains.",
    eyebrow: "Know what to look for",
    intro:
      "Visible changes are a reason to investigate, not a diagnosis. A professional inspection helps connect the signs to a repair plan.",
    kind: "article",
    sections: [
      {
        heading: "Changes on the roof",
        text: "Missing or damaged shingles, debris, displaced flashing and recurring gutter overflow merit attention. Inspect from the ground; avoid walking on the roof.",
      },
      {
        heading: "Changes indoors",
        text: "New water stains, recurring leaks or visible attic moisture can indicate a roofing or ventilation concern. Water sometimes travels, so the stain does not always identify the source.",
      },
      {
        heading: "Repeated repairs",
        text: "If the same problem returns, ask for an assessment of the surrounding roof system. A broader issue may need a different scope than another patch.",
      },
    ],
  },
];
export const faqs = [
  {
    question: "Is the roof inspection really free?",
    answer:
      "Yes. Request a free inspection and estimate for your roofing or exterior project. Our team will contact you to arrange a suitable time and explain what can be assessed.",
  },
  {
    question: "Can I get a new roof for $2,999?",
    answer:
      "Qualifying roof replacement projects start at $2,999. Roof size, pitch, materials and underlying condition affect eligibility and final pricing. An inspection and written estimate confirm your project price.",
  },
  {
    question: "Does $0 down mean 0% interest?",
    answer:
      "No. $0 down refers to the down payment, not the interest rate. Financing is subject to credit approval and lender terms. Review the APR, fees, repayment schedule and total cost before choosing.",
  },
  {
    question: "Do you offer government grants or free roof programs?",
    answer:
      "No. WeRoof is a private roofing contractor, not a government or grant program, and we don't offer free roofs. What we do offer: a free inspection, $0 down financing for qualified homeowners (subject to credit approval) and help documenting storm damage for your insurance claim. For state help with home repairs, see the Maryland Department of Housing and Community Development's homeowner repair loans and grants, including the Maryland Housing Rehabilitation Program.",
  },
  {
    question: "Do you repair roofs as well as replace them?",
    answer:
      "Yes. We inspect the issue and explain whether a targeted repair or a full replacement is appropriate for your roof’s condition.",
  },
  {
    question: "Where in Maryland do you work?",
    answer:
      "WeRoof is based in Silver Spring. Our Maryland service directory screens communities within an estimated one-hour road trip from downtown Bethesda. The estimates do not include traffic, so share your exact property address and we’ll confirm eligibility and scheduling. We do not offer statewide coverage beyond that limit.",
  },
  {
    question: "Can you help with storm-damage insurance paperwork?",
    answer:
      "We can provide inspection findings, photos and an estimate for proposed roofing work. Your insurer determines coverage and claim approval under your policy.",
  },
];
export const roofParts = [
  {
    name: "Framing & decking",
    stage: 0,
    summary: "The foundation of the system",
    text: "Rafters support the roof, while decking provides a continuous base for the layers above. Damaged decking must be assessed during the project.",
  },
  {
    name: "Attic insulation",
    stage: 0,
    summary: "Comfort starts beneath the roof",
    text: "Insulation helps manage heat transfer between living spaces and the attic. It must work alongside clear ventilation paths.",
  },
  {
    name: "Water barrier",
    stage: 1,
    summary: "Extra protection where water collects",
    text: "A self-adhering membrane helps protect vulnerable areas such as roof edges and valleys. Placement depends on the roof and applicable requirements.",
  },
  {
    name: "Underlayment",
    stage: 1,
    summary: "A second line of defense",
    text: "Underlayment sits between the decking and shingles, providing an additional moisture-shedding layer within the roof system.",
  },
  {
    name: "Starter shingles",
    stage: 2,
    summary: "A strong beginning at the edge",
    text: "Starter courses create the first shingle connection at the perimeter and help the system resist wind at vulnerable edges.",
  },
  {
    name: "Field shingles",
    stage: 2,
    summary: "The surface that takes the weather",
    text: "Overlapping shingles shed rain and protect the underlying system. Correct fastening and flashing details matter as much as the finish.",
  },
  {
    name: "Intake & ridge ventilation",
    stage: 3,
    summary: "A clear path for attic airflow",
    text: "Intake at the lower roof and exhaust near the ridge work together to move air through the attic. The correct balance depends on the home.",
  },
  {
    name: "Ridge caps",
    stage: 3,
    summary: "The finishing protection at the peak",
    text: "Ridge caps cover the meeting point of the roof slopes. They complete the weather-shedding surface and protect compatible ridge-vent details.",
  },
];
