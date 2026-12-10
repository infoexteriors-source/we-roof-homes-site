import type { ContentPage } from "@/lib/content";

/**
 * Tegora (Oct 2026): town pages with verified local content.
 *
 * Every fact below comes from ../research/local-facts.md (Census ACS 2020–2024,
 * county and city permit rules, NOAA/NCEI Storm Events, Montgomery Planning and
 * Maryland Historical Trust documents) and is linked in that page's sources.
 * Nothing here claims WeRoof did work in a town; no projects, reviews or
 * outcomes are invented. A page here is `verified: true`, which is what lets it
 * be indexed and listed in the sitemap. Generated town pages are not.
 *
 * When editing: keep permit statements hedged exactly as the source supports,
 * and never add a fact that is not in the research file.
 */

const S = {
  dps: { label: "Montgomery County DPS: permits for home improvements", url: "https://www.montgomerycountymd.gov/department-permitting-services/homeowners/home-improvements" },
  dpsPdf: { label: "Montgomery County DPS: permit required / not required guide (PDF)", url: "https://www.montgomerycountymd.gov/DPS/Resources/Files/Customer_Service/Permits%20Required%20No%20Permits%20Required_vert.pdf" },
  hpc: { label: "Montgomery County Historic Preservation Commission regulations (PDF)", url: "https://montgomeryplanning.org/wp-content/uploads/2022/02/HPC-Executive-Regulations-UPDATED-2022.pdf" },
  noaa: { label: "NOAA NCEI Storm Events Database", url: "https://www.ncdc.noaa.gov/stormevents/" },
  acs: { label: "U.S. Census Bureau American Community Survey 2020–2024 (via Census Reporter)", url: "https://censusreporter.org/" },
  mhic: { label: "Maryland Home Improvement Commission", url: "https://labor.maryland.gov/license/mhic/" },
  contract: { label: "Maryland Business Regulation §8-501: home improvement contracts (PDF)", url: "https://mgaleg.maryland.gov/2026RS/Statute_Web/gbr/8-501.pdf" },
  dpie: { label: "Prince George's County DPIE: building permit types (PDF)", url: "https://princegeorgescountymd.gov/sites/default/files/media-document/Building%20Permit%20Types%20chart%20(A-Z)_04.2024.pdf" },
};

/** Shared closing section: how the work is contracted in Maryland. */
const howWeWork = (place: string) => ({
  heading: `How a ${place} roof project works with us`,
  text: `It starts with a free inspection at your address. We look at the shingles, flashing, drainage and accessible ventilation, then give you a written estimate. Maryland requires home improvement contracts to be in writing and to show the contractor's license number; ours is MHIC #164924. You also have 3 business days after signing to cancel in writing.`,
  bullets: [
    "Free inspection and written estimate",
    "Repair or replacement recommendation, explained in plain language",
    "Permit and approval check for your exact address before work starts",
  ],
});

type Town = {
  slug: string;
  name: string;
  description: string;
  intro: string;
  homes: { heading: string; text: string; bullets?: string[] };
  permits: { heading: string; text: string };
  weather: { heading: string; text: string };
  faqs: { question: string; answer: string }[];
  sources: { label: string; url: string }[];
};

const towns: Town[] = [
  {
    slug: "silver-spring-md",
    name: "Silver Spring",
    description: "Roof repair and replacement in Silver Spring, MD from a locally based roofer (MHIC #164924). Free inspection and a written estimate for your home.",
    intro: "We're based in Silver Spring, so this is home ground. Whether your house is in Woodside Park, Forest Glen or off Colesville Road, we start with a free inspection and a clear, written plan.",
    homes: {
      heading: "Silver Spring homes and their roofs",
      text: "Much of Silver Spring was built in the decades after World War II: the median home in the Census-defined area dates from 1964, and nearly a quarter are older than 1950. Neighborhoods such as Woodside Park, Woodside Forest, Rosemary Hills, Forest Glen, Indian Spring Terrace and Long Branch are predominantly single-family homes. Roofs on houses this age often carry layers of earlier repairs, so the decking, chimney flashing and attic ventilation deserve a look before a new roof goes on.",
    },
    permits: {
      heading: "Permits and approvals in Silver Spring",
      text: "Silver Spring is unincorporated, so Montgomery County's Department of Permitting Services (DPS) is the permitting authority. DPS lists \"Roof (covering only)\" among the jobs that most likely do not need a permit, and lists exterior work on historic property as work that likely does. Parts of the Linden Lane/Forest Glen area are a county-designated historic district, where a roof replacement needs a Historic Area Work Permit; compatible roofing can be approved by staff rather than a full commission hearing. HOA rules can apply too. We check your address before quoting.",
    },
    weather: {
      heading: "Trees, storms and Silver Spring roofs",
      text: "Mature trees shade many Silver Spring streets, and summer storms bring them down. On July 26, 2021, NOAA recorded 70-knot thunderstorm winds that blew down numerous trees in and near Silver Spring and Takoma Park, including trees that fell into houses on Piney Branch Road. After a storm, an inspection can separate surface damage from a leak that needs attention now.",
    },
    faqs: [
      { question: "Do I need a permit to replace my roof in Silver Spring?", answer: "Usually not for a covering-only replacement: Montgomery County DPS lists \"Roof (covering only)\" as work that most likely does not need a permit. Homes in a county historic district need a Historic Area Work Permit, and structural work such as decking may need a building permit. We confirm the requirement for your address." },
      { question: "Are you actually based in Silver Spring?", answer: "Yes. WeRoof is based at 14837 Fireside Dr, Silver Spring, MD 20905, and is licensed by the Maryland Home Improvement Commission (MHIC #164924)." },
      { question: "How quickly can you look at storm damage?", answer: "Call us or request an inspection online and tell us what you've noticed. We'll arrange a visit, document visible damage with photos and explain your options." },
    ],
    sources: [S.dps, S.dpsPdf, S.hpc, { label: "North and West Silver Spring Master Plan (2000, PDF)", url: "https://montgomeryplanning.org/wp-content/uploads/2016/09/NorthWestSilverSpringMasterPlan2000ocr300.pdf" }, S.noaa, S.acs],
  },
  {
    slug: "colesville-md",
    name: "Colesville",
    description: "Roof inspections, repairs and replacements in Colesville, MD. A Silver Spring roofer close by, licensed MHIC #164924. Free written estimate.",
    intro: "Colesville is our own backyard: we're based just off Fireside Drive in Silver Spring's 20905 ZIP code. If you're along Randolph Road or New Hampshire Avenue and your roof needs attention, we're minutes away.",
    homes: {
      heading: "Colesville homes and their roofs",
      text: "Colesville is one of the most single-family areas in Montgomery County: about 79% of homes are detached houses and more than four in five are owner-occupied. The median home was built in 1968, and over a third went up in the 1960s. A 1960s house may now be on its second or third roof, which makes it worth checking the decking, valleys and ventilation, not just the shingles you can see.",
    },
    permits: {
      heading: "Permits and approvals in Colesville",
      text: "Colesville is unincorporated, so permits come from Montgomery County DPS, which lists \"Roof (covering only)\" among jobs that most likely do not need a permit. Exterior work on a historic property is different and likely needs one. Your homeowners association may have its own rules on shingle color or style. We'll check your address before quoting.",
    },
    weather: {
      heading: "Weather and Colesville roofs",
      text: "Montgomery County averages roughly 40 thunderstorm-wind reports a year in NOAA's records, plus occasional hail and tornadoes. With large lots and mature trees, wind-thrown limbs and lifted shingles are the common problems after a storm. A post-storm inspection helps you decide whether a repair is enough.",
    },
    faqs: [
      { question: "How close are you to Colesville?", answer: "Very. WeRoof is based at 14837 Fireside Dr, Silver Spring, MD 20905, in the same part of eastern Montgomery County." },
      { question: "My house is from the 1960s. Repair or replace?", answer: "It depends on the roof, not the house. If the current roof is near the end of its life or leaks in several places, replacement is often more practical; a single failed flashing or a few lifted shingles can usually be repaired. Our inspection tells you which, in writing." },
      { question: "Do I need a permit for a new roof in Colesville?", answer: "Montgomery County DPS lists a covering-only roof replacement as work that most likely does not need a permit. Structural repairs or historic properties are different, and HOA rules may apply. We confirm for your address." },
    ],
    sources: [S.dps, S.dpsPdf, S.noaa, S.acs],
  },
  {
    slug: "olney-md",
    name: "Olney",
    description: "Roof repair, storm damage and roof replacement in Olney, MD. Free inspection and written estimate from a nearby Silver Spring roofer (MHIC #164924).",
    intro: "From Olney Mill to Lake Hallowell and Gold Mine Crossing, many Olney roofs are now reaching replacement age. We inspect, explain and give you a written estimate before anything is decided.",
    homes: {
      heading: "Olney homes and their roofs",
      text: "Olney grew mainly in the 1970s through the 1990s: the median home was built in 1986. About two-thirds of homes are detached and more than a quarter are townhouses, and almost nine in ten are owner-occupied. A roof installed in the 1980s or 1990s is likely to have been replaced once already, or to be due. Townhouse roofs need extra care where your roof meets your neighbor's.",
    },
    permits: {
      heading: "Permits and approvals in Olney",
      text: "Olney is unincorporated, so Montgomery County DPS handles permits. DPS lists \"Roof (covering only)\" among jobs that most likely do not need a permit; structural work and historic properties are different. If your subdivision has a homeowners association, it may have rules on roofing materials and colors, so check those before you choose shingles.",
    },
    weather: {
      heading: "Olney has seen serious wind",
      text: "NOAA's records show Olney has taken repeated hits. An EF-0 tornado touched down in Olney on May 27, 2022, starting near Toddsbury Lane and uprooting or snapping a dozen or more trees. On July 12, 2022, 80-knot winds snapped and uprooted hundreds of trees around Olney, with dozens falling onto houses and cars. In June 2024 an EF1 tornado tracked from Quince Orchard toward Ashton, with tree damage between Redland and Olney. After weather like that, an inspection is the fastest way to know where you stand.",
    },
    faqs: [
      { question: "A tree limb hit my Olney roof. What should I do first?", answer: "If water is coming in, protect the interior and call us. We'll inspect, photograph the damage for your records and explain whether a targeted repair or a larger replacement makes sense." },
      { question: "Will my HOA approve new shingles?", answer: "Some Olney communities have their own architectural rules. Check your HOA's guidelines or approval form; we'll give you the shingle details they usually ask for." },
      { question: "Do I need a county permit to re-roof in Olney?", answer: "Montgomery County DPS lists a covering-only roof replacement as work that most likely does not need a permit. Decking or structural work may need one, and we confirm for your address." },
    ],
    sources: [S.dps, S.dpsPdf, { label: "Olney Master Plan 2005: transportation (PDF)", url: "http://www.montgomeryplanning.org/community/plan_areas/georgia_avenue/master_plans/olney/april_2005_approved_adopted/transportation_plan.pdf" }, S.noaa, S.acs],
  },
  {
    slug: "wheaton-md",
    name: "Wheaton",
    description: "Roof repair and replacement in Wheaton, MD for 1950s and 1960s homes. Free inspection and written estimate. Licensed Maryland roofer, MHIC #164924.",
    intro: "Wheaton has some of the oldest housing in the county. From Kemp Mill and Wheaton Forest to Glenmont and Connecticut Avenue Estates, we look at the whole roof before recommending repair or replacement.",
    homes: {
      heading: "Wheaton homes and their roofs",
      text: "Wheaton's median home was built in 1960, and a third of homes date from the 1950s. Kemp Mill, for example, was largely built in the 1950s and 1960s with brick houses on 6,000 to 9,000 square foot lots, while Springbrook Forest has large lots and an abundance of big trees. Houses this age can have older plank decking, original chimney flashing and limited attic ventilation, all of which affect a replacement scope.",
    },
    permits: {
      heading: "Permits and approvals in Wheaton",
      text: "Wheaton is unincorporated, so permits come from Montgomery County DPS, whose customer service center is in Wheaton at 2425 Reedie Drive. DPS lists \"Roof (covering only)\" among jobs that most likely do not need a permit; replacing structural decking or working on a historic property is different. We confirm what your address needs before work starts.",
    },
    weather: {
      heading: "Trees and hail in Wheaton",
      text: "Tree canopy around Glenmont measured about 41% in the county's 2011 analysis, well above the downtown cores, and neighborhoods like Springbrook Forest are heavily wooded. NOAA also recorded quarter-size hail near Glenmont on July 1, 2021. Overhanging limbs, clogged gutters and hail-bruised shingles are worth checking each year.",
    },
    faqs: [
      { question: "My Wheaton house has the original 1950s decking. Does it need replacing?", answer: "Not always. During the inspection we look at the decking from the attic where accessible, and the estimate states an allowance for any boards that turn out to be damaged once the old roof is removed." },
      { question: "Is a permit needed to re-roof in Wheaton?", answer: "Montgomery County DPS lists a covering-only replacement as most likely not needing a permit. Structural work does. We check before we start." },
      { question: "Can you also handle gutters?", answer: "Yes. We install seamless gutters and can quote them alongside your roof so drainage is planned as one system." },
    ],
    sources: [S.dps, S.dpsPdf, { label: "Kemp Mill Master Plan 2001 (PDF)", url: "https://montgomeryplanning.org/wp-content/uploads/2016/09/KempMillMasterPlan2001.pdf" }, { label: "Kensington-Wheaton Communities Master Plan 1989 (PDF)", url: "https://montgomeryplanning.org/wp-content/uploads/2016/09/Kensington-WheatonCommunitiesMasterPlan1989ocr300.pdf" }, S.noaa, S.acs],
  },
  {
    slug: "aspen-hill-md",
    name: "Aspen Hill",
    description: "Roof repair and replacement in Aspen Hill, MD, from Strathmore at Bel Pre to Harmony Hills. Free inspection, written estimate, MHIC #164924.",
    intro: "Aspen Hill grew fast in the 1960s and 1970s, and many of those roofs are due for attention. We'll inspect yours and put the options in writing.",
    homes: {
      heading: "Aspen Hill homes and their roofs",
      text: "The median Aspen Hill home was built in 1970. The county's master plan describes how major builders arrived in the 1960s, including Levitt and Sons, who built Strathmore at Bel Pre in 1968, and Ross W. Cortese, who built Rossmoor/Leisure World. Neighborhoods like Harmony Hills and Wheaton Woods round out an area that's about half detached houses. Additions and older flashing details on homes of this age are worth checking before a replacement is quoted.",
    },
    permits: {
      heading: "Permits and approvals in Aspen Hill",
      text: "Aspen Hill is unincorporated, so Montgomery County DPS is the permitting authority. DPS lists \"Roof (covering only)\" among jobs that most likely do not need a permit; structural work is different. Community associations may set roofing rules, so we confirm those too.",
    },
    weather: {
      heading: "Storms around Aspen Hill",
      text: "Montgomery County logs dozens of damaging thunderstorm-wind reports most years in NOAA's records. On May 16, 2025, 70-knot winds blew down dozens of trees in nearby Derwood. Wind-lifted shingles and debris damage aren't always visible from the ground, so an inspection after a major storm is a sensible check.",
    },
    faqs: [
      { question: "Do you work on townhouses in Aspen Hill?", answer: "Yes. For attached homes we plan the transition to your neighbors' roofs carefully, and we'll explain how that's handled in your estimate." },
      { question: "Does a roof replacement in Aspen Hill need a permit?", answer: "Montgomery County DPS lists a covering-only roof replacement as most likely not needing a permit. Decking or structural repairs may, and we check your address." },
      { question: "Is financing available?", answer: "Financing is available to qualified homeowners, subject to credit approval and lender terms. Ask us for current details." },
    ],
    sources: [S.dps, S.dpsPdf, { label: "Aspen Hill Master Plan 1994 (PDF)", url: "http://montgomeryplanning.org/wp-content/uploads/2016/09/AspenHillMasterPlan1994ocr300.pdf" }, S.noaa, S.acs],
  },
  {
    slug: "rockville-md",
    name: "Rockville",
    description: "Roof repair and replacement in Rockville, MD, including historic district homes. City permit rules explained. Free inspection, MHIC #164924.",
    intro: "Rockville runs its own permitting and historic review, so a roof here needs a contractor who knows the city's rules. From Twinbrook and Woodley Gardens to King Farm and Fallsgrove, we start with a free inspection.",
    homes: {
      heading: "Rockville homes and their roofs",
      text: "Rockville's housing spans every era. The median home was built in 1979, but the city has large shares from the 1950s and 1960s, in areas like Twinbrook, College Gardens and Hungerford, as well as newer communities such as King Farm and Fallsgrove built since 2000. A 1950s rambler and a 2000s townhouse need very different roof plans, which is why we inspect first.",
    },
    permits: {
      heading: "Rockville permits and historic districts",
      text: "The City of Rockville, not the county, issues building permits here. Its 2024 code bulletin clarifies that no permit is required primarily for in-kind replacement of the outermost exterior covering layer; work beyond that may need one. In a city historic district, such as the West Montgomery Avenue Historic District, the city's roofing guide says repairs or replacement with identical materials do not need a Certificate of Approval, but substitute materials require Historic District Commission review first.",
    },
    weather: {
      heading: "Rockville storm history",
      text: "On July 29, 2023, NOAA recorded 74-knot winds between Rockville and North Bethesda with an estimated $10 million in damage: hundreds of trees came down and the roof blew off a restaurant on Rockville Pike. A week later another storm dropped a tree onto a house on Grandin Avenue. If your roof took a hit, an inspection with photos gives you a clear record.",
    },
    faqs: [
      { question: "Do I need a City of Rockville permit to replace my roof?", answer: "Rockville's 2024 code bulletin says a permit is generally not required for in-kind replacement of the outermost covering layer. Replacing decking or structure, or changing materials, may require one. We confirm for your project." },
      { question: "My house is in a Rockville historic district. Can I change roofing materials?", answer: "Identical-material repairs and replacements don't need a Certificate of Approval. A different material requires Historic District Commission review and approval first, and the city discourages substitutes on historic properties." },
      { question: "Can you document storm damage?", answer: "Yes. We photograph and describe visible damage during the inspection so you have a written record." },
    ],
    sources: [
      { label: "City of Rockville: apply for a building or trade permit", url: "https://www.rockvillemd.gov/services/apply-for-a-building-or-trade-permit/" },
      { label: "City of Rockville Administrative Bulletin 2024-01 (PDF)", url: "https://www.rockvillemd.gov/wp-content/uploads/2025/10/Administrative-Bulletin-2024-01-Local-Amendments-to-the-2021-I-Codes.pdf" },
      { label: "City of Rockville: roofing guide for historic properties (PDF)", url: "https://www.rockvillemd.gov/wp-content/uploads/2025/11/Technical-Guides-for-Exterior-Alterations-Roofing.pdf" },
      S.noaa, S.acs,
    ],
  },
  {
    slug: "gaithersburg-md",
    name: "Gaithersburg",
    description: "Roof repair and replacement in Gaithersburg, MD, from Kentlands to Olde Towne. City permit rules, storm repair and free written estimates. MHIC #164924.",
    intro: "From Kentlands and Lakelands to Washingtonian Woods, Diamond Farms and Olde Towne, Gaithersburg homes vary a lot. We start every Gaithersburg project with a free inspection and a written scope.",
    homes: {
      heading: "Gaithersburg homes and their roofs",
      text: "Gaithersburg is a younger city: the median home was built in 1989, and nearly three in ten are townhouses. Its neighborhoods include Kentlands, Lakelands, Rosemont, Montpelier and Hidden Creek. On attached homes the roof is shared along party walls, so coordination with neighbors matters. Detached homes in older sections such as Olde Towne bring different details again.",
    },
    permits: {
      heading: "Permits and approvals in Gaithersburg",
      text: "The City of Gaithersburg runs its own permitting. Its residential permit guidance says routine re-shingling does not need a permit unless the property is in the Historic District, while replacing roof sheathing does need a residential improvement permit. Properties in the city's local historic districts need a Historic Area Work Permit from the city before exterior changes. HOA rules may also apply.",
    },
    weather: {
      heading: "The 2024 Gaithersburg tornado",
      text: "On June 5, 2024, an EF1 tornado crossed Gaithersburg, entering along Desellum Avenue near Gaithersburg High School and continuing toward Olde Towne. NOAA estimates $5 million in damage, and seven houses east of City Hall were condemned after trees fell on them. Storms like this are a reminder to check your roof after severe weather, even if it looks fine from the street.",
    },
    faqs: [
      { question: "Do I need a permit to re-shingle in Gaithersburg?", answer: "The city's guidance says routine re-shingling does not need a permit unless the home is in the Historic District. Replacing roof sheathing does need one. We confirm for your address." },
      { question: "I live in a Kentlands townhouse. How does a roof replacement work?", answer: "We plan the edges where your roof meets your neighbors' and explain it in the estimate. Check your HOA's architectural rules for shingle color and style before you choose." },
      { question: "Can you inspect after a storm?", answer: "Yes. We document visible damage with photos and recommend a repair or replacement in writing." },
    ],
    sources: [
      { label: "City of Gaithersburg: residential permits", url: "https://www.gaithersburgmd.gov/services/permitting-inspections/residential-permits" },
      { label: "City of Gaithersburg: Historic Area Work Permit applications", url: "https://www.gaithersburgmd.gov/services/planning-services/historic-preservation/historic-area-work-permit-applications" },
      S.noaa, S.acs,
    ],
  },
  {
    slug: "germantown-md",
    name: "Germantown",
    description: "Roof replacement and repair in Germantown, MD for townhouses and single-family homes. Free inspection and written estimate. MHIC #164924.",
    intro: "About four in ten Germantown homes are townhouses. Whether you're in Gunners Lake, Kingsview, Churchill or Clopper Village, we'll inspect and explain your options in writing.",
    homes: {
      heading: "Germantown homes and their roofs",
      text: "Germantown was planned as a series of villages, including Churchill, Gunners Lake, Clopper, Kingsview, Middlebrook and Neelsville, and built mostly in the 1980s and 1990s. The median home dates from 1990, and about 41% are townhouses. Original roofs from that period are reaching the end of their life. On attached homes, the joints between units and the shared ridge lines need careful work.",
    },
    permits: {
      heading: "Permits and approvals in Germantown",
      text: "Germantown is unincorporated, so Montgomery County DPS handles permits. DPS lists \"Roof (covering only)\" among jobs that most likely do not need a permit; structural repairs are different. If your community has an HOA with rules on roof color and material, we'll give you the details they need for approval.",
    },
    weather: {
      heading: "Hail and wind in Germantown",
      text: "NOAA recorded ping-pong-ball-size hail (1.5 inches) in Germantown on August 29, 2024, and 61-knot winds caused about $100,000 in damage in July 2023. Hail can bruise shingles without obvious signs from the ground, so a closer look after a storm is worthwhile.",
    },
    faqs: [
      { question: "Can I replace my townhouse roof without my neighbors replacing theirs?", answer: "Usually, yes. We tie the new roof into the neighboring roof at the shared edge and explain how in your estimate. Your HOA may have rules on matching color and style." },
      { question: "Do I need a permit?", answer: "Montgomery County DPS lists a covering-only roof replacement as most likely not needing a permit. Structural work, such as replacing decking, may need one. We confirm for your address." },
      { question: "Could the 2024 hail have damaged my roof?", answer: "It's possible. Hail bruising isn't always visible from the ground. A free inspection will tell you." },
    ],
    sources: [S.dps, S.dpsPdf, { label: "Germantown Master Plan 1989", url: "https://montgomeryplanning.org/planning/communities/upcounty/germantown/germantown-1989/" }, S.noaa, S.acs],
  },
  {
    slug: "bethesda-md",
    name: "Bethesda",
    description: "Roof repair and replacement in Bethesda, MD for older and renovated homes. Historic-area checks and free written estimates. MHIC #164924.",
    intro: "Bethesda roofs range from 1940s and 1950s originals to brand-new additions on the same house. From Edgemoor and Kenwood to Sumner, we inspect the whole roof before we recommend anything.",
    homes: {
      heading: "Bethesda homes and their roofs",
      text: "About one in five Bethesda homes was built in the 1950s, and about 16% predate 1950, yet about 13% were built in the 2010s. Neighborhoods such as Edgemoor, East Bethesda, Kenwood, Sumner and Pooks Hill have their own mix of ages and styles. Where an addition meets the original roof, the flashing and wall intersections are the details to get right.",
    },
    permits: {
      heading: "Permits and approvals in Bethesda",
      text: "Bethesda is unincorporated, so Montgomery County DPS issues permits. DPS lists \"Roof (covering only)\" among jobs that most likely do not need a permit, but exterior work on historic property likely needs one. Some nearby streets sit within county-designated historic districts such as Somerset and Greenwich Forest. There, a roof replacement needs a Historic Area Work Permit, though compatible roofing can be approved by staff. We check your address first.",
    },
    weather: {
      heading: "Wind and trees in Bethesda",
      text: "NOAA recorded 65-knot winds near Glen Echo and Cabin John on July 29, 2023, with about $2 million in damage, including a tree that fell onto a house on Cromwell Drive. In June 2025, a cluster of 61–65-knot wind reports hit Carderock Springs, Kenwood and nearby areas. Mature trees are part of Bethesda's character, and they're also the most common cause of storm damage to roofs here.",
    },
    faqs: [
      { question: "Is my Bethesda home in a historic district?", answer: "Most aren't, but some areas are, including Somerset and Greenwich Forest. We check before quoting; in a historic district, a compatible roof replacement can usually be approved by Historic Preservation Commission staff." },
      { question: "My house has an addition with a different roof. Can you match it?", answer: "We assess both sections and explain how to tie them together, including the flashing where the addition meets the original roof." },
      { question: "Do I need a county permit?", answer: "Montgomery County DPS lists a covering-only roof replacement as work that most likely does not need a permit; historic properties and structural work are different." },
    ],
    sources: [S.dps, S.dpsPdf, S.hpc, { label: "Bethesda-Chevy Chase Master Plan 1990 (PDF)", url: "https://montgomeryplanning.org/wp-content/uploads/2016/09/BethesdaChevyChaseMasterPlanComprehensiveAmendment1990ocr300.pdf" }, S.noaa, S.acs],
  },
  {
    slug: "takoma-park-md",
    name: "Takoma Park",
    description: "Roof replacement in Takoma Park, MD, including historic district homes. HAWP and city requirements explained. Free inspection, MHIC #164924.",
    intro: "Takoma Park has the oldest homes in the area and a large historic district. We'll help you understand what approvals your roof needs before work starts.",
    homes: {
      heading: "Takoma Park homes and their roofs",
      text: "The median Takoma Park home was built in 1954, and a quarter predate 1940, the oldest housing of any community we serve. Older homes can have spaced plank decking under the shingles. On a recent historic-district application, for example, a new roof required an OSB overlay on that decking to meet code. Expect an estimate that addresses the decking, not just the shingles.",
    },
    permits: {
      heading: "City, county and historic approvals",
      text: "Takoma Park's own guidance explains that construction projects can need a municipality letter from the City, a building permit from Montgomery County, a County Historic Area Work Permit (HAWP) if the home is in the historic district, and possibly City tree permits. In the historic district, an application is needed, but county preservation staff note that asphalt shingle and in-kind roof replacements can be approved administratively by staff rather than by a full commission hearing.",
    },
    weather: {
      heading: "Trees and storms in Takoma Park",
      text: "Takoma Park has one of the highest tree canopies around: 57.8% of the city's land in 2020. Beautiful, but overhanging limbs and leaf-clogged gutters are hard on roofs. NOAA recorded 70-knot winds on July 26, 2021 that blew trees into two houses on Piney Branch Road. Work near large trees can also trigger City tree-protection requirements.",
    },
    faqs: [
      { question: "Do I need a HAWP to replace my roof in Takoma Park?", answer: "If your home is in the Takoma Park historic district, yes, an application is needed. County preservation staff say asphalt shingle and in-kind roof replacements can be approved administratively by staff." },
      { question: "What is a municipality letter?", answer: "It's a letter from the City of Takoma Park that accompanies county permit applications for construction in the city. We'll tell you whether your project needs one." },
      { question: "Will my old plank decking need to be replaced?", answer: "Not necessarily replaced, but older spaced decking may need an overlay to meet current code. Your written estimate will spell that out." },
    ],
    sources: [
      { label: "City of Takoma Park: municipality letters for construction", url: "https://takomaparkmd.gov/398/Municipality-Letters-for-Construction-Re" },
      S.hpc,
      { label: "Montgomery Planning: 2026 Takoma Park roof replacement staff report (PDF)", url: "https://montgomeryplanning.org/wp-content/uploads/2026/04/I.F-6912-Westmoreland-Avenue-Takoma-Park-1153935.pdf" },
      { label: "Takoma Park tree canopy assessment 2009–2020 (PDF)", url: "https://documents.takomaparkmd.gov/government/public-works/Trees/Takoma-Park-Tree-Canopy-Assessment-2009-2020%20Final.pdf" },
      S.noaa, S.acs,
    ],
  },
  {
    slug: "laurel-md",
    name: "Laurel",
    description: "Roof repair and replacement in Laurel, MD, including townhouse roof sheeting and historic district homes. Free written estimate. MHIC #164924.",
    intro: "Laurel has its own permit office and its own historic district, plus a lot of townhouses with specific sheeting rules. We'll sort out what your roof needs and put it in writing.",
    homes: {
      heading: "Laurel homes and their roofs",
      text: "Laurel's median home was built in 1985, and about three in ten are townhouses. The city's history runs much deeper: it began as \"Laurel Factory\", was renamed in 1875, and a few mill houses survive at the west end of Main Street. That mix means a Laurel roof can be anything from a 19th-century cottage to a 2010s townhouse.",
    },
    permits: {
      heading: "City of Laurel permit rules",
      text: "The City of Laurel issues its own permits through the Department of the Fire Marshal and Permit Services. Its building code says roofing does not need a permit provided no construction is involved. Replacement roof sheeting with fire-retardant-treated (FRT) material does require a permit; the city's townhouse page says replacement sheeting must be fire-resistant treated. Inside the City of Laurel Historic District, roofing work needs Historic District Commission approval.",
    },
    weather: {
      heading: "Weather and Laurel roofs",
      text: "About 10% of Laurel lies in the Patuxent River floodplain, and NOAA recorded flash flooding in 2022 and 2025, including 3-foot-deep water on US 1. Heavy rain finds weak points in roofs and gutters too. Good drainage, sound flashing and clear gutters are the first line of defense.",
    },
    faqs: [
      { question: "Does my Laurel townhouse need a permit for new roof sheeting?", answer: "Yes. The City of Laurel requires a permit for fire-retardant-treated (FRT) sheeting replacement, and replacement sheeting must be fire-resistant treated. Shingles-only work with no construction does not need a permit." },
      { question: "My home is in the Laurel Historic District. What do I need?", answer: "Historic District Commission approval is required for roofing work in the district. We'll provide the material details for your application." },
      { question: "Is Laurel in Prince George's County?", answer: "Yes. The City of Laurel is in Prince George's County, but the city issues its own building permits." },
    ],
    sources: [
      { label: "City of Laurel: roof sheeting replacement (townhouses)", url: "https://www.cityoflaurel.org/256/Roof-Sheeting-Replacement-Townhouses-Onl" },
      { label: "City of Laurel: Chapter 18 building code ordinance", url: "https://www.cityoflaurel.org/DocumentCenter/View/2580/Ordinance_No_2025-Chapter-18-Building-Code-" },
      { label: "City of Laurel Historic District", url: "https://www.cityoflaurel.org/1537/City-of-Laurel-Historic-District" },
      { label: "City of Laurel: floodplain management", url: "https://www.cityoflaurel.org/225/Floodplain-Management" },
      S.noaa, S.acs,
    ],
  },
  {
    slug: "bowie-md",
    name: "Bowie",
    description: "Roof replacement and repair in Bowie, MD for Levitt-era and newer homes. County and city permits explained. Free written estimate. MHIC #164924.",
    intro: "Much of Bowie was built by Levitt and Sons between 1957 and 1964. From Tulip Grove and Somerset to Kenilworth and Heather Hills, we start every Bowie roof with a free inspection.",
    homes: {
      heading: "Bowie homes and their roofs",
      text: "Levitt's Belair development was built in seven sections: Meadowbrook, Tulip Grove, Somerset, Foxhill, Buckingham, Kenilworth and Heather Hills. Model homes included the Cape Cod, Colonial, Country Clubber, Manor House and Rancher. A third of Bowie's homes date from the 1960s, and 72% are detached. After six decades, earlier repairs and roof layers can sit under the top layer, so we inspect before quoting.",
    },
    permits: {
      heading: "Permits in Bowie",
      text: "Bowie has two permit layers. Prince George's County's Department of Permitting, Inspections and Enforcement (DPIE) handles building codes and lists \"Roof (New & Replaced)\" as a permit type. The City of Bowie requires its own permit for work that needs a county permit, to check compliance with city code and covenants. We confirm which permits apply to your roof before work starts.",
    },
    weather: {
      heading: "Storm history around Bowie",
      text: "On July 5, 2022, an EF1 tornado caused extensive tree damage in the Somerset subdivision just north of Bowie, according to NOAA. Hail has hit too: 1-inch hail at Bowie and 1.75-inch hail at Collington on July 1, 2021. If your roof is older, a storm is often what turns wear into a leak.",
    },
    faqs: [
      { question: "Do I need a permit to replace my roof in Bowie?", answer: "Bowie has both county (DPIE) and city permit requirements. DPIE lists roof replacement as a permit type, and the City of Bowie requires a permit wherever a county permit is needed. We confirm the requirements for your scope." },
      { question: "My house is an original Levitt home. Anything special?", answer: "These homes are now 60+ years old, so the decking, vents and any earlier layers matter. Our inspection covers them and the estimate spells out allowances." },
      { question: "Could the 2022 tornado have damaged my roof?", answer: "If you're near Somerset and haven't had the roof checked, a free inspection will tell you whether any storm damage remains." },
    ],
    sources: [
      S.dpie,
      { label: "City of Bowie: permits FAQ", url: "https://www.cityofbowie.org/faq.aspx?TID=28" },
      { label: "City of Bowie: history", url: "https://www.cityofbowie.org/2813/History" },
      { label: "Maryland Historical Trust: Belair at Bowie survey (PDF)", url: "https://apps.mht.maryland.gov/medusa/PDF/PrinceGeorges/PG;71B-18.pdf" },
      S.noaa, S.acs,
    ],
  },
];

export const verifiedTownPages: ContentPage[] = towns.map((t) => ({
  slug: t.slug,
  title: `Roofing & Exterior Services in ${t.name}, MD`,
  seoTitle: `Roof Repair & Replacement in ${t.name}, MD`,
  description: t.description,
  eyebrow: "Maryland service areas",
  intro: t.intro,
  kind: "location",
  verified: true,
  updated: "2026-10-14",
  sections: [t.homes, t.permits, t.weather, howWeWork(t.name)],
  faqs: t.faqs,
  sources: [...t.sources, S.mhic, S.contract],
}));
