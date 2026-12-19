import type {
  AudienceSegment,
  BrandChecklistItem,
  ContentFormatSpec,
  EpisodeDossier,
  LaunchMilestone,
  MoodPreset,
  PsychologicalFramework,
} from '../types/studio';

export const HERO_IMAGE_PATH = '/src/assets/images/editorial_hero_desk_1796739909391.jpg';

export const CHANNEL_MISSION = {
  name: 'The Empathic Detective',
  planTitle: 'Psychological True Crime Channel — 2025 Master Plan',
  tagline: 'We explore the mind behind the mystery, not the gore behind the headline.',
  mission:
    'The Empathic Detective crafts emotionally intelligent, psychologically rich true crime stories that analyze why people commit crimes rather than simply recounting what happened. Every piece preserves empathy for victims, maintains rigorous ethical standards, and provides genuine educational value.',
  ethicsRule:
    'Protect victim dignity, anonymize sensitive details when identification serves no educational purpose, avoid perpetrator glorification, and maintain transparency about uncertainties.',
  tonePillars: ['Reflection', 'Compassion', 'Intelligence', 'Suspense', 'Emotional Grounding'],
};

export const AUDIENCE_SEGMENTS: AudienceSegment[] = [
  {
    id: 'psych-adults',
    name: 'Psychology-Interested Adults',
    ageRange: 'Ages 24–45',
    summary:
      'Higher-educated viewers in education, healthcare, or counseling-adjacent work who consume true crime intentionally for self-education about human nature, relationship dynamics, and personal safety.',
    viewingHabits: 'Favor 8–12 minute deep dives; actively engage with psychological concepts in comments.',
    marketingAngle: 'Emotional intelligence development, practical behavioral insight, and ethical consumption.',
  },
  {
    id: 'criminology',
    name: 'Criminology & Counseling Enthusiasts',
    ageRange: 'Ages 18–35',
    summary:
      'Students and practitioners in psychology, social work, and criminal justice who value accurate clinical terminology, evidence-based analysis, and transferable professional knowledge.',
    viewingHabits: 'Take structured notes, cite frameworks, and share episodes with peers and colleagues.',
    marketingAngle: 'Educational rigor, verified psychological representation, and accessible clinical analysis.',
  },
  {
    id: 'ethical-viewers',
    name: 'Ethically-Conscious True Crime Viewers',
    ageRange: 'Ages 25–55',
    summary:
      'Discerning viewers who recognize sensationalism and victim exploitation, feel conflicted about mainstream true crime, and show deep loyalty to creators who uphold dignity.',
    viewingHabits: 'High returning viewer rate; actively recommend responsible channels to friends.',
    marketingAngle: 'Clear ethical differentiation, victim dignity, and transparent source verification.',
  },
];

export const CONTENT_FORMATS: ContentFormatSpec[] = [
  {
    id: 'mini-documentary',
    name: 'Mini-Documentaries',
    duration: '8–12 minutes',
    cadenceRole: 'Wednesday Long-Form Anchor',
    platforms: 'YouTube Primary',
    description:
      'Complete four-movement narrative arcs balancing psychological discovery, ethical reflection, and human truth. Yields 2–3 short-form clips and cross-platform essays.',
    imagePath: '/src/assets/images/format_mini_doc_1796739912648.jpg',
    imageCaption: 'Fig. 1 — Long-form narrative archive and clinical reference study.',
  },
  {
    id: 'crowd-solve',
    name: 'Cold Case Crowd Solve',
    duration: 'Ongoing Series',
    cadenceRole: 'Community Investigation Cycle',
    platforms: 'YouTube + Community Posts',
    description:
      'Invites thoughtful viewer analysis on documented unresolved cases through introductions, vetted theory compilations, expert profiling, and factual updates without investigation interference.',
    imagePath: '/src/assets/images/format_crowd_solve_1796739908223.jpg',
    imageCaption: 'Fig. 2 — Regional archive maps and non-speculative timeline review.',
  },
  {
    id: 'psychology-minute',
    name: 'The Psychology Minute',
    duration: '60–90 seconds',
    cadenceRole: 'Sunday & Thursday Discovery Driver',
    platforms: 'YouTube Shorts, Reels, TikTok',
    description:
      'Concentrated behavioral insights—such as manipulation markers or cognitive mechanisms—extracted directly from long-form episode research for high-efficiency reach.',
    imagePath: '/src/assets/images/format_psych_minute_1796739909156.jpg',
    imageCaption: 'Fig. 3 — Focused behavioral refraction: one mechanism per micro-essay.',
  },
  {
    id: 'you-decide',
    name: 'Interactive You Decide Cases',
    duration: '3–5 minutes',
    cadenceRole: 'High-Engagement Poll Format',
    platforms: 'YouTube Polls + Social',
    description:
      'Structured pauses where viewers predict outcomes or evaluate trust signals before psychological analysis reveals the underlying behavioral principle.',
  },
  {
    id: 'behind-psychology',
    name: 'Behind the Psychology',
    duration: '30–90 seconds',
    cadenceRole: 'Weekly Transparency Brief',
    platforms: 'Community Posts, Stories, Threads',
    description:
      'Glimpses into source verification, ethical anonymization choices, and why specific cases are covered or declined—building institutional audience trust.',
  },
];

export const PRODUCTION_STACK = [
  {
    stage: '01. Script Development',
    tools: 'Gemini High-Thinking Architect, Claude / ChatGPT, Subscribr.AI',
    protocol:
      'AI drafts structured beats from verified sources; mandatory human editing enforces factual accuracy, psychological precision, pacing, and victim dignity.',
  },
  {
    stage: '02. Voice Generation',
    tools: 'ElevenLabs / Murf AI',
    protocol:
      'Warm timbre, clear enunciation, moderate pacing, subtle emotional range. Fixed documented voice settings with pause markers and breath cues.',
  },
  {
    stage: '03. Visual Creation',
    tools: '3D Mood Studio, Pictory, RunwayML, Leonardo AI, Artgrid / Pexels',
    protocol:
      'Atmospheric stock footage, abstract behavioral metaphors, and consistent muted color grading—never sensationalist crime-scene imagery.',
  },
  {
    stage: '04. Editing & Packaging',
    tools: 'Veed.io, CapCut, TubeMagic / TubeBuddy',
    protocol:
      'Saved brand typography templates, accessible captions, uniform audio loudness, and data-backed title/thumbnail curiosity testing.',
  },
];

export const ETHICAL_PILLARS = [
  {
    key: 'privacyProtection' as const,
    title: 'Privacy Protection',
    detail: 'Use role descriptors over unnecessary identification; anonymize tangential individuals and minors.',
  },
  {
    key: 'factualResponsibility' as const,
    title: 'Factual Responsibility',
    detail: 'Distinguish confirmed facts, disputed accounts, and psychological theory; cite verifiable sources.',
  },
  {
    key: 'victimDignity' as const,
    title: 'Victim Dignity',
    detail: 'Center humanity over trauma; omit gratuitous graphic detail; provide support resources.',
  },
  {
    key: 'emotionalResponsibility' as const,
    title: 'Emotional Responsibility',
    detail: 'Include clear content notices, mental health resources, and mindful viewing boundaries.',
  },
  {
    key: 'transparency' as const,
    title: 'Transparency',
    detail: 'State information limits openly, explain research methodology, and welcome ethical critique.',
  },
];

export const PSYCHOLOGICAL_FRAMEWORKS: PsychologicalFramework[] = [
  {
    id: 'fw-coercive-control',
    code: 'PSY-01',
    title: 'Coercive Control & Gradual Isolation Architecture',
    category: 'Relational Dynamic',
    summary:
      'Examines how non-physical patterns of micro-regulation, financial restriction, and social isolation erode autonomy long before an overt legal boundary is crossed.',
    clinicalContext:
      'Rooted in Evan Stark’s coercive control framework and attachment-disruption literature; clarifies why external observers often misread delayed departure.',
    ethicalGuardrail:
      'Never frame survivors as passive; emphasize adaptive survival responses and provide confidential support hotline citations.',
    recommendedFormat: 'mini-documentary',
    audienceFit: 'Psychology-Interested Adults (24–45) · Ethically-Conscious Viewers',
    keywords: ['coercive control', 'isolation', 'manipulation', 'domestic', 'trust', 'gaslighting', 'relationship'],
  },
  {
    id: 'fw-bystander-diffusion',
    code: 'PSY-02',
    title: 'Pluralistic Ignorance & Diffusion of Responsibility',
    category: 'Behavioral Mechanism',
    summary:
      'Explores why witnesses in ambiguous public or institutional settings freeze, look to social cues, and assume someone else has already intervened.',
    clinicalContext:
      'Darley & Latané’s five-stage intervention model, updated with modern workplace whistleblowing and digital-witnessing studies.',
    ethicalGuardrail:
      'Verify historical witness accounts rigorously (avoid myths like oversimplified urban legends) and highlight constructive intervention training.',
    recommendedFormat: 'you-decide',
    audienceFit: 'Criminology Enthusiasts (18–35) · General Psychology Readers',
    keywords: ['bystander', 'witness', 'silence', 'groupthink', 'institution', 'intervention', 'social'],
  },
  {
    id: 'fw-tunnel-vision',
    code: 'PSY-03',
    title: 'Investigative Tunnel Vision & Confirmation Bias',
    category: 'Forensic Bias',
    summary:
      'Analyzes how early working hypotheses in high-pressure inquiries inadvertently filter out exculpatory evidence and lead to wrongful focus.',
    clinicalContext:
      'Cognitive anchoring, belief perseverance, and Keith Findley’s forensic tunnel-vision research across cold case reviews.',
    ethicalGuardrail:
      'Separate documented procedural findings from speculation; never accuse private citizens or interfere with active legal proceedings.',
    recommendedFormat: 'crowd-solve',
    audienceFit: 'Criminology & Counseling Enthusiasts (18–35)',
    keywords: ['tunnel vision', 'bias', 'cold case', 'wrongful', 'interrogation', 'evidence', 'forensic'],
  },
  {
    id: 'fw-trust-exploitation',
    code: 'PSY-04',
    title: 'Manufactured Urgency & Authority Affinity Fraud',
    category: 'Behavioral Mechanism',
    summary:
      'Dissects how financial con artists exploit shared community identity, warmth, and time pressure to bypass analytical skepticism.',
    clinicalContext:
      'Cialdini’s authority/social-proof heuristics combined with emotional-arousal interference in prefrontal risk appraisal.',
    ethicalGuardrail:
      'Remove shame from fraud victims; demonstrate that high-intelligence individuals are specifically targeted through trust heuristics.',
    recommendedFormat: 'psychology-minute',
    audienceFit: 'Psychology-Interested Adults (24–45)',
    keywords: ['fraud', 'scam', 'con artist', 'trust', 'urgency', 'affinity', 'financial', 'deception'],
  },
  {
    id: 'fw-vicarious-resilience',
    code: 'PSY-05',
    title: 'Post-Traumatic Growth & Community Witnessing',
    category: 'Recovery & Resilience',
    summary:
      'Studies how ethical public storytelling, victim advocacy coalitions, and restorative documentation transform private grief into systemic prevention.',
    clinicalContext:
      'Tedeschi & Calhoun’s post-traumatic growth model alongside trauma-informed journalism standards.',
    ethicalGuardrail:
      'Avoid toxic positivity; acknowledge that recovery is non-linear and honor ongoing justice efforts without rushing emotional closure.',
    recommendedFormat: 'behind-psychology',
    audienceFit: 'Ethically-Conscious True Crime Viewers (25–55)',
    keywords: ['recovery', 'survivor', 'resilience', 'community', 'empathy', 'ethics', 'healing', 'justice'],
  },
  {
    id: 'fw-moral-disengagement',
    code: 'PSY-06',
    title: 'Moral Disengagement & Euphemistic Rationalization',
    category: 'Behavioral Mechanism',
    summary:
      'Explains the cognitive steps ordinary actors use to reframe harmful institutional or white-collar decisions as routine compliance.',
    clinicalContext:
      'Albert Bandura’s eight mechanisms of moral disengagement: euphemistic labeling, advantageous comparison, and displacement of responsibility.',
    ethicalGuardrail:
      'Explain psychological mechanisms clearly without ever excusing harm or diminishing personal accountability.',
    recommendedFormat: 'mini-documentary',
    audienceFit: 'Criminology Enthusiasts (18–35) · Psychology-Interested Adults',
    keywords: ['moral disengagement', 'white collar', 'rationalization', 'compliance', 'accountability', 'corporate'],
  },
];

export const INITIAL_EPISODES: EpisodeDossier[] = [
  {
    id: 'ep-001',
    code: 'ED-001',
    title: 'The Architecture of Borrowed Trust: Inside Affinity Deception',
    formatId: 'mini-documentary',
    status: 'Ethics Review',
    publishDay: 'Wednesday',
    targetAudience: 'Psychology-Interested Adults (24–45)',
    psychologicalThesis:
      'Financial deception rarely succeeds because victims are naive; it succeeds because perpetrators mirror legitimate community cues to lower analytical guard.',
    midStoryQuestion:
      'When someone shares your exact values and arrives through a trusted friend, what concrete pause would make you ask for verification?',
    pinnedQuestion:
      'Have you ever felt pressure to say yes quickly because questioning someone felt socially impolite? How do we balance warmth with discernment?',
    movements: {
      emotionalHook:
        'Imagine sitting in a neighborhood community hall where everyone knows your name, listening to a quiet, impeccably polite speaker who remembers your child’s graduation—and realizing three years later that the warmth itself was the instrument. Why do the sharpest, most compassionate people become the primary targets of affinity fraud?',
      psychologicalDiscovery:
        'Forensic psychologists call this the "halo of shared identity." When an individual enters through a trusted social circle, our brains shift from analytical risk assessment to relational reciprocity. Combined with subtle, manufactured urgency, the social cost of asking for third-party audits feels higher than the perceived financial risk—explaining the behavior without ever shifting blame onto those deceived.',
      ethicalReflection:
        'Mainstream coverage often reduces fraud cases to mockery, asking "How could they fall for it?" That framing deepens survivor silence and helps future schemes thrive. Ethical analysis asks a more protective question: what institutional safeguards and conversational habits make verification feel normal rather than accusatory?',
      humanTruth:
        'In the aftermath, seven affected families formed a regional financial-literacy circle that now briefs local retirees before major investments. Trust is not a flaw to be eradicated; when paired with transparent accountability, it becomes a community’s strongest defense.',
    },
    ethics: {
      privacyProtection: true,
      factualResponsibility: true,
      victimDignity: true,
      emotionalResponsibility: true,
      transparency: false,
    },
    sources: [
      {
        title: 'FINRA Investor Education Foundation — Affinity Fraud Behavioral Research',
        uri: 'https://www.finrafoundation.org/',
      },
      {
        title: 'American Psychological Association — Social Influence & Trust Heuristics',
        uri: 'https://www.apa.org/',
      },
    ],
    updatedAt: '2025-02-14',
  },
  {
    id: 'ep-002',
    code: 'ED-002',
    title: 'You Decide: The Silent Witness Effect in a Crowded Corridor',
    formatId: 'you-decide',
    status: 'Drafting',
    publishDay: 'Thursday',
    targetAudience: 'Criminology & Counseling Enthusiasts (18–35)',
    psychologicalThesis:
      'Ambiguity—not apathy—is the primary psychological driver behind bystander hesitation, and assigning a single specific role breaks the freeze within seconds.',
    midStoryQuestion:
      'Pause here: You hear a tense argument behind a half-closed office door while four coworkers glance up and look away. Would you step in, call security, or wait for a cue?',
    pinnedQuestion:
      'What is the difference between waiting for clarity and falling into pluralistic ignorance? Share a moment where one person speaking up changed the room.',
    movements: {
      emotionalHook:
        'Most of us believe we would act immediately if someone nearby needed help. Yet controlled behavioral studies show that adding just four calm bystanders drops intervention rates by more than half. Before we look at why, ask yourself what you would do in the next sixty seconds.',
      psychologicalDiscovery:
        'When a situation feels socially ambiguous, people scan nearby faces to interpret severity. Because everyone masks uncertainty with calm posture, each observer concludes no emergency exists—a feedback loop known as pluralistic ignorance.',
      ethicalReflection:
        'Instead of shaming bystanders after a crisis, prevention educators focus on direct delegation: naming one person, giving one clear task, and replacing vague alarm with concrete action.',
      humanTruth:
        'Courage in uncertain rooms is rarely dramatic; most often it begins with a single quiet question: "Are you safe right now?"',
    },
    ethics: {
      privacyProtection: true,
      factualResponsibility: true,
      victimDignity: true,
      emotionalResponsibility: false,
      transparency: true,
    },
    sources: [],
    updatedAt: '2025-02-11',
  },
  {
    id: 'ep-003',
    code: 'ED-003',
    title: 'Three Micro-Signals of Manufactured Urgency',
    formatId: 'psychology-minute',
    status: 'Ready',
    publishDay: 'Sunday',
    targetAudience: 'Ethically-Conscious True Crime Viewers (25–55)',
    psychologicalThesis:
      'Manipulative urgency narrows working memory deliberately; naming the pacing tactic restores prefrontal decision space.',
    midStoryQuestion:
      'Notice the sentence: "If you care about this, decide tonight." What emotion is being leveraged?',
    pinnedQuestion:
      'What phrase do you use when you need twenty-four hours to think before agreeing to a high-stakes request?',
    movements: {
      emotionalHook:
        'Have you noticed how genuine emergencies welcome a second pair of eyes, while manipulative urgency insists you keep the decision quiet and immediate?',
      psychologicalDiscovery:
        'Artificial time compression triggers acute stress arousal, which temporarily dampens deliberative skepticism. Three markers recur across documented cases: secrecy framing, moral guilt for pausing, and shifting deadlines.',
      ethicalReflection:
        'Recognizing pacing tactics protects everyday relationships without turning healthy openness into cynicism.',
      humanTruth:
        'Any legitimate opportunity or healthy relationship can survive a calm twenty-four-hour pause.',
    },
    ethics: {
      privacyProtection: true,
      factualResponsibility: true,
      victimDignity: true,
      emotionalResponsibility: true,
      transparency: true,
    },
    sources: [],
    updatedAt: '2025-02-08',
  },
];

export const INITIAL_LAUNCH_MILESTONES: LaunchMilestone[] = [
  { id: 'm1-1', month: 1, phaseTitle: 'Month One: Foundation', task: 'Develop comprehensive editorial branding & typography guidelines', completed: true },
  { id: 'm1-2', month: 1, phaseTitle: 'Month One: Foundation', task: 'Establish visual mood boards and muted color-grading LUT presets', completed: true },
  { id: 'm1-3', month: 1, phaseTitle: 'Month One: Foundation', task: 'Test faceless narrator voice profiles with sample audience panel', completed: false },
  { id: 'm1-4', month: 1, phaseTitle: 'Month One: Foundation', task: 'Produce 3–5 pilot episodes for pacing and ethical review', completed: false },
  { id: 'm2-1', month: 2, phaseTitle: 'Month Two: Launch & Testing', task: 'Publish 10-episode launch slate on Sunday / Wednesday / Thursday schedule', completed: false },
  { id: 'm2-2', month: 2, phaseTitle: 'Month Two: Launch & Testing', task: 'Analyze retention curves for Movement One hook drop-offs', completed: false },
  { id: 'm2-3', month: 2, phaseTitle: 'Month Two: Launch & Testing', task: 'Respond personally to every early comment with empathetic rigor', completed: false },
  { id: 'm3-1', month: 3, phaseTitle: 'Month Three: Iteration & Expansion', task: 'Launch first Interactive You Decide episode with community polling', completed: false },
  { id: 'm3-2', month: 3, phaseTitle: 'Month Three: Iteration & Expansion', task: 'Scale top-converting formats and establish cross-platform repurposing funnel', completed: false },
];

export const INITIAL_BRAND_CHECKLIST: BrandChecklistItem[] = [
  { id: 'bc-a1', pillar: 'Audio', label: 'Identical documented voice settings & warm timbre applied', checked: true },
  { id: 'bc-a2', pillar: 'Audio', label: 'Consistent intro motif appears within first 5 seconds', checked: true },
  { id: 'bc-a3', pillar: 'Audio', label: 'Uniform loudness levels (-14 LUFS) and gentle room tone', checked: false },
  { id: 'bc-v1', pillar: 'Visual', label: 'Brand color-grading preset applied across all b-roll', checked: true },
  { id: 'bc-v2', pillar: 'Visual', label: 'Editorial serif/sans typography and calm transition timing', checked: true },
  { id: 'bc-v3', pillar: 'Visual', label: 'Mobile-legible thumbnail framing without sensational gore', checked: false },
  { id: 'bc-c1', pillar: 'Content', label: 'Signature tagline included in description and outro', checked: true },
  { id: 'bc-c2', pillar: 'Content', label: 'Closes with a moral reflection question & source citations', checked: false },
  { id: 'bc-m1', pillar: 'Community', label: 'Weekly Behind the Psychology transparency note drafted', checked: false },
  { id: 'bc-m2', pillar: 'Community', label: 'Pinned discussion prompt prepared for comment engagement', checked: true },
];

export const MOOD_PRESETS: MoodPreset[] = [
  {
    id: 'midnight-reflection',
    name: 'Midnight Reflection',
    subtitle: 'Primary Mini-Documentary Grade',
    keyColor: '#E8B87D',
    fillColor: '#5B7699',
    groundColor: '#26211D',
    fogColor: '#181B20',
    keyIntensity: 2.3,
    fillIntensity: 0.75,
    lampGlow: '#F5C478',
    gradeNotes: 'Warm tungsten brass pool contrasting against cool rainy slate shadows. Ideal for Movement One & Two.',
    paletteSwatches: ['#181B20', '#2E3A4A', '#8C6239', '#E8B87D'],
  },
  {
    id: 'warm-empathy',
    name: 'Warm Empathy',
    subtitle: 'Movement Four: Human Truth',
    keyColor: '#F2C99A',
    fillColor: '#A99C8E',
    groundColor: '#3B2F26',
    fogColor: '#28221E',
    keyIntensity: 2.5,
    fillIntensity: 0.95,
    lampGlow: '#FFD9A8',
    gradeNotes: 'Soft late-afternoon parchment warmth with gentle shadow falloff for survivor resilience and resolution.',
    paletteSwatches: ['#28221E', '#5E4B3E', '#B58D67', '#F2C99A'],
  },
  {
    id: 'clinical-inquiry',
    name: 'Clinical Inquiry',
    subtitle: 'Psychology Minute & Analysis',
    keyColor: '#EAE4D8',
    fillColor: '#6C849E',
    groundColor: '#293038',
    fogColor: '#1F252C',
    keyIntensity: 2.1,
    fillIntensity: 1.0,
    lampGlow: '#D8E3EC',
    gradeNotes: 'Crisp, neutral archival daylight balance for presenting peer-reviewed psychological frameworks clearly.',
    paletteSwatches: ['#1F252C', '#415263', '#8FA2B2', '#EAE4D8'],
  },
  {
    id: 'cold-case-dusk',
    name: 'Cold Case Dusk',
    subtitle: 'Crowd Solve Series Atmosphere',
    keyColor: '#D69A6C',
    fillColor: '#3E536E',
    groundColor: '#1C1E22',
    fogColor: '#13161B',
    keyIntensity: 1.9,
    fillIntensity: 0.65,
    lampGlow: '#DF9B64',
    gradeNotes: 'Deep twilight slate with restrained amber accent light to convey unresolved mystery without melodrama.',
    paletteSwatches: ['#13161B', '#28364A', '#7A543E', '#D69A6C'],
  },
];
