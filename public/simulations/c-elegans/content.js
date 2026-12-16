/* ============================================================================
   content.js — SINGLE SOURCE OF TRUTH for all structured facts on the page
   ============================================================================
   An Elegant Mind · interactive C. elegans resource
   https://  (local file: open c-elegans-explorer.html next to this file)

   WHO EDITS THIS FILE
   -------------------
   Maintainers who need to correct facts, add quiz questions, extend the
   timeline, or update the 3D anatomy descriptions. You do NOT need to touch
   c-elegans-explorer.html (layout/narrative) or anatomy-explorer.js (rendering
   engine) for content changes.

   HOW THE PAGE USES THIS FILE
   ---------------------------
   c-elegans-explorer.html loads this file first (<script src="content.js"> in
   <head>). Every renderer on the page reads from window.WORM_CONTENT:
     · anatomy section ....... WORM_CONTENT.anatomy.parts
     · neuron name-cards ..... WORM_CONTENT.neuronChips
     · discovery timeline .... WORM_CONTENT.timeline
     · quiz .................. WORM_CONTENT.quiz
     · life-cycle explorer ... WORM_CONTENT.lifecycle
     · tap-simulator notes ... WORM_CONTENT.sim.notes
   The footer displays meta.version and meta.lastReviewed — please bump them
   whenever you change factual content.

   CONVENTIONS
   -----------
   · Strings may contain simple HTML (<i>, <b>, <em> &thinsp;). Long-form prose
     (the section narratives) lives in the HTML, not here.
   · Gene names are wrapped in <i>...</i> per biology convention.
   · Every factual block ends with refs: short source citations that should
     match the visible References section (#refs) of the page.
   · A validation pass runs at the bottom of this file and prints console
     warnings if a required field is missing or malformed. Open DevTools
     (F12 → Console) after editing to check your work.

   ============================================================================ */

window.WORM_CONTENT = {

  /* ------------------------------------------------------------------------
     META — version stamp shown in the page footer
     ------------------------------------------------------------------------ */
  meta: {
    version: '2.0.2',
    lastReviewed: '2026-12-12',
    source: 'Compiled from the briefing document "Caenorhabditis elegans" and the literature listed in the page References section.',
    changelog: [
      { date: '2026-12-12', note: 'v2.0.2: narration now plays in-page (instant stop); nav button morphs 🔊→⏹ while speaking; anatomy dossiers narrate automatically when opened.' },
      { date: '2026-12-12', note: 'v2.0.1: narration behaviour aligned with the vox integration brief (polite queueing, duplicate-skip, silence on page exit/reset).' },
      { date: '2026-12-12', note: 'v2: added interactive 3D anatomy atlas; all structured content moved into this file; voice narration added.' },
      { date: '2026-12-11', note: 'v1: initial release (content embedded in HTML).' }
    ]
  },

  /* ------------------------------------------------------------------------
     ANATOMY PARTS — drives the 3D explorer (#anatomy)
     ------------------------------------------------------------------------
     One entry per clickable part of the 3D worm.

     Fields
       id ....... must match a geometry builder in anatomy-explorer.js
                  (see the BUILDERS table there). 12 ids currently supported:
                  head, amphids, nervering, pharynx, cuticle, muscle, gut,
                  gonad, vulva, vnc, touchcells, tail
       name ..... display name (tooltip + dossier title)
       short .... one-line description shown in the hover tooltip
       tagline .. italic strap-line at the top of the dossier
       overview . 1–2 paragraph explanation (may use <i> for genes)
       facts .... bulleted "key facts" (numbers wherever possible)
       genes .... gene names rendered as italic chips
       links .... in-page anchors, e.g. { label:'Connectome', hash:'#connectome' }
       refs ..... short citations; keep in sync with the #refs section
       view ..... 'surface' (clickable on the outside) or 'xray' (internal —
                  shown when X-ray mode is on)
       color .... hex colour used for the 3D mesh AND the parts list dot
     ------------------------------------------------------------------------ */
  anatomy: {
    parts: [
      {
        id: 'head', view: 'surface', color: '#5fe3a8',
        name: 'Head & lips',
        short: 'Six lips around the mouth, crowded with sense organs',
        tagline: 'The business end: sensing, feeding and integration in half a millimetre',
        overview: 'The head carries the mouth, the pharyngeal opening and the paired amphid sensilla, and houses the <b>nerve ring</b> immediately behind — the integrative hub where processes of most of the 302 neurons meet. Despite lacking a vertebrate-style brain, this tiny region performs chemical detection, multisensory integration and decision-making.',
        facts: [
          'Six symmetric lips surround the mouth',
          'Amphid pores open on the lateral lips',
          'The nerve ring encircles the pharynx just posterior to the lips'
        ],
        genes: [],
        links: [{ label: 'The connectome', hash: '#connectome' }],
        refs: ['White et al., 1986', 'Briefing document §2']
      },
      {
        id: 'amphids', view: 'xray', color: '#ff9ecb',
        name: 'Amphid sensilla',
        short: 'The nose: paired chemosensory organs in the lips',
        tagline: 'Paired chemical nostrils — where olfactory memories are written',
        overview: 'Each amphid is a bundle of sensory dendrites behind a pore in the lateral lip. Worms detect attractive odours such as benzaldehyde and diacetyl, salt concentration (ASE neurons), and threats such as high osmolarity or bitter cues (ASH). Olfactory conditioning — pairing an odour with starvation — rewrites the valence of these cues, producing aversive memory.',
        facts: [
          'Paired left–right organs; several sensory neuron classes terminate in each (ASH, ASE, AWC…)',
          'Detect odours, salt and noxious chemicals while the worm is blind',
          'The synapses of the tap-withdrawal circuit are glutamatergic (see touch neurons)'
        ],
        genes: ['odr-10'],
        links: [{ label: 'Learning & memory', hash: '#learning' }],
        refs: ['Briefing document §3B (Bargmann; Mori)']
      },
      {
        id: 'nervering', view: 'xray', color: '#6fe0ff',
        name: 'Nerve ring',
        short: 'The central hub where most of the 302 neurons connect',
        tagline: 'Not a brain — but the closest thing a worm has to one',
        overview: 'A circumpharyngeal neuropil: <em>C. elegans</em> has no anatomically distinct vertebrate-style brain, but this dense bundle of processes acts as the central integrative hub. Sensory input converges here onto command interneurons that decide to crawl forward, reverse, or turn. Every neuron is named and every synapse mapped.',
        facts: [
          'Processes of the majority of the 302 neurons pass through it',
          'Supported by glia — 56 glial cells in total',
          'Complete synaptic map published in 1986 (White, Southgate, Thomson & Brenner)'
        ],
        genes: [],
        links: [{ label: 'The connectome', hash: '#connectome' }, { label: 'Learning & memory', hash: '#learning' }],
        refs: ['White et al., 1986']
      },
      {
        id: 'pharynx', view: 'xray', color: '#ffc65c',
        name: 'Pharynx',
        short: 'The muscular food pump — a worm within the worm',
        tagline: 'A self-contained pumping organ with a nervous system of its own',
        overview: 'A muscular tube that sucks, grinds and filters bacteria, with a bulged metacorpus and a terminal grinding bulb. It has its own nervous system of 20 neurons that keeps functioning semi-independently — a "worm within the worm" that made it a favourite of developmental biologists from Brenner onward.',
        facts: [
          '20 pharyngeal neurons — a semi-autonomous nervous system',
          'Two muscular bulbs; the terminal bulb grinds bacteria',
          'First organ to differentiate in the embryo'
        ],
        genes: ['myo-2'],
        links: [{ label: 'Meet the worm', hash: '#meet' }],
        refs: ['Brenner, 1974']
      },
      {
        id: 'cuticle', view: 'surface', color: '#3fbf84',
        name: 'Cuticle & hypodermis',
        short: 'Transparent collagen skin — the reason a whole animal can be watched cell by cell',
        tagline: "Biology's clearest window",
        overview: 'A collagen-rich extracellular coat secreted by the hypodermis (the skin tissue). It is moulted four times across the larval stages, and it is optically transparent — which is why fluorescent proteins and calcium indicators can be watched inside a living, behaving animal. The hypodermis beneath it is also a signalling tissue: during ageing it sends signals that influence neuronal decline (the gut–body–brain axis).',
        facts: [
          'Moulted four times: L1 → L2 → L3 → L4 → adult',
          'Transparent through the entire life cycle',
          'Underlies GFP imaging and whole-animal calcium imaging',
          'Hypodermis participates in gut–body–brain ageing signals'
        ],
        genes: [],
        links: [{ label: 'Why transparency matters', hash: '#why' }, { label: 'Gut–body–brain axis', hash: '#life' }],
        refs: ['Briefing document §1 (optical transparency)', 'Chalfie et al., 1994']
      },
      {
        id: 'muscle', view: 'xray', color: '#5fd4ff',
        name: 'Body-wall muscle',
        short: '95 muscle cells in four bands that bend the body into a sine wave',
        tagline: 'The engine of the sinusoidal crawl',
        overview: 'Ninety-five body-wall muscle cells run in four longitudinal bands just beneath the skin. Alternating dorsal–ventral contraction propagates the sinusoidal wave of locomotion. The muscles receive input at neuromuscular junctions — around 2,000 of which were mapped in the original connectome.',
        facts: [
          '95 body-wall muscle cells in the hermaphrodite',
          '~2,000 neuromuscular junctions mapped by White et al. (1986)',
          'Sinusoidal locomotion from alternating dorsal–ventral contraction'
        ],
        genes: ['unc-54'],
        links: [{ label: 'The connectome', hash: '#connectome' }],
        refs: ['White et al., 1986']
      },
      {
        id: 'gut', view: 'xray', color: '#e0b36a',
        name: 'Gut (intestine)',
        short: '20 cells that digest food — and signal back to the brain',
        tagline: 'Digestive tube, endocrine organ, microbiome laboratory',
        overview: 'A simple epithelial tube of 20 cells. Beyond digestion, the gut is an endocrine organ: in ageing worms, gut-to-neuron signals (alongside those from hypodermis and germline) modulate memory decline — the frontier called the gut–body–brain axis. Because worms can be fed strictly defined single-species bacterial diets, gut–behaviour pharmacology is exquisitely controllable.',
        facts: [
          '20 intestinal cells',
          'Endocrine signals from gut tissue influence neuronal ageing',
          'Defined bacterial diets let researchers test exact metabolites'
        ],
        genes: [],
        links: [{ label: 'Gut–body–brain axis', hash: '#life' }, { label: 'Microbiome frontier', hash: '#future' }],
        refs: ['Briefing document §3 (future directions)', 'Zhou & Murphy, 2025']
      },
      {
        id: 'gonad', view: 'xray', color: '#b8a1ff',
        name: 'Gonad',
        short: 'Bi-lobed self-fertilisation factory — ~300 offspring per worm',
        tagline: 'Two reflexed arms, one self-fertilising production line',
        overview: 'Two reflexed tubes of germline nuclei and sheath cells. The hermaphrodite makes sperm first, then oocytes; self-fertilisation yields ~300 genetically near-identical offspring. Rare X-chromosome nondisjunction produces males (~0.1%) — which is what makes classical genetic crosses possible.',
        facts: [
          '~300 self-fertilised progeny per hermaphrodite',
          'Fertilisation occurs in the spermatheca; eggs are laid through the vulva',
          'Rare males (~0.1%) enable genetic crosses'
        ],
        genes: [],
        links: [{ label: 'Life cycle', hash: '#life' }],
        refs: ['Briefing document §1', 'Sulston et al., 1983']
      },
      {
        id: 'vulva', view: 'xray', color: '#ff8fd0',
        name: 'Vulva',
        short: "Developmental biology's most famous induction story",
        tagline: 'One cell tells its neighbours what to become',
        overview: 'The ventral midline opening through which ~300 eggs are laid. It is built from descendants of six vulval precursor cells after induction by a single anchor cell secreting an EGF-like signal (LIN-3) received through the LET-23 receptor — the textbook example of one cell instructing its neighbours, worked out cell by cell thanks to the invariant lineage.',
        facts: [
          'Induced from vulval precursor cells by a single anchor cell',
          'Canonical EGF/RAS/MAPK induction cassette — conserved in humans',
          'Egg-laying itself is a studied neuromodulatory behaviour'
        ],
        genes: ['lin-3', 'let-23'],
        links: [{ label: 'Developmental determinism', hash: '#why' }],
        refs: ['Sulston et al., 1983', 'Horvitz et al., 2025']
      },
      {
        id: 'vnc', view: 'xray', color: '#49e0c8',
        name: 'Ventral nerve cord',
        short: "The worm's spinal-cord analogue",
        tagline: 'A chain of motor neurons driving the crawl',
        overview: 'A chain of motor neurons along the ventral midline drives the body-wall muscles. Command interneurons such as AVA (reverse) and AVB (forward) set direction and speed. The connectome maps their output in detail — roughly 2,000 neuromuscular junctions.',
        facts: [
          'Motor neuron classes include A-, B- and D-types',
          'AVA drives reversals — the same circuit that habituates to tap',
          '~2,000 neuromuscular junctions mapped in the connectome'
        ],
        genes: [],
        links: [{ label: 'The connectome', hash: '#connectome' }, { label: 'Tap simulator', hash: '#learning' }],
        refs: ['White et al., 1986']
      },
      {
        id: 'touchcells', view: 'xray', color: '#f2fff8',
        name: 'Gentle-touch neurons',
        short: 'Six mechanosensors — ALM, AVM, PLM, PVM — the stars of the tap experiment',
        tagline: 'Six cells you can name, find, and ablate with a laser',
        overview: 'Six mechanoreceptor neurons detect light touch anywhere on the body. Tap the plate and they trigger a reversal via glutamatergic synapses onto command interneurons (<i>eat-4</i> → <i>glr-1</i>). Repeated taps habituate the response; spaced training builds a memory lasting over 24 hours that requires CREB (<i>crh-1</i>) and new protein synthesis.',
        facts: [
          'Six neurons: ALML/R, AVM, PVM, PLML/R',
          'Individually laser-ablatable — single-cell causal tests',
          'Required for the tap-withdrawal habituation paradigm'
        ],
        genes: ['mec-4', 'eat-4', 'glr-1', 'crh-1'],
        links: [{ label: 'Run the tap simulator', hash: '#learning' }],
        refs: ['Rankin et al., 1990', 'Ardiel & Rankin, 2010']
      },
      {
        id: 'tail', view: 'surface', color: '#2f8f63',
        name: 'Tail & spike',
        short: 'Posterior sensory and motor zone',
        tagline: 'Where the body ends and the senses continue',
        overview: 'The tapering tail carries the phasmid sensilla (posterior sense organs), the cell bodies of the PLM gentle-touch neurons, and motor neurons that power the backward-propagating waves of the sinusoidal gait. In males the tail is remodelled into mating structures — one reason occasional males matter for genetics.',
        facts: [
          'Phasmid sensilla: posterior chemosensory organs',
          'PLM gentle-touch neuron cell bodies sit along the posterior body',
          'Male tails specialise for mating'
        ],
        genes: [],
        links: [{ label: 'Gentle-touch neurons', hash: '#anatomy' }],
        refs: ['White et al., 1986']
      }
    ]
  },

  /* ------------------------------------------------------------------------
     NEURON NAME-CARDS — hover cards in the connectome section (#connectome)
     ------------------------------------------------------------------------
     Fields: name (the neuron name, rendered in mono), role (small caption),
     title (tooltip text shown on hover).
     ------------------------------------------------------------------------ */
  neuronChips: [
    {
      name: 'ASHR',
      role: 'sensory · nociception & osmotic avoidance',
      title: 'Sensory neuron (amphid, right). Detects repellents and osmotic strength; mediates avoidance behaviour.'
    },
    {
      name: 'ASEL',
      role: 'sensory · salt taste (asymmetric)',
      title: 'Sensory neuron (amphid). Salt/taste sensing with left–right asymmetric function (ASEL vs ASER).'
    },
    {
      name: 'AIY',
      role: 'interneuron · odour attraction, thermotaxis',
      title: 'Interneuron downstream of the olfactory neuron AWC; involved in attraction to odours and in thermotaxis.'
    },
    {
      name: 'AVAL',
      role: 'command interneuron · reversal',
      title: 'Command interneuron: drives backward locomotion. Synaptically coupled to motor neurons and to the mechanosensory circuit that habituates to tap.'
    },
    {
      name: 'PLMR',
      role: 'mechanosensory · gentle touch',
      title: 'Posterior Lateral Microtubule: a gentle-touch mechanosensory neuron in the posterior body. One of six touch cells (ALML/R, AVM, PVM, PLML/R).'
    },
    {
      name: 'RIM',
      role: 'modulatory · dopamine, state switching',
      title: 'Ring interneuron, dopaminergic; modulates locomotor state — part of the circuitry behind roaming/dwelling decisions.'
    }
  ],

  /* ------------------------------------------------------------------------
     TIMELINE — the discovery timeline (#timeline)
     ------------------------------------------------------------------------
     Fields: y (year, sorted ascending by the array order), t (title),
     nobel (true renders the gold NOBEL tag and gold node), b (body HTML).
     ------------------------------------------------------------------------ */
  timeline: [
    {
      y: 1963, t: 'Brenner\u2019s bet', nobel: false,
      b: 'Sydney Brenner, working at the MRC Laboratory of Molecular Biology in Cambridge, proposes a "new approach to neurobiology" built on a small, transparent, fast-breeding soil nematode. The plan: identify every cell, trace every connection. Colleagues think it is absurd. He finds the strain in a compost heap (via a 1953 bait sample kept in the freezer) and gets to work.'
    },
    {
      y: 1974, t: 'The founding paper', nobel: false,
      b: 'Brenner publishes "The genetics of <i>Caenorhabditis elegans</i>" (<i>Genetics</i> 77:71\u201394): mutagenesis methods, hundreds of visible and behavioural mutants, and the linkage map that turns the worm into a genetic organism. Almost everything in this guide starts here.'
    },
    {
      y: 1983, t: 'The complete cell lineage', nobel: false,
      b: 'John Sulston and colleagues publish the complete embryonic cell lineage — every division from the one-cell zygote to all 959 cells of the adult, including the stereotyped pattern of programmed cell deaths. A feat of patience (and movies of living embryos) that remains unique in biology.'
    },
    {
      y: 1986, t: 'The first connectome', nobel: false,
      b: 'White, Southgate, Thomson & Brenner reconstruct the entire nervous system wiring diagram from serial-section electron microscopy: 302 neurons, ~5,000 chemical synapses, ~2,000 neuromuscular junctions, ~700 gap junctions (<i>Phil. Trans. R. Soc. B</i> 314:1\u2013340). Decades pass before anyone can repeat this in anything bigger.'
    },
    {
      y: 1994, t: 'GFP lights up a living worm', nobel: false,
      b: 'Martin Chalfie\u2019s lab expresses green fluorescent protein in <i>C. elegans</i> — the first in vivo demonstration of GFP (<i>Science</i> 263:802). Transparent worms become glowing maps of gene expression; whole-brain calcium imaging eventually follows. Chemistry Nobel in 2008.'
    },
    {
      y: 1998, t: 'First multicellular genome + RNAi', nobel: false,
      b: 'A double blow: the <em>C. elegans</em> Sequencing Consortium publishes the first complete genome of a multicellular organism (<i>Science</i> 282:2012), and Fire & Mello discover RNA interference in the worm (<i>Nature</i> 391:806). One year, two revolutions.'
    },
    {
      y: 2002, t: 'Nobel Prize — Physiology or Medicine', nobel: true,
      b: 'Sydney Brenner, H. Robert Horvitz and John Sulston, for the genetic regulation of organ development and programmed cell death. The apoptosis pathway they dissected (<i>ced-3, ced-4, ced-9</i>) maps directly onto human biology: CED-9\u2019s homologue is BCL-2, and drugs built on that axis now treat cancer.'
    },
    {
      y: 2006, t: 'Nobel Prize — Physiology or Medicine', nobel: true,
      b: 'Andrew Fire and Craig Mello, for RNA interference. Discovered in the worm, conserved across eukaryotes, and now the basis of an approved therapeutic modality (siRNA drugs).'
    },
    {
      y: 2008, t: 'Nobel Prize — Chemistry', nobel: true,
      b: 'Martin Chalfie (with Shimomura and Tsien), for green fluorescent protein — first demonstrated in vivo in <i>C. elegans</i>. GFP and its descendants became biology\u2019s most widely used molecular flashlight.'
    },
    {
      y: 2023, t: 'The "wireless" connectome & neural signal atlas', nobel: false,
      b: 'Two landmark studies: Ripoll-S\u00e1nchez et al. map the complete neuropeptidergic connectome — a second, "wireless" signalling network invisible to electron microscopy — and Randi, Sharma, Dvali & Leifer publish the neural signal propagation atlas (<i>Nature</i> 623:406). Structure alone, it turns out, still doesn\u2019t predict function.'
    },
    {
      y: 2024, t: 'The blueprint scales up', nobel: false,
      b: 'The complete <em>Drosophila</em> connectome is published — the analytic framework pioneered in the worm, scaled to ~140,000 neurons. Meanwhile worm labs (Horvitz, Murphy, Leifer, Flavell and many others) push on: single-neuron expression atlases (CeNGEN), cell-surface interaction blueprints, and biophysically accurate "digital twin" simulations.'
    }
  ],

  /* ------------------------------------------------------------------------
     QUIZ — ten exam-level questions (#quiz)
     ------------------------------------------------------------------------
     Fields: q (question), o (options array; first item renders as "A."),
     a (index of the correct option), e (explanation shown after answering).
     ------------------------------------------------------------------------ */
  quiz: [
    {
      q: 'The adult hermaphrodite has exactly how many somatic cells?',
      o: ['302', '959', '1,031', 'Exactly 1,000 — with a little natural variation'], a: 1,
      e: '959 somatic cells, every one traceable through Sulston\u2019s lineage map. 302 of these are neurons; 1,031 is the male count. There is essentially no individual-to-individual variation.'
    },
    {
      q: 'The 1986 connectome (White et al.) mapped roughly how many chemical synapses?',
      o: ['~500', '~5,000', '~50,000', '~500,000'], a: 1,
      e: 'About 5,000 chemical synapses, plus ~2,000 neuromuscular junctions and ~700 gap junctions — the complete wiring diagram of all 302 neurons.'
    },
    {
      q: 'The human homologue of the worm apoptosis gene ced-9 — whose discovery pointed directly at cancer drugs like venetoclax — is:',
      o: ['p53', 'BCL-2', 'BRCA1', 'RAS'], a: 1,
      e: 'CED-9 is the worm orthologue of BCL-2. Dissecting apoptosis in the worm (Brenner, Horvitz, Sulston; 2002 Nobel) reshaped how we understand neurodegeneration and produced targeted oncology drugs.'
    },
    {
      q: 'Mutations in daf-2 extend lifespan and preserve memory. daf-2 encodes a receptor in which pathway?',
      o: ['mTOR', 'Wnt', 'Insulin/IGF-1', 'Notch'], a: 2,
      e: 'daf-2 is the insulin/IGF-1 receptor; reduced signalling activates daf-16/FOXO. The same pathway regulates ageing and cognitive resilience in mice and correlates with exceptional human longevity.'
    },
    {
      q: 'Which transcription factor is required for long-term associative memory in the worm — and for long-term potentiation in the mammalian hippocampus?',
      o: ['CREB (crh-1)', 'FOXO (daf-16)', 'Hox (mab-5)', 'p53 (cep-1)'], a: 0,
      e: 'CREB, the cAMP-response-element-binding protein (worm gene crh-1). Alongside AMPA/NMDA-type receptors (glr-1, nmr-1) and NCAM, it is part of a deeply conserved memory toolkit.'
    },
    {
      q: 'In Rankin\u2019s tap-withdrawal paradigm, habituation memory lasting more than 24 hours requires:',
      o: ['Massed training (0.5 s intervals)', 'Spaced training with wide intervals', 'Electric shock reinforcement', 'Food reward pairing'], a: 1,
      e: 'Only spaced training builds long-term habituation, and it requires new transcription and protein synthesis (CREB-dependent). Massed training produces deep but short-lived habituation — the same spacing effect that governs your own revision.'
    },
    {
      q: 'The 2023 "wireless" connectome revealed what?',
      o: ['Quantum tunnelling between neurons', 'A neuropeptidergic signalling network invisible to electron microscopy', 'That the 1986 wiring diagram contained systematic errors', 'Radio-frequency coordination between worms'], a: 1,
      e: 'Ripoll-S\u00e1nchez et al. mapped long-range neuropeptide signalling that dynamically reconfigures circuit function — invisible in the anatomical EM connectome, and a principle now recognised in mammalian brains too.'
    },
    {
      q: 'Some pathogen-avoidance memories (e.g. against Pseudomonas aeruginosa) are inherited across generations. How?',
      o: ['Via genomic DNA mutations', 'Via small RNAs passed to offspring', 'Via antibody transfer', 'Via learned behaviour copied from mothers'], a: 1,
      e: 'Transgenerational inheritance of pathogen avoidance is carried by small RNAs — a mechanism studied extensively in Coleen Murphy\u2019s lab — persisting over several generations without DNA sequence change.'
    },
    {
      q: 'Which of the following is a genuine caveat when extrapolating worm neural circuits to mammals?',
      o: ['Worm neurons lack neurotransmitters', 'Worm signalling is mostly electrical, not chemical', 'Worm neurons mainly use graded potentials, and heavy neuromodulation is invisible in the wiring diagram', 'Worm neurons fire faster than mammalian ones'], a: 2,
      e: 'Worm neurons largely signal via graded potentials rather than all-or-none action potentials, lack myelin, and depend on "wireless" neuropeptide/monoamine signalling. Genes and molecules translate well; macro-circuit architecture does not.'
    },
    {
      q: 'GFP was first demonstrated in vivo in C. elegans by:',
      o: ['Martin Chalfie', 'Roger Tsien', 'Sydney Brenner', 'Catharine Rankin'], a: 0,
      e: 'Martin Chalfie\u2019s lab (1994) expressed GFP in transparent worms — the first in vivo use, rewarded with the 2008 Nobel Prize in Chemistry (shared with Shimomura and Tsien).'
    }
  ],

  /* ------------------------------------------------------------------------
     LIFECYCLE — the life-cycle explorer (#life)
     ------------------------------------------------------------------------
     stages .... [day, description] sorted ascending; the last stage whose day
                 is ≤ the slider value is displayed.
     milestones [day, label] — ticked off as the slider passes each day.
     daf2Note .. extra list item appended when the daf-2 overlay is checked.
     ------------------------------------------------------------------------ */
  lifecycle: {
    stages: [
      [0.0, 'Embryo — the invariant Sulston lineage is unfolding, cell by named cell'],
      [0.5, 'L1 larva — hatches and starts hunting bacteria'],
      [1.0, 'L2 larva'],
      [1.45, 'L3 larva'],
      [1.9, 'L4 larva — the self-fertilising gonad is maturing'],
      [2.4, 'Young adult — learning and memory at their peak'],
      [3.5, 'Gravid adult — laying ~300 self-fertilised offspring'],
      [8.0, 'Ageing adult — associative memory now measurably impaired; movement still normal'],
      [14.0, 'Late adult — survivorship falling steeply; median lifespan ~2.5–3 weeks (wild type)']
    ],
    milestones: [
      [0.5, 'Hatches as a first-stage larva (L1)'],
      [2.4, 'Fourth moult — reproductively mature adult'],
      [3.0, 'First self-fertilised offspring; associative learning at its peak'],
      [5.5, 'Associative memory begins its measurable decline'],
      [8.0, 'Memory down to roughly half of peak — while locomotion stays normal'],
      [14.0, 'Cohort survival begins to drop steeply (wild type)'],
      [17.5, 'Median lifespan of the wild-type population (~2.5–3 weeks total)'],
      [20.0, 'A few long-lived survivors remain']
    ],
    daf2Note: '<li style="color:#b8a1ff">🧬 <i>daf-2</i> overlay: median lifespan roughly doubles and memory tracks well above wild type — the dashed curves extend beyond day 20.</li>'
  },

  /* ------------------------------------------------------------------------
     VOICE — narration scripts (spoken by voice.js)
     ------------------------------------------------------------------------
     sections ... one narration script per section, keyed by section id. The
                  🔊 Listen chip under each section heading speaks its script.
     preset ..... which vox daemon preset plays it (see the daemon's
                  config.json — "narrator" is Kokoro, voice af_heart).
     enabled .... master switch; the user's 🔊 nav toggle overrides (and is
                  persisted in localStorage).
     Anatomy dossiers narrate themselves from their part data (no per-part
     script needed); the tap-simulator verdict and the quiz score also speak.
     voice.js falls back to the browser's built-in speechSynthesis when the
     vox daemon is not reachable, so narration works offline too.
     ------------------------------------------------------------------------ */
  voice: {
    enabled: true,
    preset: 'narrator',
    sections: {
      meet: 'Meet Caenorhabditis elegans: a free-living soil roundworm about one millimetre long. It is probably the most precisely understood animal on Earth. Every one of its 959 cells has been counted, named, and traced back to the fertilised egg.',
      why: 'Why a worm? Sydney Brenner chose it in the nineteen sixties for four reasons. An invariant body of exactly 959 cells. A fully transparent body. A three day life cycle with easy genetics. And a genome in which forty to fifty percent of genes have human counterparts.',
      anatomy: 'Take a turn around the animal itself. Drag to rotate the model and hover to identify any structure. Click a part for its dossier, and switch on X ray mode to see the pharynx, gut, gonad and nerve ring inside the transparent body.',
      connectome: 'In 1986, White, Southgate, Thomson and Brenner published the first complete connectome. Three hundred and two neurons. About five thousand chemical synapses. Two thousand neuromuscular junctions. Seven hundred gap junctions. Every connection mapped.',
      learning: 'The elegant mind. A worm can learn. Tap its plate and it reverses. Repeat the tap, and it learns to ignore it. With spaced training, that memory lasts more than a day, and it depends on the same C R E B machinery as your own long-term memory.',
      life: 'Three days to adulthood, about three weeks to goodbye. Self fertilisation yields around three hundred offspring. Associative memory peaks in early adulthood, then declines within the first week, long before the animal stops moving.',
      debate: 'How far can worm results be trusted? Trust the genes and biochemical pathways; they transfer reliably to mammals. Be cautious about macro circuit anatomy. There is no cortex, no myelin, and much of the signalling is invisible to the wiring diagram.',
      timeline: 'Six decades of the worm project, from Brenner\u2019s proposal in nineteen sixty-three, to the complete fruit fly connectome in twenty twenty-four, with three Nobel Prizes along the way.',
      future: 'Where next? A biophysically accurate digital twin. Cognitive ageing and the gut, body and brain axis. High throughput drug screening in transgenic worms. And microbiome science with perfectly defined bacterial diets.',
      quiz: 'Time to test yourself. Ten questions at exam level, drawn from the material above. An explanation follows every answer.',
      refs: 'Full references and further reading, plus teaching notes and guidance for maintainers.'
    }
  },

  /* ------------------------------------------------------------------------
     SIM — mechanism notes under the tap-habituation simulator (#learning)
     ------------------------------------------------------------------------
     notes[]: { title, color (CSS colour), html (card body) }
     The model parameters (decay rates, memory half-lives per protocol) live in
     the simulator script inside the HTML — they are teaching simplifications,
     documented in DEVELOPERS.md.
     ------------------------------------------------------------------------ */
  sim: {
    notes: [
      {
        title: 'Short-term habituation',
        color: 'var(--cyan)',
        html: 'Response probability falls as the mechanosensory terminals (<b>PLM/AVM</b> touch neurons) release progressively less glutamate onto command interneurons (<b>AVA/AVD</b>). Crucially, the <i>amount</i> learned depends on the interval between taps: short-term habituation (via <i>eat-4</i>, the vesicular glutamate transporter; <i>glr-1</i>, an AMPA-type receptor) decays within minutes to hours.'
      },
      {
        title: 'Long-term memory needs spaced training',
        color: 'var(--amber)',
        html: 'Only spaced training (wide intervals) produces memory lasting &gt;24&thinsp;h, and it requires new <b>transcription and protein synthesis</b> — including the CREB orthologue <i>crh-1</i>. The gaps between trials give the cell time to synthesise the proteins that consolidate memory; massed training never gets there. The same rule governs your own revision schedule.'
      }
    ]
  }

};

/* ============================================================================
   VALIDATION — runs at load; check the browser console after editing.
   Prints [content.js] warnings for anything malformed. No errors are fatal:
   renderers fail softly, but you should fix warnings before publishing.
   ============================================================================ */
(function () {
  const C = window.WORM_CONTENT;
  const warn = (m) => console.warn('[content.js] ' + m);
  const need = (obj, field, label) => {
    if (obj == null || obj[field] === undefined || obj[field] === null || obj[field] === '') {
      warn(label + ': missing field "' + field + '"');
      return false;
    }
    return true;
  };
  try {
    if (!C) { warn('window.WORM_CONTENT is not defined'); return; }
    need(C.meta, 'version', 'meta'); need(C.meta, 'lastReviewed', 'meta');

    if (!Array.isArray(C.anatomy.parts) || !C.anatomy.parts.length) {
      warn('anatomy.parts must be a non-empty array');
    } else {
      const ids = new Set();
      const ANATOMY_GEOMETRY_IDS = ['head','amphids','nervering','pharynx','cuticle','muscle','gut','gonad','vulva','vnc','touchcells','tail'];
      C.anatomy.parts.forEach((p, i) => {
        const label = 'anatomy.parts[' + i + '] (' + (p && p.id) + ')';
        ['id','name','short','tagline','overview','color','view'].forEach(f => need(p, f, label));
        if (p && p.id) {
          if (ids.has(p.id)) warn(label + ': duplicate id');
          ids.add(p.id);
          if (!ANATOMY_GEOMETRY_IDS.includes(p.id)) warn(label + ': no 3D geometry exists for this id — add a builder in anatomy-explorer.js');
          if (p.view !== 'surface' && p.view !== 'xray') warn(label + ': view must be "surface" or "xray"');
        }
        if (!/^#[0-9a-fA-F]{6}$/.test(p && p.color || '')) warn(label + ': color must be a hex value like #3fbf84');
      });
    }

    if (!Array.isArray(C.neuronChips) || !C.neuronChips.length) warn('neuronChips must be a non-empty array');
    else C.neuronChips.forEach((c, i) => ['name','role','title'].forEach(f => need(c, f, 'neuronChips[' + i + ']')));

    if (!Array.isArray(C.timeline) || !C.timeline.length) warn('timeline must be a non-empty array');
    else C.timeline.forEach((e, i) => {
      ['y','t','b'].forEach(f => need(e, f, 'timeline[' + i + ']'));
      if (e && typeof e.nobel === 'undefined') warn('timeline[' + i + ']: nobel not set (use true/false)');
    });

    if (!Array.isArray(C.quiz) || !C.quiz.length) warn('quiz must be a non-empty array');
    else C.quiz.forEach((q, i) => {
      ['q','o','a','e'].forEach(f => need(q, f, 'quiz[' + i + ']'));
      if (q && (!Array.isArray(q.o) || q.o.length < 2)) warn('quiz[' + i + ']: needs at least 2 options');
      if (q && Array.isArray(q.o) && (typeof q.a !== 'number' || q.a < 0 || q.a >= q.o.length)) warn('quiz[' + i + ']: "a" must be the index of the correct option');
    });

    if (!C.lifecycle || !Array.isArray(C.lifecycle.stages) || !Array.isArray(C.lifecycle.milestones) || !C.lifecycle.daf2Note) {
      warn('lifecycle needs stages[], milestones[] and daf2Note');
    }

    if (!C.sim || !Array.isArray(C.sim.notes) || !C.sim.notes.length) warn('sim.notes must be a non-empty array');
    else C.sim.notes.forEach((n, i) => ['title','color','html'].forEach(f => need(n, f, 'sim.notes[' + i + ']')));

    console.info('[content.js] validated: v' + C.meta.version + ' (reviewed ' + C.meta.lastReviewed + ') — ' +
      C.anatomy.parts.length + ' anatomy parts, ' + C.timeline.length + ' timeline events, ' +
      C.quiz.length + ' quiz questions.');
  } catch (err) {
    warn('validation crashed: ' + err.message);
  }
})();
