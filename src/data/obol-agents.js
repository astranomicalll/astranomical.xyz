/**
 * New Eridu Defense Force — Obol Squad
 * Active field agent records.
 *
 * agent.no is the OBOL designation suffix and URL path parameter.
 * Images: set to null until enka.network IconRole IDs are confirmed.
 * To find IDs: check enka.network/ui/zzz/IconRole{n}.png for each character.
 */

export const agents = [
  {
    id: 'soldier-11',
    no: 1,
    held: false,
    state: 'Active',
    accent: '#FF6420',
    image: '/archive/obol/1.webp',
    name: 'Soldier 11',
    designation: 'OBOL-01',
    role: 'Lead Striker',
    element: 'Fire',
    specialty: 'Frontline Assault / Kinetic Strike',
    threat: 'CS-1',
    clearance: 'NDF-2',
    status: 'Active',
    bio: 'Real name withheld; designation assigned under the Obol Initiative. Operational classification suggests the eleventh successful iteration of an extended super-soldier programme; full programme history sealed above OBOL command access. Record shows zero mission aborts, zero deviant orders, zero field adaptations outside sanctioned protocol. Emotional regulation evaluated as absolute. Documents a single non-operational compulsion: an escalating tolerance for extreme capsaicin concentrations, pursued during downtime with the same dedication applied to combat. NEDF assessment: highest-priority asset for high-attrition engagements; irreplaceable on direct-contact missions requiring a single decisive outcome.',
    bioHtml: `Real name withheld; designation assigned under the <span class="redact">Obol Initiative</span>. Operational classification suggests the <span class="redact">eleventh successful iteration of an extended super-soldier programme</span>; full programme history sealed above OBOL command access. Record shows zero mission aborts, zero deviant orders, zero field adaptations outside sanctioned protocol. Emotional regulation evaluated as absolute. Documents a single non-operational compulsion: an escalating tolerance for extreme capsaicin concentrations, pursued during downtime with the same dedication applied to combat. NEDF assessment: highest-priority asset for high-attrition engagements; irreplaceable on direct-contact missions requiring <span class="redact">a single decisive outcome</span>.`,
    quote: 'Orders received. Proceeding.',
  },
  {
    id: 'trigger',
    no: 2,
    held: false,
    state: 'Active',
    accent: '#B8E8FF',
    image: '/archive/obol/2.webp',
    name: 'Trigger',
    designation: 'OBOL-02',
    role: 'Fire Support Specialist',
    element: 'Electric',
    specialty: 'Long-range Precision / Stun Operations',
    threat: 'CS-1',
    clearance: 'NDF-2',
    status: 'Active',
    bio: "Designation assigned by field commission; prior identity withheld. The squad's designated fire-support specialist, operating from elevated positions at extended range. Functions independently of the main line, integrating into squad engagements only at the moment of maximum effect. Electric discharge attacks disrupt enemy motor functions in addition to inflicting direct damage; Stun classification understates operational value. Known to withhold acknowledgements until a shot lands; communication efficiency assessed at above-unit median.",
    bioHtml: `Designation assigned by field commission; prior identity withheld. The squad's designated fire-support specialist, operating from elevated positions at <span class="redact">extended range</span>. Functions independently of the main line, integrating into squad engagements only at the <span class="redact">moment of maximum effect</span>. Electric discharge attacks disrupt enemy motor functions in addition to inflicting direct damage; Stun classification understates operational value. Known to withhold acknowledgements until a shot lands; communication efficiency assessed at <span class="redact">above-unit median</span>.`,
    quote: "I'll fire when I'm ready.",
  },
  {
    id: 'seed',
    no: 3,
    held: false,
    state: 'Active',
    accent: '#FFD840',
    image: '/archive/obol/3.webp',
    name: 'Seed',
    designation: 'OBOL-03',
    role: 'Heavy Assault Specialist',
    element: 'Electric',
    specialty: 'Mech-assisted Strike / Area Suppression',
    threat: 'CS-1',
    clearance: 'NDF-3',
    status: 'Active',
    bio: "Real name withheld. Classified as heavy-fire specialist; primary combat profile involves paired operations with autonomous mecha unit designated Seed Sr., operating on subordinate-directive protocol. The mecha unit functions as an independent fire platform but defers final targeting to the agent; combined output treated as a single field rating. Origin file restricted. Squad role: mobile artillery and shock engagement. Assessment: effective against high-durability targets; output peaks when coordinating with Stun-type assets.",
    bioHtml: `Real name withheld. Classified as heavy-fire specialist; primary combat profile involves paired operations with <span class="redact">autonomous mecha unit designated Seed Sr.</span>, operating on subordinate-directive protocol. The mecha unit functions as an independent fire platform but defers final targeting to the agent; combined output treated as a single field rating. Origin file <span class="redact">restricted</span>. Squad role: mobile artillery and shock engagement. Assessment: effective against high-durability targets; output peaks when coordinating with Stun-type assets.`,
    quote: 'Seed Sr., move.',
  },
  {
    id: 'orphie-magus',
    no: 4,
    held: false,
    state: 'Active',
    accent: '#FF9640',
    image: '/archive/obol/4.webp',
    name: 'Orphie & Magus',
    designation: 'OBOL-04',
    role: 'Field Captain (dual-entity)',
    element: 'Fire',
    specialty: 'Off-field Fire / Sustained Heat Output',
    threat: 'CS-1',
    clearance: 'NDF-1',
    status: 'Active',
    bio: "Current operator: Orphie. Integrated AI system: Magus (formerly OBOL Command Captain). Following a critical operational incident sealed under OBOL Internal Affairs, former Captain Magus was incapacitated and declared combat-unfit. Operational continuity was maintained via AI transfer to a custom weapons platform carried by Orphie. Formal command authority remains with Magus in advisory capacity; tactical execution is Orphie's. Arrangement reviewed three times; upheld on each. Field profile: Fire Attack with sustained off-field damage designated \"Bottled Heat.\" Assessment: unconventional command structure; combat effectiveness undiminished.",
    bioHtml: `Current operator: Orphie. Integrated AI system: Magus (formerly OBOL Command Captain). Following a critical operational incident <span class="redact">sealed under OBOL Internal Affairs</span>, former Captain Magus was incapacitated and <span class="redact">declared combat-unfit</span>. Operational continuity was maintained via <span class="redact">AI transfer to a custom weapons platform</span> carried by Orphie. Formal command authority remains with Magus in advisory capacity; tactical execution is Orphie's. Arrangement reviewed three times; upheld on each. Field profile: Fire Attack with sustained off-field damage designated "Bottled Heat." Assessment: unconventional command structure; combat effectiveness undiminished.`,
    quote: 'Magus says proceed. I agree.',
  },
];

const brief = (m) => (m ? { no: m.no, name: m.name, designation: m.designation } : null);

export const roster = agents.map((m, i, all) => ({
  ...m,
  prev: brief(all[i - 1]),
  next: brief(all[i + 1]),
}));

export const agentByNo = (no) => roster.find((a) => String(a.no) === String(no));
