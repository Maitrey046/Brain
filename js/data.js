// Content for the Brain Explorer: regions, processes and signal pathways.
// Everything here is a simplified, educational summary.

export const GROUPS = [
  { id: 'cortex', title: 'Cerebrum: the four lobes' },
  { id: 'gyrus', title: 'Major gyri (cortex ridges)' },
  { id: 'base', title: 'Hindbrain' },
  { id: 'deep', title: 'Deep structures (inside)' },
  { id: 'pathway', title: 'Sensory pathway structures (inside)' },
  { id: 'area', title: 'Functional areas on the cortex' },
];

/** Structures that sit inside the brain: the outer cortex is made see-through when one is selected. */
export const isDeep = (r) => r.group === 'deep' || r.group === 'pathway' || !!r.deep;
/** Regions painted on the cortex surface as patches (functional areas and surface gyri). */
export const isOverlay = (r) => r.group === 'area' || (r.group === 'gyrus' && !r.deep);

/**
 * group: 'cortex' lobes cover the surface, 'base' parts are visible from outside,
 *        'deep' parts sit inside the cerebrum and need the cortex made see-through,
 *        'gyrus' ridges are painted on the cortex (deep: true = on the inner surface, drawn as a 3D band),
 *        'pathway' structures (nerves, tracts and relay nuclei of vision, smell and hearing) sit inside.
 * dir:   unit direction (in the lobe's ellipsoid frame) used to place labels and pathway ends.
 * focus/view/zoom: where the camera looks when the region is selected.
 */
export const REGIONS = [
  {
    id: 'frontal', name: 'Frontal lobe', group: 'cortex', color: '#5b8def',
    location: 'Front of the brain, behind the forehead and in front of the central sulcus (a deep groove across the top).',
    functions: [
      'Planning, decision-making and self-control',
      'Starting voluntary movement (motor cortex)',
      'Producing speech and language (Broca\u2019s area, usually left side)',
      'Working memory and keeping attention on a goal',
    ],
    dir: [0.55, 0.55, 0.75], focus: [0, 0.9, 2.6], view: [0.9, 0.45, 1], zoom: 0.8,
  },
  {
    id: 'parietal', name: 'Parietal lobe', group: 'cortex', color: '#e8b84a',
    location: 'Top and upper back of the brain, behind the central sulcus and above the temporal lobe.',
    functions: [
      'Touch, pressure, temperature and pain (somatosensory cortex)',
      'Sense of where your body and objects are in space',
      'Combining information from different senses',
      'Directing spatial attention',
    ],
    dir: [0.4, 0.85, -0.3], focus: [0, 1.8, -1.2], view: [0.7, 1.1, -0.35], zoom: 0.8,
  },
  {
    id: 'temporal', name: 'Temporal lobe', group: 'cortex', color: '#4fbf9f',
    location: 'Sides of the brain, behind the temples and below the lateral (Sylvian) fissure.',
    functions: [
      'Hearing (auditory cortex)',
      'Understanding spoken language (Wernicke\u2019s area, usually left side)',
      'Recognising faces, objects and words',
      'Storing and retrieving memories, together with the hippocampus',
    ],
    dir: [0.85, -0.5, 0.1], focus: [2.4, -1.0, 0.3], view: [1, -0.05, 0.3], zoom: 0.8,
  },
  {
    id: 'occipital', name: 'Occipital lobe', group: 'cortex', color: '#ee7d5b',
    location: 'Back of the brain, at the rear pole behind the parietal and temporal lobes.',
    functions: [
      'First stages of seeing (primary visual cortex)',
      'Detecting edges, shapes, colour and motion',
      'Sending visual information forward for recognition and action',
    ],
    dir: [0.3, 0.3, -0.9], focus: [0, 0.6, -3.6], view: [0.6, 0.3, -1], zoom: 0.8,
  },
  {
    id: 'cerebellum', name: 'Cerebellum', group: 'base', color: '#9a78d6',
    location: 'Low at the back of the head, tucked under the occipital lobes and behind the brainstem.',
    functions: [
      'Coordinating smooth, accurate movement',
      'Balance and posture',
      'Learning and fine-tuning motor skills such as riding a bike',
      'Contributes to timing and some thinking tasks',
    ],
    dir: [1, -0.15, -0.55], focus: [0, -1.7, -2.75], view: [0.9, -0.4, -1], zoom: 0.8,
  },
  {
    id: 'brainstem', name: 'Brainstem', group: 'base', color: '#8f9bb3',
    location: 'Stalk at the base of the brain that connects it to the spinal cord (midbrain, pons and medulla).',
    functions: [
      'Controls breathing, heart rate and blood pressure',
      'Keeps you awake and alert',
      'Relays signals between the brain and the body',
      'Handles reflexes such as swallowing and coughing',
    ],
    dir: [1, 0, 0.15], focus: [0, -1.8, -0.5], view: [1, 0, 0.35], zoom: 0.7,
  },
  {
    id: 'hippocampus', name: 'Hippocampus', group: 'deep', color: '#b6cf5a',
    location: 'Seahorse-shaped fold on the inner side of each temporal lobe (one per side).',
    functions: [
      'Forming new long-term memories of events and facts',
      'Spatial memory and finding your way',
      'Helping memories settle into the cortex over time',
    ],
    dir: [0, 0, 0], focus: [1.6, -0.5, -0.5], view: [1, 0.55, 0.5], zoom: 0.62,
  },
  {
    id: 'amygdala', name: 'Amygdala', group: 'deep', color: '#d9444f',
    location: 'Almond-sized cluster at the front end of each hippocampus, deep in the temporal lobe.',
    functions: [
      'Judging whether something matters emotionally, especially threat',
      'Triggering fast fear and arousal responses',
      'Giving memories their emotional weight',
    ],
    dir: [0, 0, 0], focus: [1.8, -1.05, 1.1], view: [1, 0.5, 0.6], zoom: 0.58,
  },
  {
    id: 'thalamus', name: 'Thalamus', group: 'deep', color: '#38bdd8',
    location: 'Egg-shaped pair at the centre of the brain, sitting on top of the brainstem.',
    functions: [
      'Relays nearly all sensory signals to the cortex (smell takes a different route)',
      'Helps filter what gets your attention',
      'Takes part in sleep, wakefulness and movement loops',
    ],
    dir: [0, 0, 0], focus: [0.6, 0.3, -0.3], view: [1, 0.55, 0.55], zoom: 0.58,
  },
  {
    id: 'hypothalamus', name: 'Hypothalamus', group: 'deep', color: '#ffb36b',
    location: 'Small region below the thalamus at the base of the brain, just above the pituitary gland.',
    functions: [
      'Regulates body temperature, hunger and thirst',
      'Sets daily sleep\u2013wake rhythms with the body clock',
      'Controls the pituitary gland, linking the nervous system to hormones',
      'Drives body responses to stress and emotion',
    ],
    dir: [0, 0, 0], focus: [0.3, -0.55, 0.4], view: [1, 0.4, 0.7], zoom: 0.5,
  },
  {
    id: 'basal', name: 'Basal ganglia', group: 'deep', color: '#e07bb8',
    location: 'Cluster of nuclei deep in each hemisphere, beside and around the thalamus (here: caudate and putamen).',
    functions: [
      'Helps start, stop and smooth voluntary movement',
      'Builds habits and learns from rewards (dopamine)',
      'Works in loops with the frontal cortex and thalamus',
    ],
    dir: [0, 0, 0], focus: [1.6, 0.5, 0.1], view: [1, 0.6, 0.6], zoom: 0.6,
  },
  {
    id: 'callosum', name: 'Corpus callosum', group: 'deep', color: '#cfd6e6',
    location: 'Thick arched band of nerve fibres in the middle of the brain, between the two hemispheres.',
    functions: [
      'Connects the left and right hemispheres',
      'Lets the two sides share information and coordinate',
      'Carries hundreds of millions of nerve fibres',
    ],
    dir: [0, 0, 0], focus: [0, 1.7, 0], view: [1, 0.5, 0.5], zoom: 0.65,
  },
  {
    id: 'motor', name: 'Primary motor cortex', group: 'area', color: '#2f6bff',
    location: 'Strip of the frontal lobe just in front of the central sulcus, running over the top of the brain.',
    functions: [
      'Sends commands that make muscles move',
      'Laid out as a body map: hands and face get a large share',
      'Each side mostly controls the opposite side of the body',
    ],
    dir: [0, 0, 0], focus: [1.6, 2.0, 0.6], view: [0.6, 1, 0.5], zoom: 0.65,
  },
  {
    id: 'somatosensory', name: 'Somatosensory cortex', group: 'area', color: '#ffa31a',
    location: 'Strip of the parietal lobe just behind the central sulcus, next to the motor cortex.',
    functions: [
      'Receives touch, pressure, temperature, pain and body position',
      'Also laid out as a body map, mostly for the opposite side',
      'Tells you where on your body something happened',
    ],
    dir: [0, 0, 0], focus: [1.6, 2.0, -0.2], view: [0.6, 1, -0.2], zoom: 0.65,
  },
  {
    id: 'broca', name: 'Broca\u2019s area', group: 'area', color: '#8fb5ff', sides: [-1],
    location: 'Lower part of the frontal lobe, usually on the left side (in most people).',
    functions: [
      'Helps plan and produce speech',
      'Supports grammar and sentence building',
      'Damage can cause halting speech while understanding stays fairly good',
    ],
    dir: [0, 0, 0], focus: [-2.6, 0.5, 2.2], view: [-1, 0.3, 0.7], zoom: 0.62,
  },
  {
    id: 'wernicke', name: 'Wernicke\u2019s area', group: 'area', color: '#2fd3a8', sides: [-1],
    location: 'Back part of the temporal lobe near the parietal lobe, usually on the left side (in most people).',
    functions: [
      'Helps you understand spoken and written language',
      'Links sounds to meanings',
      'Damage can cause fluent speech that makes little sense',
    ],
    dir: [0, 0, 0], focus: [-2.8, 0.1, -1.5], view: [-1, 0.3, -0.5], zoom: 0.62,
  },
  {
    id: 'auditory', name: 'Auditory cortex', group: 'area', color: '#19a98a',
    location: 'Top of the temporal lobe, partly tucked into the lateral fissure.',
    functions: [
      'First cortical stage of hearing',
      'Analyses pitch, loudness and timing of sounds',
      'Passes sound information on for speech and music processing',
    ],
    dir: [0, 0, 0], focus: [2.9, -0.4, 0.0], view: [1, 0.1, 0.1], zoom: 0.62,
  },
  {
    id: 'visual', name: 'Primary visual cortex', group: 'area', color: '#ff5a2e',
    location: 'Rear tip of the occipital lobe, extending onto its inner surface.',
    functions: [
      'First cortical stage of seeing',
      'Detects edges, orientation and motion',
      'Each side processes the opposite half of the visual field',
    ],
    dir: [0, 0, 0], focus: [0.8, 0.3, -4.0], view: [0.5, 0.2, -1], zoom: 0.62,
  },

  // ------------------------------------------------------------------ pineal gland
  {
    id: 'pineal', name: 'Pineal gland', group: 'deep', color: '#e6b422',
    location: 'Tiny pine-cone-shaped gland on the midline, tucked behind the thalamus and under the back end of the corpus callosum, just above the midbrain.',
    functions: [
      'Releases melatonin, the hormone that signals \u201cnight\u201d to the body',
      'Helps set the sleep\u2013wake (circadian) rhythm together with the hypothalamic body clock',
      'Gets information about light and dark indirectly from the eyes, through a long relay that starts in the hypothalamus',
      'A hormone-making (neuroendocrine) gland: it releases melatonin into the blood rather than sending signals to other brain regions',
    ],
    focus: [0, 0.15, -1.3], view: [0.9, -0.1, -0.5], zoom: 0.36,
  },

  // ------------------------------------------------------------------ major gyri
  {
    id: 'g_sfg', name: 'Superior frontal gyrus', group: 'gyrus', color: '#c026d3',
    location: 'Top edge of the frontal lobe, running front to back along the upper margin beside the midline.',
    functions: [
      'Helps plan and sequence complex movements (the supplementary motor area is at its back end)',
      'Contributes to working memory and executive control',
      'Takes part in self-related thinking',
    ],
  },
  {
    id: 'g_mfg', name: 'Middle frontal gyrus', group: 'gyrus', color: '#0d9488',
    location: 'Broad strip across the side of the frontal lobe, between the superior and inferior frontal gyri.',
    functions: [
      'Dorsolateral prefrontal cortex: working memory, planning and sustained attention',
      'Its back end holds the frontal eye field, which drives voluntary eye movements',
      'Helps switch between tasks and rules',
    ],
  },
  {
    id: 'g_ifg', name: 'Inferior frontal gyrus', group: 'gyrus', color: '#facc15',
    location: 'Lowest of the three frontal gyri, just above the lateral fissure and in front of the motor cortex.',
    functions: [
      'On the left side it contains Broca\u2019s area: producing speech and building grammar',
      'On the right side it helps you stop or inhibit an action',
      'Takes part in understanding the meaning and order of words',
    ],
  },
  {
    id: 'g_pre', name: 'Precentral gyrus', group: 'gyrus', color: '#dc2626',
    location: 'Ridge just in front of the central sulcus, running from the top of the brain down toward the lateral fissure.',
    functions: [
      'Holds the primary motor cortex',
      'Sends voluntary movement commands to the opposite side of the body',
      'Laid out as a body map (motor homunculus): hands, face and tongue get the biggest share',
    ],
  },
  {
    id: 'g_post', name: 'Postcentral gyrus', group: 'gyrus', color: '#2563eb',
    location: 'Ridge just behind the central sulcus, running parallel to the precentral gyrus.',
    functions: [
      'Holds the primary somatosensory cortex',
      'Receives touch, pressure, temperature, pain and body-position signals from the opposite side of the body',
      'Laid out as a body map (sensory homunculus)',
    ],
  },
  {
    id: 'g_smg', name: 'Supramarginal gyrus', group: 'gyrus', color: '#16a34a',
    location: 'Part of the lower parietal lobe, arching over the back end of the lateral fissure.',
    functions: [
      'Helps process the sounds of words (phonology)',
      'Supports body awareness and the sense of touch in context',
      'Plans skilled, learned movements (praxis)',
    ],
  },
  {
    id: 'g_ang', name: 'Angular gyrus', group: 'gyrus', color: '#ec4899',
    location: 'Rear part of the lower parietal lobe, near where the parietal, temporal and occipital lobes meet.',
    functions: [
      'Links written symbols to meaning (reading)',
      'Number processing and calculation',
      'Combines information from different senses and directs attention in space',
    ],
  },
  {
    id: 'g_stg', name: 'Superior temporal gyrus', group: 'gyrus', color: '#f97316',
    location: 'Top gyrus of the temporal lobe, just below the lateral fissure.',
    functions: [
      'Contains the primary auditory cortex (on Heschl\u2019s gyrus, tucked into its upper surface)',
      'Its back part on the left side includes Wernicke\u2019s area: understanding speech',
      'Processes the sounds of speech and music',
    ],
  },
  {
    id: 'g_mtg', name: 'Middle temporal gyrus', group: 'gyrus', color: '#06b6d4',
    location: 'Middle strip on the side of the temporal lobe, between the superior and inferior temporal gyri.',
    functions: [
      'Helps retrieve the meaning of words and facts (semantic memory)',
      'Its back end lies close to the visual motion area (MT/V5)',
      'Takes part in recognising faces and objects',
    ],
  },
  {
    id: 'g_itg', name: 'Inferior temporal gyrus', group: 'gyrus', color: '#6366f1',
    location: 'Lowest gyrus on the side of the temporal lobe, curving round onto the underside of the brain.',
    functions: [
      'Recognises objects, faces and complex shapes (end of the visual \u201cwhat\u201d stream)',
      'Stores and recalls visual memories',
      'Damage can contribute to visual agnosia: seeing something but not recognising it',
    ],
  },
  {
    id: 'g_cing', name: 'Cingulate gyrus', group: 'gyrus', deep: true, color: '#fb7185',
    location: 'Arched band on the inner (medial) surface of each hemisphere, wrapping over the corpus callosum.',
    functions: [
      'Part of the limbic system: links emotion, memory and behaviour',
      'Front part: motivation, error detection and the unpleasantness of pain',
      'Back part: memory and self-related thought (default mode network)',
    ],
    view: [1, 0.35, 0.15], zoom: 0.62,
  },
  {
    id: 'g_para', name: 'Parahippocampal gyrus', group: 'gyrus', deep: true, color: '#84cc16',
    location: 'Gyrus on the inner underside of the temporal lobe, running alongside and just below the hippocampus.',
    functions: [
      'Passes information between the cortex and the hippocampus (its front end is the entorhinal cortex)',
      'Helps you recognise scenes and places',
      'Important for forming and retrieving memories',
    ],
    view: [0.6, -0.55, 0.8], zoom: 0.55,
  },

  // ------------------------------------------------------------------ visual pathway structures
  {
    id: 'opticnerve', name: 'Optic nerve', group: 'pathway', color: '#ffd166',
    location: 'Leaves the back of each eye and runs back and inward, under the frontal lobe, to meet its partner at the optic chiasma.',
    functions: [
      'Carries signals from the retina\u2019s ganglion cells to the brain',
      'Each nerve carries information from one eye only',
      'Really an extension of the brain itself (the retina grows out of the developing brain), so it is wrapped in the same protective layers',
    ],
    focus: [0.9, -1.25, 3.0], view: [0.6, -0.8, 0.5], zoom: 0.55,
  },
  {
    id: 'chiasma', name: 'Optic chiasma', group: 'pathway', color: '#ffbe3d',
    location: 'X-shaped crossing on the midline just in front of the hypothalamus and above the pituitary gland, where the two optic nerves meet.',
    functions: [
      'Fibres from the inner (nasal) half of each retina cross to the opposite side',
      'Fibres from the outer (temporal) half stay on the same side',
      'So each optic tract carries the opposite half of the visual field, seen by both eyes',
    ],
    focus: [0, -1.05, 1.1], view: [0.5, -0.8, 0.9], zoom: 0.4,
  },
  {
    id: 'optictract', name: 'Optic tract', group: 'pathway', color: '#f4a62a',
    location: 'Band of fibres running back from the chiasma, around the brainstem, to the lateral geniculate nucleus of the thalamus.',
    functions: [
      'Carries signals from both eyes about the opposite side of the visual field',
      'Most fibres end in the lateral geniculate nucleus',
      'A few branch to the midbrain for reflexes such as the pupil light reflex and turning the eyes to a movement',
    ],
    focus: [0.85, -0.85, 0.3], view: [1, -0.3, 0.45], zoom: 0.5,
  },
  {
    id: 'lgn', name: 'Lateral geniculate nucleus', group: 'pathway', color: '#ff8c42',
    location: 'Small bump on the underside of the back of each thalamus, just beside the medial geniculate nucleus.',
    functions: [
      'Main relay of visual signals on their way to the primary visual cortex',
      'Has six layers: two for motion and coarse detail, four for fine detail and colour',
      'Keeps the input from the two eyes in separate layers, and also receives a lot of feedback from the cortex',
    ],
    focus: [1.0, 0, -0.8], view: [1, 0.2, -0.45], zoom: 0.4,
  },

  // ------------------------------------------------------------------ olfactory pathway structures
  {
    id: 'olfactory', name: 'Olfactory bulb and tract', group: 'pathway', color: '#c77dff',
    location: 'An oval bulb under the front of each frontal lobe, resting on the bone above the nose, with a thin tract running back along the underside of the frontal lobe.',
    functions: [
      'Receives smell signals from the receptor cells in the nose (cranial nerve I)',
      'Sorts odour signals in round clusters called glomeruli',
      'Sends them back along the olfactory tract to the olfactory cortex and amygdala',
    ],
    focus: [0.75, -1.1, 2.7], view: [0.7, -0.8, 0.5], zoom: 0.55,
  },
  {
    id: 'piriform', name: 'Piriform cortex', group: 'pathway', color: '#e0aaff', noQuiz: true,
    location: 'Primary olfactory cortex on the underside of the brain, where the frontal and temporal lobes meet, next to the amygdala.',
    functions: [
      'First stage of smell processing in the cortex',
      'Recognises odour patterns',
      'Connects strongly to the amygdala, the hippocampus and (via the thalamus) the frontal lobe',
    ],
    focus: [1.38, -1.28, 1.75], view: [0.8, -0.7, 0.6], zoom: 0.4,
  },

  // ------------------------------------------------------------------ auditory pathway structures
  {
    id: 'cochlear', name: 'Cochlear nuclei', group: 'pathway', color: '#5ec8ff', noQuiz: true,
    location: 'Two small clusters on the outer back surface of the brainstem, where the pons meets the medulla.',
    functions: [
      'First brainstem stop for hearing: every cochlear-nerve fibre ends here',
      'Begins sorting sound by pitch, timing and loudness',
      'Sends signals up the brainstem on both sides',
    ],
    focus: [0.55, -2.1, -0.85], view: [0.7, 0.2, -1], zoom: 0.42,
  },
  {
    id: 'olive', name: 'Superior olivary complex', group: 'pathway', color: '#7ad7c4', noQuiz: true,
    location: 'Cluster of nuclei in the lower pons, a little above the cochlear nuclei.',
    functions: [
      'First place where signals from both ears meet',
      'Compares tiny differences in arrival time and loudness to work out where a sound is coming from',
      'Sends the combined signal up the lateral lemniscus',
    ],
    focus: [0.35, -1.8, -0.35], view: [1, 0.2, 0.1], zoom: 0.42,
  },
  {
    id: 'ic', name: 'Inferior colliculus', group: 'pathway', color: '#4aa8ff',
    location: 'Pair of rounded bumps on the back of the midbrain (the lower two of the four colliculi).',
    functions: [
      'Main hearing relay in the midbrain, collecting nearly all signals that come up from the brainstem',
      'Helps locate sounds',
      'Helps trigger startle and head-turning reflexes to sudden sounds',
    ],
    focus: [0.3, -0.6, -0.9], view: [0.8, 0.3, -1], zoom: 0.42,
  },
  {
    id: 'mgn', name: 'Medial geniculate nucleus', group: 'pathway', color: '#2f8cf0',
    location: 'Small bump on the underside of the back of each thalamus, just inside (medial to) the lateral geniculate nucleus.',
    functions: [
      'Thalamic relay for hearing: passes sound signals on to the auditory cortex',
      'Organised by pitch, like a keyboard',
      'Also receives feedback from the auditory cortex',
    ],
    focus: [0.62, -0.12, -1.1], view: [0.9, 0.2, -0.9], zoom: 0.4,
  },
];

const FACTS = {
  frontal: 'The frontal lobe keeps maturing into the mid-twenties.',
  parietal: 'Damage to one side can cause neglect, where people ignore half of the space around them.',
  temporal: 'The famous patient H.M. lost tissue in the medial temporal lobes and could no longer form new long-term memories.',
  occipital: 'Each side of the occipital lobe processes the opposite half of what both eyes see.',
  cerebellum: 'It is about a tenth of the brain\u2019s volume but holds most of its neurons.',
  brainstem: 'Damage here can be life-threatening because it controls breathing and heartbeat.',
  hippocampus: 'Studies of London taxi drivers found enlarged posterior hippocampi after years of learning the city.',
  amygdala: 'Despite its \u201cfear centre\u201d reputation, it also responds to positive and surprising events.',
  thalamus: 'The name comes from the Greek for \u201cinner chamber\u201d.',
  hypothalamus: 'It connects the nervous system to the hormone system through the pituitary gland.',
  basal: 'Loss of dopamine-producing neurons that connect to this area underlies Parkinson\u2019s disease.',
  callosum: 'It is the largest bundle of nerve fibres in the brain.',
  motor: 'The body map here is called the \u201cmotor homunculus\u201d.',
  somatosensory: 'Fingertips and lips take up far more space here than the back does.',
  broca: 'Named after Paul Broca, who studied a patient with severe speech difficulty in 1861.',
  wernicke: 'Named after Carl Wernicke, who described language-comprehension problems in 1874.',
  auditory: 'It responds to different pitches in an orderly map, much like piano keys.',
  visual: 'A small injury here can cause a blind patch in the opposite visual field.',
  pineal: 'It often becomes calcified with age, which makes it a handy midline landmark on X-rays and CT scans.',
  g_sfg: 'It runs along the very top edge of the brain, right beside the longitudinal fissure.',
  g_mfg: 'It is the largest of the three frontal gyri on the side of the brain, and a main part of the dorsolateral prefrontal cortex.',
  g_ifg: 'Its three parts are called opercular, triangular and orbital.',
  g_pre: 'Giant Betz cells here send some of the longest nerve fibres in the body down to the spinal cord.',
  g_post: 'The detailed body map here was drawn by Wilder Penfield, who stimulated the cortex of awake patients during surgery.',
  g_smg: 'Damage on the left can cause apraxia: trouble carrying out skilled movements even though the muscles are strong enough.',
  g_ang: 'Damage to the left angular gyrus has been linked to Gerstmann syndrome: trouble with arithmetic and writing, telling fingers apart, and left\u2013right confusion.',
  g_stg: 'Heschl\u2019s gyrus, hidden on its upper surface, is the first cortical stop for sound.',
  g_mtg: 'It sits between two long grooves, the superior and inferior temporal sulci.',
  g_itg: 'Neurons in the matching area of monkeys respond strongly to faces and hands.',
  g_cing: 'Its name comes from the Latin for \u201cbelt\u201d or \u201cgirdle\u201d, because it wraps around the corpus callosum.',
  g_para: 'The entorhinal cortex at its front end is among the first places affected in Alzheimer\u2019s disease.',
  opticnerve: 'Each optic nerve holds about a million nerve fibres.',
  chiasma: 'A tumour of the pituitary gland pressing here classically causes loss of the outer part of both visual fields (bitemporal hemianopia).',
  optictract: 'Damage to one optic tract blinds the opposite half of the visual field in both eyes (homonymous hemianopia).',
  lgn: 'Its name comes from the Latin \u201cgeniculatus\u201d, meaning \u201cbent like a knee\u201d.',
  olfactory: 'Smell is the only major sense whose signals reach the cortex without first being relayed through the thalamus.',
  piriform: 'Its name means \u201cpear-shaped\u201d.',
  cochlear: 'Every fibre of the cochlear nerve ends here.',
  olive: 'It can pick up differences in arrival time between the two ears as small as tens of millionths of a second.',
  ic: 'With the superior colliculi above it, it forms the tectum, Latin for \u201croof\u201d of the midbrain.',
  mgn: 'A memory trick: Lateral geniculate = Light, Medial geniculate = Music.',
};
for (const r of REGIONS) r.fact = FACTS[r.id];

/** Order for the guided tour. */
export const TOUR = ['frontal', 'parietal', 'temporal', 'occipital', 'cerebellum', 'brainstem', 'thalamus', 'hypothalamus', 'hippocampus', 'amygdala', 'basal', 'callosum'];

export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

/** Off-brain markers used as the start or end of a pathway. Position is for the right side. */
export const EXTERNALS = {
  body: { name: 'Body (via spinal cord)', pos: [0, -4.55, -1.15] },
  eyes: { name: 'Eyes', pos: [1.5, -0.55, 5.5] },
  ears: { name: 'Ears', pos: [4.7, -0.9, -0.2] },
  nose: { name: 'Nose (smell receptors)', pos: [0.45, -2.15, 4.9] },
};

/**
 * Steps list the regions that are active, and the pathways drawn: [from, to, options].
 * Options: single (draw once on the midline), arc (curve bulge, default 0.18).
 */
export const PROCESSES = [
  {
    id: 'sensory', name: 'Sensory input', color: '#ffe94d',
    summary: 'How touch, sight and hearing reach conscious awareness.',
    steps: [
      {
        title: 'Signals enter',
        text: 'Touch receptors in the skin send electrical signals along nerves and up the spinal cord into the brainstem.',
        regions: ['brainstem'],
        paths: [['body', 'brainstem', { single: true, arc: 0 }]],
      },
      {
        title: 'The thalamus relays',
        text: 'The brainstem passes the signals to the thalamus, the brain\u2019s relay station. Signals from the eyes arrive there too.',
        regions: ['brainstem', 'thalamus'],
        paths: [['brainstem', 'thalamus', { arc: 0.1 }], ['eyes', 'thalamus', { arc: 0.12 }]],
      },
      {
        title: 'Each sense finds its cortex',
        text: 'The thalamus forwards touch to the parietal lobe, vision to the occipital lobe and hearing to the temporal lobe.',
        regions: ['thalamus', 'parietal', 'occipital', 'temporal'],
        paths: [['thalamus', 'parietal'], ['thalamus', 'occipital'], ['thalamus', 'temporal']],
      },
      {
        title: 'Senses are combined',
        text: 'Association areas merge the senses into one picture. The frontal lobe uses it to interpret what is happening and decide what to do.',
        regions: ['parietal', 'occipital', 'temporal', 'frontal'],
        paths: [['occipital', 'parietal', { arc: 0.3 }], ['parietal', 'frontal', { arc: 0.3 }], ['temporal', 'frontal', { arc: 0.3 }]],
      },
    ],
  },
  {
    id: 'movement', name: 'Movement', color: '#40ffb4',
    summary: 'From an intention to a smooth, corrected action.',
    steps: [
      {
        title: 'A plan forms',
        text: 'The frontal lobe sets a goal, such as reaching for a cup, and plans the movement.',
        regions: ['frontal'],
        paths: [],
      },
      {
        title: 'Commands go down',
        text: 'Motor areas send commands through the brainstem and spinal cord to the muscles.',
        regions: ['frontal', 'brainstem'],
        paths: [['frontal', 'brainstem'], ['brainstem', 'body', { single: true, arc: 0 }]],
      },
      {
        title: 'The cerebellum fine-tunes',
        text: 'The cerebellum compares the plan with what is happening, smooths timing and balance, and sends corrections back to the frontal lobe through the thalamus.',
        regions: ['cerebellum', 'thalamus', 'frontal'],
        paths: [['brainstem', 'cerebellum', { arc: 0.1 }], ['cerebellum', 'thalamus', { arc: 0.1 }], ['thalamus', 'frontal']],
      },
      {
        title: 'Feedback arrives',
        text: 'Touch and body-position signals travel back up to the parietal lobe, which updates the frontal lobe for the next adjustment.',
        regions: ['parietal', 'frontal', 'thalamus'],
        paths: [['body', 'brainstem', { single: true, arc: 0 }], ['brainstem', 'thalamus', { arc: 0.1 }], ['thalamus', 'parietal'], ['parietal', 'frontal', { arc: 0.3 }]],
      },
    ],
  },
  {
    id: 'memory', name: 'Memory formation', color: '#ff7ce5',
    summary: 'How an experience becomes a lasting memory.',
    steps: [
      {
        title: 'Experience arrives',
        text: 'Sensory areas process what you see, hear and feel, and pass the results to the temporal lobe.',
        regions: ['occipital', 'parietal', 'temporal'],
        paths: [['occipital', 'temporal', { arc: 0.3 }], ['parietal', 'temporal', { arc: 0.3 }]],
      },
      {
        title: 'The hippocampus binds',
        text: 'The hippocampus links the details of what, where and when into a single new memory.',
        regions: ['temporal', 'hippocampus'],
        paths: [['temporal', 'hippocampus', { arc: 0.05 }]],
      },
      {
        title: 'Emotion adds weight',
        text: 'The amygdala signals how much the moment matters emotionally, which helps strong experiences stick.',
        regions: ['amygdala', 'hippocampus'],
        paths: [['amygdala', 'hippocampus', { arc: 0.15 }]],
      },
      {
        title: 'Consolidation',
        text: 'Over time, especially during sleep, memories are thought to be strengthened and spread across the cortex.',
        regions: ['hippocampus', 'temporal', 'parietal', 'frontal'],
        paths: [['hippocampus', 'temporal', { arc: 0.05 }], ['hippocampus', 'parietal'], ['hippocampus', 'frontal']],
      },
    ],
  },
  {
    id: 'emotion', name: 'Emotion', color: '#ff3d81',
    summary: 'A fast alarm, a body response and a second opinion.',
    steps: [
      {
        title: 'Something is sensed',
        text: 'Imagine a dog suddenly running at you. Visual signals from the eyes reach the thalamus.',
        regions: ['thalamus'],
        paths: [['eyes', 'thalamus', { arc: 0.12 }]],
      },
      {
        title: 'Quick appraisal',
        text: 'A fast route sends a rough signal straight to the amygdala, while a slower route through the visual cortex builds a detailed picture.',
        regions: ['thalamus', 'amygdala', 'occipital'],
        paths: [['thalamus', 'amygdala', { arc: 0.1 }], ['thalamus', 'occipital']],
      },
      {
        title: 'The body responds',
        text: 'The amygdala triggers brainstem circuits (with help from regions not shown, such as the hypothalamus), raising heart rate and alertness.',
        regions: ['amygdala', 'brainstem'],
        paths: [['amygdala', 'brainstem'], ['brainstem', 'body', { single: true, arc: 0 }]],
      },
      {
        title: 'Context and control',
        text: 'The hippocampus adds context (is this dog yours?) and the frontal lobe can calm the alarm when the threat is judged low.',
        regions: ['hippocampus', 'frontal', 'amygdala'],
        paths: [['hippocampus', 'amygdala', { arc: 0.15 }], ['frontal', 'amygdala']],
      },
    ],
  },
  {
    id: 'attention', name: 'Attention', color: '#ffffff',
    summary: 'Staying alert and choosing what to focus on.',
    steps: [
      {
        title: 'Staying alert',
        text: 'Brainstem circuits keep you awake and set your overall level of alertness by signalling the thalamus.',
        regions: ['brainstem', 'thalamus'],
        paths: [['brainstem', 'thalamus', { arc: 0.1 }]],
      },
      {
        title: 'Filtering input',
        text: 'The thalamus helps decide which incoming sensory signals are passed on to the cortex.',
        regions: ['thalamus', 'occipital', 'temporal'],
        paths: [['thalamus', 'occipital'], ['thalamus', 'temporal']],
      },
      {
        title: 'Setting a goal',
        text: 'The frontal lobe decides what matters right now and signals the parietal lobe to direct focus there.',
        regions: ['frontal', 'parietal'],
        paths: [['frontal', 'parietal', { arc: 0.3 }]],
      },
      {
        title: 'Boosting what matters',
        text: 'The parietal lobe turns up processing of the chosen target in sensory areas, and loops through the thalamus keep that focus steady.',
        regions: ['parietal', 'occipital', 'temporal', 'thalamus', 'frontal'],
        paths: [['parietal', 'occipital', { arc: 0.3 }], ['parietal', 'temporal', { arc: 0.3 }], ['frontal', 'thalamus']],
      },
    ],
  },
  {
    id: 'language', name: 'Language', color: '#00e5ff', view: 'leftHome',
    summary: 'Hearing a question and answering out loud.',
    steps: [
      { title: 'Sound arrives', text: 'Sound from the ears reaches the thalamus and then the auditory cortex in the temporal lobe.',
        regions: ['thalamus', 'auditory'], paths: [['ears', 'thalamus', { arc: 0.1 }], ['thalamus', 'auditory', { arc: 0.1 }]] },
      { title: 'Understanding', text: 'Wernicke\u2019s area links the sounds to word meanings. In most people this happens on the left side.',
        regions: ['auditory', 'wernicke'], paths: [['auditory', 'wernicke', { arc: 0.1 }]] },
      { title: 'Planning a reply', text: 'A bundle of fibres carries the meaning forward to Broca\u2019s area, which plans the words and grammar.',
        regions: ['wernicke', 'broca'], paths: [['wernicke', 'broca', { arc: 0.3 }]] },
      { title: 'Speaking', text: 'Motor cortex and the brainstem drive the lips, tongue and voice box to produce the sounds.',
        regions: ['broca', 'motor', 'brainstem'], paths: [['broca', 'motor', { arc: 0.2 }], ['motor', 'brainstem'], ['brainstem', 'body', { single: true, arc: 0 }]] },
    ],
  },
  {
    id: 'vision', name: 'Vision', color: '#ffb020',
    summary: 'From light in the eye to recognising and reaching.',
    steps: [
      { title: 'Light becomes signals', text: 'The retina turns light into electrical signals that travel along the optic nerves to the thalamus.',
        regions: ['thalamus'], paths: [['eyes', 'thalamus', { arc: 0.12 }]] },
      { title: 'First cortical stage', text: 'The thalamus sends the signals to the primary visual cortex at the back of the brain, which picks out edges and motion.',
        regions: ['thalamus', 'visual'], paths: [['thalamus', 'visual']] },
      { title: 'Two streams', text: 'Information flows on to the temporal lobe (\u201cwhat is it?\u201d) and the parietal lobe (\u201cwhere is it, how do I reach it?\u201d).',
        regions: ['visual', 'temporal', 'parietal'], paths: [['visual', 'temporal', { arc: 0.3 }], ['visual', 'parietal', { arc: 0.3 }]] },
      { title: 'Acting on what you see', text: 'Both streams feed the frontal lobe, which decides what to do, such as picking up the object.',
        regions: ['temporal', 'parietal', 'frontal', 'motor'], paths: [['temporal', 'frontal', { arc: 0.3 }], ['parietal', 'frontal', { arc: 0.3 }], ['frontal', 'motor', { arc: 0.2 }]] },
    ],
  },
  {
    id: 'pain', name: 'Pain', color: '#ff2e2e',
    summary: 'How a sharp stimulus becomes a feeling you can turn up or down.',
    steps: [
      { title: 'Alarm from the body', text: 'Pain-sensing nerve endings send signals up the spinal cord to the brainstem.',
        regions: ['brainstem'], paths: [['body', 'brainstem', { single: true, arc: 0 }]] },
      { title: 'Relay', text: 'The brainstem and thalamus pass the signal upward.',
        regions: ['brainstem', 'thalamus'], paths: [['brainstem', 'thalamus', { arc: 0.1 }]] },
      { title: 'Where and how bad', text: 'The somatosensory cortex locates and grades the pain, while the amygdala and related regions add the unpleasantness.',
        regions: ['thalamus', 'somatosensory', 'amygdala'], paths: [['thalamus', 'somatosensory'], ['thalamus', 'amygdala', { arc: 0.1 }]] },
      { title: 'Turning it down', text: 'The frontal lobe and brainstem circuits can dampen incoming pain signals, which is one reason attention and expectation change how much something hurts.',
        regions: ['frontal', 'brainstem'], paths: [['frontal', 'brainstem']] },
    ],
  },
  {
    id: 'reward', name: 'Reward and habits', color: '#b8ff3d',
    summary: 'How rewards shape what you choose to do again.',
    steps: [
      { title: 'Better than expected', text: 'Dopamine neurons in the midbrain fire when an outcome turns out better than predicted.',
        regions: ['brainstem'], paths: [] },
      { title: 'A teaching signal', text: 'Dopamine is broadcast to the basal ganglia and the frontal lobe.',
        regions: ['brainstem', 'basal', 'frontal'], paths: [['brainstem', 'basal', { arc: 0.1 }], ['brainstem', 'frontal']] },
      { title: 'Choices update', text: 'The frontal lobe and basal ganglia adjust how likely you are to repeat the action.',
        regions: ['frontal', 'basal'], paths: [['frontal', 'basal', { arc: 0.15 }]] },
      { title: 'Habits form', text: 'With repetition, loops through the basal ganglia and thalamus make the action smoother and more automatic.',
        regions: ['basal', 'thalamus', 'frontal'], paths: [['basal', 'thalamus', { arc: 0.1 }], ['thalamus', 'frontal']] },
    ],
  },
  {
    id: 'stress', name: 'Stress response', color: '#ff7a1a',
    summary: 'The slower hormone side of a threat response.',
    steps: [
      { title: 'Threat noticed', text: 'The amygdala flags something as threatening.',
        regions: ['amygdala'], paths: [['thalamus', 'amygdala', { arc: 0.1 }]] },
      { title: 'Alarm to the hypothalamus', text: 'The amygdala signals the hypothalamus, which coordinates the body\u2019s stress response.',
        regions: ['amygdala', 'hypothalamus'], paths: [['amygdala', 'hypothalamus', { arc: 0.1 }]] },
      { title: 'Hormones released', text: 'The hypothalamus signals the pituitary gland, which triggers the adrenal glands to release cortisol into the blood. This is shown here as one simplified path.',
        regions: ['hypothalamus'], paths: [['hypothalamus', 'body', { single: true, arc: 0.05 }]] },
      { title: 'Switching it off', text: 'The hippocampus and frontal lobe help shut the stress response down once the threat has passed.',
        regions: ['hippocampus', 'frontal', 'hypothalamus'], paths: [['hippocampus', 'hypothalamus', { arc: 0.1 }], ['frontal', 'hypothalamus']] },
    ],
  },
  {
    id: 'sleep', name: 'Sleep and wake', color: '#8aa0ff',
    summary: 'How the brain winds down for the night.',
    steps: [
      { title: 'The body clock', text: 'A cluster in the hypothalamus keeps a roughly 24-hour rhythm, set mainly by light detected through the eyes.',
        regions: ['hypothalamus'], paths: [['eyes', 'hypothalamus', { arc: 0.12 }]] },
      { title: 'Winding down', text: 'Sleep-promoting circuits in the hypothalamus quiet the brainstem systems that keep you alert. In darkness the body clock also signals the pineal gland, which releases melatonin (the real route is a long relay through the spinal cord and neck, simplified here as one path).',
        regions: ['hypothalamus', 'brainstem', 'pineal'], paths: [['hypothalamus', 'brainstem', { arc: 0.1 }], ['hypothalamus', 'pineal', { arc: 0.25 }]] },
      { title: 'The gate closes', text: 'With alerting signals reduced, the thalamus relays less of the outside world to the cortex.',
        regions: ['brainstem', 'thalamus'], paths: [['brainstem', 'thalamus', { arc: 0.1 }]] },
      { title: 'Memory replay', text: 'During sleep the hippocampus and cortex exchange signals that are thought to help stabilise memories.',
        regions: ['hippocampus', 'temporal', 'frontal'], paths: [['hippocampus', 'temporal', { arc: 0.05 }], ['hippocampus', 'frontal']] },
    ],
  },

  {
    id: 'visualpath', name: 'Visual pathway', color: '#ffd54a', view: 'top',
    summary: 'From the retina, through the optic nerve, chiasma and lateral geniculate nucleus, to the visual cortex.',
    steps: [
      { title: 'Retina to optic nerve', text: 'Light is focused onto the retina, where rods and cones turn it into electrical signals. Ganglion cells collect them and send their fibres out of each eye as the optic nerve.',
        regions: ['opticnerve'], paths: [['eyes', 'chiasma', { route: ['opticnerve'] }]] },
      { title: 'Crossing at the optic chiasma', text: 'The two optic nerves meet at the chiasma. Fibres from the inner (nasal) half of each retina cross to the other side; fibres from the outer (temporal) half stay on their own side. Each optic tract then carries the opposite half of the visual field, as seen by both eyes.',
        regions: ['chiasma', 'optictract'], paths: [['eyes', 'lgn', { route: ['opticnerve', 'chiasma', 'optictract'] }], ['eyes', 'lgn', { route: ['opticnerve', 'chiasma', 'optictract'], cross: true, lift: 0.1 }]] },
      { title: 'Relay in the lateral geniculate nucleus', text: 'The optic tract ends in the lateral geniculate nucleus (LGN) of the thalamus. Its layers keep the two eyes apart and sort motion from fine detail and colour before passing the signal on.',
        regions: ['lgn'], paths: [['chiasma', 'lgn', { route: ['optictract'] }]] },
      { title: 'Optic radiation to the cortex', text: 'From the LGN a fan of fibres called the optic radiation sweeps back through the white matter to the primary visual cortex at the rear of the brain.',
        regions: ['lgn', 'visual'], paths: [['lgn', 'visual', { arc: 0.22 }]] },
      { title: 'Primary visual cortex', text: 'The primary visual cortex in the occipital lobe maps the visual field: the left side receives the right half of what you see, and the right side receives the left half. From here the signal flows on to other visual areas (see the Vision process).',
        regions: ['visual', 'occipital'], paths: [] },
    ],
  },
  {
    id: 'olfactorypath', name: 'Olfactory pathway', color: '#c77dff', view: 'top',
    summary: 'How a smell travels from the nose to the brain, taking a shortcut that skips the thalamus.',
    steps: [
      { title: 'Smell molecules arrive', text: 'Odour molecules dissolve in the mucus at the roof of the nose and bind to receptor cells there. Their fibres pass up through tiny holes in the skull bone into the olfactory bulb.',
        regions: ['olfactory'], paths: [['nose', 'olfactory', { arc: 0.12 }]] },
      { title: 'Sorting in the olfactory bulb', text: 'In the bulb, signals from receptor cells of the same type are gathered into round clusters called glomeruli. This starts to turn a mix of molecules into a pattern the brain can recognise.',
        regions: ['olfactory'], paths: [] },
      { title: 'Along the olfactory tract', text: 'The olfactory tract carries the signals back to the primary olfactory cortex (piriform cortex) and the amygdala. Unlike the other senses, smell does not stop in the thalamus first, and it mostly stays on the same side.',
        regions: ['olfactory', 'piriform', 'amygdala'], paths: [['olfactory', 'piriform', { route: ['olfactory'] }], ['olfactory', 'amygdala', { route: ['olfactory'] }]] },
      { title: 'Emotion and memory', text: 'The olfactory cortex connects closely with the amygdala and the hippocampus (through the entorhinal cortex, not shown). That is why a smell can bring back a memory or a feeling almost instantly.',
        regions: ['piriform', 'amygdala', 'hippocampus'], paths: [['piriform', 'amygdala', { arc: 0.2 }], ['piriform', 'hippocampus', { arc: 0.2 }]] },
      { title: 'Recognising the smell', text: 'A relay through the thalamus carries smell signals to the orbitofrontal cortex in the frontal lobe. There the smell is identified and combined with taste to give flavour. Links to the hypothalamus (not shown) influence appetite.',
        regions: ['piriform', 'thalamus', 'frontal'], paths: [['piriform', 'thalamus', { arc: 0.12 }], ['thalamus', 'frontal']] },
    ],
  },
  {
    id: 'auditorypath', name: 'Auditory pathway', color: '#3aa7ff', view: 'right',
    summary: 'From the ear, up the brainstem and through the thalamus, to the auditory cortex.',
    steps: [
      { title: 'Sound becomes nerve signals', text: 'Sound waves vibrate the eardrum and three tiny ear bones, which pass the vibration to the fluid-filled cochlea. Hair cells there turn the movement into electrical signals that leave in the cochlear nerve and end in the cochlear nuclei of the brainstem.',
        regions: ['cochlear'], paths: [['ears', 'cochlear', { via: [[2.7, -2.4, -0.6]], lift: 0 }]] },
      { title: 'Both ears are compared', text: 'Signals from the cochlear nuclei go to the superior olivary complex on both sides of the brainstem. It is the first place where the two ears meet: it compares tiny differences in timing and loudness to work out where a sound is coming from.',
        regions: ['cochlear', 'olive'], paths: [['cochlear', 'olive', { arc: 0.1 }], ['cochlear', 'olive', { arc: 0.1, cross: true }]] },
      { title: 'Up to the midbrain', text: 'A bundle called the lateral lemniscus carries the signals up to the inferior colliculus in the midbrain. It gathers nearly all auditory information and helps trigger reflexes such as turning your head toward a sudden sound.',
        regions: ['olive', 'ic'], paths: [['olive', 'ic', { arc: 0.1 }]] },
      { title: 'Relay in the thalamus', text: 'The inferior colliculus passes the signals to the medial geniculate nucleus of the thalamus, the hearing relay. (Remember: lateral geniculate is for light, medial geniculate is for music.)',
        regions: ['ic', 'mgn'], paths: [['ic', 'mgn', { arc: 0.15 }]] },
      { title: 'Auditory cortex', text: 'The medial geniculate nucleus sends signals to the primary auditory cortex in the superior temporal gyrus, where pitch, loudness and timing are analysed. Each ear is represented in both hemispheres.',
        regions: ['mgn', 'auditory', 'g_stg'], paths: [['mgn', 'auditory', { arc: 0.25 }]] },
      { title: 'Making sense of sound', text: 'Nearby association areas build the sound into something meaningful. On the left side, Wernicke\u2019s area links the sounds of speech to the meanings of words (see the Language process).',
        regions: ['auditory', 'wernicke'], paths: [['auditory', 'wernicke', { arc: 0.1 }]] },
    ],
  },
];

export const PROCESS_BY_ID = Object.fromEntries(PROCESSES.map((p) => [p.id, p]));
