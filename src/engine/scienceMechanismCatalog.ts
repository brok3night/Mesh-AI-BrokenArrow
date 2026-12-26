import { AspectType } from '../types/lexicon';

export type ScienceDomain =
  | 'optics_vision'
  | 'acoustics_hearing'
  | 'thermodynamics_fluids'
  | 'electromagnetism_circuits'
  | 'biology_physiology'
  | 'earth_water_cycle'
  | 'ecology_photosynthesis'
  | 'cybernetics_epistemology';

export interface ScienceMechanismEdge {
  source: string;
  target: string;
  aspect: AspectType;
  targetAspect?: AspectType;
  domain: ScienceDomain;
  bidirectional?: boolean;
  reason: string;
}

export const SCIENCE_DOMAIN_LABELS: Record<ScienceDomain, string> = {
  optics_vision: 'Optics & Vision',
  acoustics_hearing: 'Acoustics & Hearing',
  thermodynamics_fluids: 'Thermodynamics & Fluids',
  electromagnetism_circuits: 'Electromagnetism & Circuits',
  biology_physiology: 'Biology & Physiology',
  earth_water_cycle: 'Earth & Water Cycle',
  ecology_photosynthesis: 'Photosynthesis & Ecology',
  cybernetics_epistemology: 'Cybernetics & Epistemology',
};

function tagDomain(
  domain: ScienceDomain,
  entries: Array<Omit<ScienceMechanismEdge, 'domain'>>
): ScienceMechanismEdge[] {
  return entries.map((e) => ({ ...e, domain }));
}

/**
 * Verified online-science causal mechanism edges strictly linking EXISTING closed-vocabulary
 * terms. Zero new terms are ever added; runtime mining filters strictly to nodes already
 * present in the target mesh's wordMap.
 */
export const SCIENCE_MECHANISM_EDGES: ScienceMechanismEdge[] = [
  ...tagDomain('optics_vision', [
    { source: 'photon', target: 'light', aspect: 'genus', reason: 'Photons are the discrete electromagnetic quanta composing light.' },
    { source: 'light', target: 'wave', aspect: 'genus', reason: 'Light propagates as a transverse electromagnetic wave carrying energy and phase.' },
    { source: 'light', target: 'wavelength', aspect: 'modifier', reason: 'Wavelength determines light frequency, refraction angle, and perceived color.' },
    { source: 'wavelength', target: 'color', aspect: 'causal', reason: 'Distinct visible wavelengths stimulate cone pathways perceived as color.' },
    { source: 'wavelength', target: 'spectrum', aspect: 'actant', reason: 'Continuous ordering of wavelengths forms the electromagnetic spectrum.' },
    { source: 'light', target: 'lens', aspect: 'actant', reason: 'Incoming light enters the lens where refractive curvature bends its path.' },
    { source: 'lens', target: 'refract', aspect: 'causal', reason: 'A lens refracts rays by changing propagation speed across curved media.' },
    { source: 'refract', target: 'focus', aspect: 'causal', reason: 'Refraction converges diverging rays onto a focal plane.' },
    { source: 'focus', target: 'retina', aspect: 'actant', reason: 'Optical accommodation focuses sharp images onto the retina.' },
    { source: 'eye', target: 'lens', aspect: 'instrument', reason: 'The eye uses its adjustable lens to fine-tune focal distance.' },
    { source: 'eye', target: 'retina', aspect: 'instrument', reason: 'The eye projects focused light onto retinal photoreceptor layers.' },
    { source: 'retina', target: 'transduce', aspect: 'causal', reason: 'Retinal photoreceptors phototransduce photon energy into membrane potential shifts.' },
    { source: 'transduce', target: 'signal', aspect: 'causal', reason: 'Transduction converts physical energy into electrochemical neural signals.' },
    { source: 'retina', target: 'nerve', aspect: 'causal', reason: 'Retinal ganglion cells bundle signals into the optic nerve.' },
    { source: 'nerve', target: 'neuron', aspect: 'genus', reason: 'Nerves are bundled axons of signaling neurons.' },
    { source: 'neuron', target: 'synapse', aspect: 'instrument', reason: 'Neurons transmit impulses across synapses via chemical and electrical coupling.' },
    { source: 'synapse', target: 'cortex', aspect: 'actant', reason: 'Thalamic and synaptic relays project encoded signals to sensory cortex.' },
    { source: 'cortex', target: 'brain', aspect: 'genus', reason: 'The cortex forms the folded outer processing layer of the brain.' },
    { source: 'cortex', target: 'perception', aspect: 'causal', reason: 'Primary and association cortex reconstruct features into coherent perception.' },
    { source: 'perception', target: 'memory', aspect: 'causal', reason: 'Salient perceptions undergo synaptic consolidation into long-term memory.' },
    { source: 'memory', target: 'plasticity', aspect: 'instrument', reason: 'Memory encoding and recall rely on synaptic plasticity across neural circuits.' },
    { source: 'opaque', target: 'shadow', aspect: 'causal', reason: 'Opaque barriers absorb or block rays, casting a shadow region.' },
    { source: 'mirror', target: 'reflect', aspect: 'causal', reason: 'Smooth mirror surfaces specularly reflect incident light waves.' },
    { source: 'prism', target: 'refract', aspect: 'causal', reason: 'A prism refracts each wavelength by a different angle.' },
    { source: 'prism', target: 'spectrum', aspect: 'causal', reason: 'Differential refraction in a prism separates white light into its spectrum.' },
    { source: 'wave', target: 'diffraction', aspect: 'causal', reason: 'Waves bend and spread around edges or apertures through diffraction.' },
    { source: 'wave', target: 'interference', aspect: 'causal', reason: 'Overlapping coherent waves produce constructive and destructive interference.' },
    { source: 'light', target: 'scatter', aspect: 'causal', reason: 'Small particles scatter shorter wavelengths more strongly than longer ones.' },
    { source: 'light', target: 'blind', aspect: 'modifier', reason: 'Absence of light transmission or retinal transduction produces blindness.' },
    { source: 'see', target: 'perception', aspect: 'causal', reason: 'Seeing couples optical capture with cortical visual perception.' },
  ]),

  ...tagDomain('acoustics_hearing', [
    { source: 'vibrate', target: 'vibration', aspect: 'causal', reason: 'Rapid oscillatory motion generates mechanical vibration.' },
    { source: 'vibration', target: 'wave', aspect: 'causal', reason: 'Vibrating surfaces compress and rarefy surrounding media as pressure waves.' },
    { source: 'wave', target: 'sound', aspect: 'causal', reason: 'Longitudinal mechanical pressure waves through a medium constitute sound.' },
    { source: 'sound', target: 'frequency', aspect: 'modifier', reason: 'Acoustic frequency (oscillation rate) determines perceived pitch.' },
    { source: 'sound', target: 'amplitude', aspect: 'modifier', reason: 'Acoustic wave amplitude determines energy intensity and loudness.' },
    { source: 'amplitude', target: 'loud', aspect: 'causal', reason: 'Greater pressure wave amplitude yields louder auditory sensation.' },
    { source: 'atmosphere', target: 'sound', aspect: 'instrument', reason: 'Atmospheric gas molecules provide the elastic medium that carries sound.' },
    { source: 'sound', target: 'ear', aspect: 'actant', reason: 'Acoustic pressure waves enter the ear canal to drive the tympanic membrane.' },
    { source: 'ear', target: 'membrane', aspect: 'instrument', reason: 'The ear captures oscillating air pressure using its vibrating membrane.' },
    { source: 'membrane', target: 'fluid', aspect: 'causal', reason: 'Amplified membrane motion drives pressure waves inside inner-ear fluid.' },
    { source: 'fluid', target: 'nerve', aspect: 'causal', reason: 'Cochlear fluid ripples bend mechanoreceptors that fire auditory nerve signals.' },
    { source: 'nerve', target: 'decode', aspect: 'causal', reason: 'Central pathways decode frequency, amplitude, and timing from nerve spikes.' },
    { source: 'decode', target: 'hear', aspect: 'causal', reason: 'Neural decoding of auditory spikes yields conscious hearing.' },
    { source: 'sound', target: 'echo', aspect: 'causal', reason: 'Delayed reflection of sound off hard surfaces produces an echo.' },
    { source: 'frequency', target: 'resonance', aspect: 'causal', reason: 'Driving a system at its natural frequency amplifies oscillation via resonance.' },
    { source: 'resonance', target: 'harmony', aspect: 'causal', reason: 'Integer-ratio resonant frequencies reinforce each other as harmony.' },
    { source: 'sound', target: 'dampen', aspect: 'modifier', reason: 'Dissipative media absorb wave energy and dampen acoustic amplitude.' },
    { source: 'noise', target: 'signal', aspect: 'modifier', bidirectional: true, reason: 'Random noise competes with structured acoustic signal during decoding.' },
    { source: 'hear', target: 'deaf', aspect: 'modifier', reason: 'Interrupted mechanical transfer or nerve transduction disrupts hearing into deafness.' },
  ]),

  ...tagDomain('thermodynamics_fluids', [
    { source: 'heat', target: 'temperature', aspect: 'causal', reason: 'Net heat transfer alters internal kinetic energy, changing temperature.' },
    { source: 'temperature', target: 'kinetic', aspect: 'modifier', reason: 'Temperature measures average microscopic kinetic energy of particles.' },
    { source: 'kinetic', target: 'energy', aspect: 'genus', reason: 'Kinetic energy is energy carried by particle or body motion.' },
    { source: 'heat', target: 'expand', aspect: 'causal', reason: 'Higher thermal agitation increases average particle spacing and expands volume.' },
    { source: 'expand', target: 'volume', aspect: 'causal', reason: 'Thermal expansion increases the three-dimensional volume occupied by matter.' },
    { source: 'pressure', target: 'volume', aspect: 'modifier', bidirectional: true, reason: 'Under equations of state (PV = nRT), pressure and volume couple inversely at fixed temperature.' },
    { source: 'pressure', target: 'flow', aspect: 'causal', reason: 'Pressure gradients drive bulk directional flow of liquids and gases.' },
    { source: 'gradient', target: 'flux', aspect: 'causal', reason: 'Spatial gradients of temperature, pressure, or concentration drive dissipative flux.' },
    { source: 'heat', target: 'convection', aspect: 'causal', reason: 'Uneven heating creates density differences driving buoyant convection currents.' },
    { source: 'convection', target: 'flow', aspect: 'instrument', reason: 'Convection transfers thermal energy via macroscopic fluid flow.' },
    { source: 'heat', target: 'radiation', aspect: 'causal', reason: 'Warm bodies emit thermal energy as electromagnetic radiation even in vacuum.' },
    { source: 'radiation', target: 'vacuum', aspect: 'instrument', reason: 'Unlike conduction or convection, radiation transfers heat directly across vacuum.' },
    { source: 'conductor', target: 'conduct', aspect: 'causal', reason: 'Conductors allow rapid transfer of thermal or electric energy through coupled carriers.' },
    { source: 'insulator', target: 'conduct', aspect: 'modifier', reason: 'Insulators resist charge or heat flow by suppressing free carrier conduction.' },
    { source: 'solid', target: 'melt', aspect: 'causal', reason: 'Adding latent heat at the melting point breaks rigid solid bonds.' },
    { source: 'melt', target: 'liquid', aspect: 'causal', reason: 'Melting transitions matter from ordered solid phase into flowing liquid phase.' },
    { source: 'liquid', target: 'evaporate', aspect: 'causal', reason: 'Surface molecules with enough kinetic energy escape liquid phase via evaporation.' },
    { source: 'evaporate', target: 'vapor', aspect: 'causal', reason: 'Evaporation converts liquid into gaseous vapor.' },
    { source: 'vapor', target: 'condense', aspect: 'causal', reason: 'Cooling removes latent heat from vapor, triggering condensation.' },
    { source: 'condense', target: 'liquid', aspect: 'causal', reason: 'Condensation returns vapor back to clustered liquid droplets.' },
    { source: 'liquid', target: 'freeze', aspect: 'causal', reason: 'Removing thermal energy slows particles until crystallization freezes the liquid.' },
    { source: 'entropy', target: 'disorder', aspect: 'genus', reason: 'Entropy quantifies multiplicity of accessible microstates and thermodynamic disorder.' },
    { source: 'entropy', target: 'irreversible', aspect: 'causal', reason: 'Spontaneous entropy growth renders macroscopic heat flow irreversible.' },
    { source: 'entropy', target: 'equilibrium', aspect: 'actant', reason: 'Isolated systems evolve toward maximum entropy at static equilibrium.' },
    { source: 'conservation', target: 'energy', aspect: 'actant', reason: 'Conservation laws require total energy to persist through transformation.' },
    { source: 'friction', target: 'heat', aspect: 'causal', reason: 'Sliding friction dissipates organized mechanical energy into thermal heat.' },
    { source: 'friction', target: 'drag', aspect: 'genus', reason: 'Fluid drag acts as viscous and pressure friction opposing motion.' },
    { source: 'viscous', target: 'turbulence', aspect: 'modifier', bidirectional: true, reason: 'High inertia relative to viscosity shifts laminar flow into turbulence.' },
    { source: 'density', target: 'buoyancy', aspect: 'causal', reason: 'Density contrast inside a fluid under gravity generates upward buoyancy force.' },
  ]),

  ...tagDomain('electromagnetism_circuits', [
    { source: 'atom', target: 'electron', aspect: 'instrument', reason: 'Atoms host negatively charged electrons surrounding the nucleus.' },
    { source: 'atom', target: 'proton', aspect: 'instrument', reason: 'Atomic nuclei contain positively charged protons balancing electron charge.' },
    { source: 'electron', target: 'charge', aspect: 'causal', reason: 'Electrons carry quantized negative electric charge.' },
    { source: 'proton', target: 'charge', aspect: 'causal', reason: 'Protons carry quantized positive electric charge.' },
    { source: 'charge', target: 'electric', aspect: 'causal', reason: 'Separated or moving electric charges establish electric fields and voltage.' },
    { source: 'charge', target: 'ion', aspect: 'causal', reason: 'Gaining or losing electrons converts a neutral atom into a charged ion.' },
    { source: 'electric', target: 'current', aspect: 'causal', reason: 'Electric potential difference drives charge drift as electric current.' },
    { source: 'circuit', target: 'current', aspect: 'instrument', reason: 'Closed conductive circuits sustain continuous loops of electric current.' },
    { source: 'current', target: 'coil', aspect: 'actant', reason: 'Current routed through a wire coil concentrates its magnetic field.' },
    { source: 'coil', target: 'magnetic', aspect: 'causal', reason: 'Looped moving charges generate an organized magnetic field.' },
    { source: 'magnet', target: 'pole', aspect: 'instrument', reason: 'Every magnet exhibits paired north and south magnetic poles.' },
    { source: 'magnetic', target: 'field', aspect: 'causal', reason: 'Magnetic interactions propagate continuously through vector fields in space.' },
    { source: 'pole', target: 'attract', aspect: 'causal', reason: 'Opposite poles attract while like poles repel via electromagnetic force.' },
    { source: 'pole', target: 'repel', aspect: 'causal', reason: 'Like poles exert mutual repulsive electromagnetic force.' },
    { source: 'field', target: 'force', aspect: 'causal', reason: 'Electric and magnetic fields exert Lorentz forces directly on charges.' },
    { source: 'force', target: 'motion', aspect: 'causal', reason: 'Unbalanced net force accelerates mass, generating mechanical motion.' },
    { source: 'engine', target: 'work', aspect: 'causal', reason: 'Engines convert thermal or electrical energy into directed mechanical work.' },
    { source: 'work', target: 'power', aspect: 'causal', reason: 'Rate of performing work per unit time defines physical power.' },
    { source: 'spark', target: 'lightning', aspect: 'genus', reason: 'Lightning is a large-scale atmospheric electrostatic discharge spark.' },
    { source: 'lightning', target: 'plasma', aspect: 'causal', reason: 'Extreme discharge voltage ionizes air into glowing conductive plasma.' },
    { source: 'lightning', target: 'thunder', aspect: 'causal', reason: 'Rapid plasma heating expands air explosively, emitting thunder shock waves.' },
    { source: 'quantum', target: 'superposition', aspect: 'instrument', reason: 'Quantum states can occupy linear superpositions until measured or coupled.' },
  ]),

  ...tagDomain('biology_physiology', [
    { source: 'cell', target: 'membrane', aspect: 'instrument', reason: 'Every living cell encloses its cytoplasm inside a selective lipid membrane.' },
    { source: 'membrane', target: 'osmosis', aspect: 'instrument', reason: 'Semipermeable membranes drive passive water balance via osmosis.' },
    { source: 'glucose', target: 'respiration', aspect: 'actant', reason: 'Cells oxidize glucose fuel during cellular respiration to release usable energy.' },
    { source: 'enzyme', target: 'catalyst', aspect: 'genus', reason: 'Enzymes are specialized protein catalysts that accelerate biochemical reactions.' },
    { source: 'protein', target: 'enzyme', aspect: 'genus', reason: 'Folded amino-acid proteins form enzymatic catalytic machinery.' },
    { source: 'catalyst', target: 'reaction', aspect: 'causal', reason: 'Catalysts lower activation barriers, accelerating chemical reaction rates.' },
    { source: 'chemical', target: 'bond', aspect: 'instrument', reason: 'Chemical reactions break and rearrange molecular electron bonds.' },
    { source: 'oxygen', target: 'respiration', aspect: 'actant', reason: 'Aerobic cellular respiration uses oxygen to extract energy from glucose.' },
    { source: 'respiration', target: 'metabolism', aspect: 'genus', reason: 'Respiration powers the integrated reaction network of cellular metabolism.' },
    { source: 'metabolism', target: 'homeostasis', aspect: 'causal', reason: 'Metabolic regulation continuously supplies energy to preserve homeostasis.' },
    { source: 'lung', target: 'oxygen', aspect: 'instrument', reason: 'Lungs diffuse inhaled atmospheric oxygen into pulmonary blood.' },
    { source: 'lung', target: 'carbon', aspect: 'causal', reason: 'Lungs expel metabolic carbon dioxide waste out of venous blood.' },
    { source: 'inhale', target: 'breath', aspect: 'causal', reason: 'Inhalation draws fresh oxygen-bearing air into lung alveoli.' },
    { source: 'exhale', target: 'carbon', aspect: 'causal', reason: 'Exhalation clears accumulated carbon dioxide to maintain blood balance.' },
    { source: 'heart', target: 'blood', aspect: 'actant', reason: 'The muscular heart pumps pressurized blood through systemic and pulmonary loops.' },
    { source: 'heart', target: 'valve', aspect: 'instrument', reason: 'Cardiac valves enforce strictly one-way blood circulation.' },
    { source: 'blood', target: 'circulate', aspect: 'causal', reason: 'Blood circulates oxygen, glucose, hormones, and waste between organs.' },
    { source: 'vessel', target: 'blood', aspect: 'instrument', reason: 'Vascular vessels channel and regulate directional blood flow.' },
    { source: 'blood', target: 'muscle', aspect: 'causal', reason: 'Capillary blood supplies oxygen and glucose fueling muscle contraction.' },
    { source: 'muscle', target: 'contract', aspect: 'causal', reason: 'Motor impulses trigger chemical sliding contraction inside muscle fibers.' },
    { source: 'muscle', target: 'bone', aspect: 'actant', reason: 'Contracting muscles pull across skeletal bones to create torque.' },
    { source: 'bone', target: 'joint', aspect: 'instrument', reason: 'Bones articulate at joints forming biological mechanical levers.' },
    { source: 'joint', target: 'lever', aspect: 'genus', reason: 'Skeletal joints act as fulcrums converting muscle force into lever motion.' },
    { source: 'spine', target: 'nerve', aspect: 'instrument', reason: 'The spine shields and routes ascending and descending neural tracts.' },
    { source: 'nerve', target: 'impulse', aspect: 'causal', reason: 'Excitable nerve axons carry electrochemical action-potential impulses.' },
    { source: 'impulse', target: 'reflex', aspect: 'causal', reason: 'Spinal feedback arcs trigger rapid automatic reflex responses.' },
    { source: 'hormone', target: 'homeostasis', aspect: 'causal', reason: 'Circulating chemical hormones coordinate slow systemic homeostasis.' },
    { source: 'gene', target: 'protein', aspect: 'causal', reason: 'Encoded genes direct cellular synthesis of structural and enzymatic proteins.' },
    { source: 'mutation', target: 'evolve', aspect: 'causal', reason: 'Heritable gene mutations supply variation acted upon during evolution.' },
    { source: 'heredity', target: 'gene', aspect: 'instrument', reason: 'Heredity transmits encoded gene sequences across generations.' },
    { source: 'sense', target: 'sensor', aspect: 'instrument', reason: 'Biological and engineered sensing relies on specialized stimulus sensors.' },
    { source: 'brain', target: 'homeostasis', aspect: 'causal', bidirectional: true, reason: 'The brain monitors chemical sensors to adjust breath, heart rate, and homeostasis.' },
  ]),

  ...tagDomain('earth_water_cycle', [
    { source: 'sun', target: 'radiate', aspect: 'causal', reason: 'Solar fusion radiates light and thermal energy powering Earth climate cycles.' },
    { source: 'sun', target: 'ocean', aspect: 'causal', reason: 'Solar radiation warms surface ocean water, fueling evaporation.' },
    { source: 'ocean', target: 'evaporate', aspect: 'causal', reason: 'Heated surface oceans continuously evaporate liquid water into vapor.' },
    { source: 'evaporate', target: 'cloud', aspect: 'causal', reason: 'Rising moist vapor cools at altitude and condenses into clouds.' },
    { source: 'cloud', target: 'condense', aspect: 'instrument', reason: 'Clouds form when cooled vapor condenses onto airborne particles.' },
    { source: 'condense', target: 'droplet', aspect: 'causal', reason: 'Condensation grows suspended liquid droplets inside clouds.' },
    { source: 'droplet', target: 'rain', aspect: 'causal', reason: 'Coalesced droplets become too heavy for updrafts and fall as rain.' },
    { source: 'gravity', target: 'rain', aspect: 'causal', reason: 'Gravity pulls condensed precipitation downward to the surface.' },
    { source: 'gravity', target: 'river', aspect: 'causal', reason: 'Gravity channels runoff downhill through branching river networks.' },
    { source: 'river', target: 'ocean', aspect: 'causal', reason: 'Rivers return freshwater and dissolved minerals back to the ocean loop.' },
    { source: 'altitude', target: 'temperature', aspect: 'modifier', reason: 'Higher altitude lower air pressure reduces ambient air temperature.' },
    { source: 'wind', target: 'climate', aspect: 'causal', reason: 'Pressure-driven winds redistribute heat and moisture across climates.' },
    { source: 'storm', target: 'lightning', aspect: 'causal', reason: 'Turbulent ice-particle collisions inside storms separate electrical charge.' },
    { source: 'rain', target: 'erode', aspect: 'causal', reason: 'Flowing water and wind chemically and mechanically erode rock into soil.' },
    { source: 'erode', target: 'sand', aspect: 'causal', reason: 'Long-term erosion breaks mineral rock down into sand and sediment.' },
    { source: 'planet', target: 'orbit', aspect: 'causal', reason: 'Mutual gravitational attraction holds planets in curved orbital paths.' },
    { source: 'gravity', target: 'orbit', aspect: 'causal', reason: 'Central gravitational force bends inertial velocity into closed orbits.' },
    { source: 'moon', target: 'ocean', aspect: 'causal', reason: 'Lunar gravitational gradients modulate rhythmic ocean tides.' },
  ]),

  ...tagDomain('ecology_photosynthesis', [
    { source: 'sun', target: 'photosynthesis', aspect: 'causal', reason: 'Sunlight supplies photon energy driving photosynthetic carbon fixation.' },
    { source: 'light', target: 'photosynthesis', aspect: 'instrument', reason: 'Absorbed light powers electron transport inside leaf chloroplasts.' },
    { source: 'leaf', target: 'photosynthesis', aspect: 'instrument', reason: 'Leaves expose broad pigment-rich surfaces to capture light and carbon.' },
    { source: 'root', target: 'soil', aspect: 'actant', reason: 'Roots anchor plants and extract water and dissolved minerals from soil.' },
    { source: 'root', target: 'water', aspect: 'causal', reason: 'Osmotic gradients draw soil water upward through root vascular tissue.' },
    { source: 'photosynthesis', target: 'glucose', aspect: 'causal', reason: 'Photosynthesis converts light, water, and carbon into stored glucose energy.' },
    { source: 'photosynthesis', target: 'oxygen', aspect: 'causal', reason: 'Splitting water during photosynthesis releases free oxygen into air.' },
    { source: 'carbon', target: 'photosynthesis', aspect: 'actant', reason: 'Atmospheric carbon dioxide supplies the carbon atoms fixed into sugars.' },
    { source: 'glucose', target: 'grow', aspect: 'causal', reason: 'Metabolized glucose supplies structural matter and energy for plant growth.' },
    { source: 'flower', target: 'pollen', aspect: 'instrument', reason: 'Flowers present pollen and nectar to attract animal pollinators.' },
    { source: 'nectar', target: 'insect', aspect: 'actant', reason: 'Sweet floral nectar rewards insects that transfer pollen between blooms.' },
    { source: 'pollen', target: 'seed', aspect: 'causal', reason: 'Successful pollination fertilizes ovules that develop into seeds.' },
    { source: 'seed', target: 'fruit', aspect: 'modifier', reason: 'Fruits protect and disperse mature seeds across habitats.' },
    { source: 'forest', target: 'ecosystem', aspect: 'genus', reason: 'Forests operate as layered multi-species ecosystems.' },
    { source: 'ecosystem', target: 'trophic', aspect: 'instrument', reason: 'Energy flows upward through interconnected trophic producer-consumer levels.' },
    { source: 'predator', target: 'prey', aspect: 'actant', bidirectional: true, reason: 'Predator-prey coupling forms dynamic population feedback oscillations.' },
    { source: 'fungus', target: 'decay', aspect: 'causal', reason: 'Decomposer fungi and bacteria break dead organic matter into soil nutrients.' },
    { source: 'bacteria', target: 'decay', aspect: 'causal', reason: 'Microbial bacteria recycle carbon and nitrogen during organic decay.' },
    { source: 'decay', target: 'nutrient', aspect: 'causal', reason: 'Decomposition restores soluble mineral nutrients back to soil roots.' },
    { source: 'nutrient', target: 'soil', aspect: 'actant', reason: 'Recycled nutrients replenish fertile soil sustaining primary producers.' },
  ]),

  ...tagDomain('cybernetics_epistemology', [
    { source: 'sensor', target: 'signal', aspect: 'causal', reason: 'Sensors transduce physical disturbances into measurable signals.' },
    { source: 'signal', target: 'encode', aspect: 'causal', reason: 'Communication channels encode physical signals into structured symbols or data.' },
    { source: 'encode', target: 'information', aspect: 'causal', reason: 'Structured encoding reduces uncertainty to carry quantifiable information.' },
    { source: 'information', target: 'decode', aspect: 'actant', reason: 'Receivers decode encoded information back into actionable signals.' },
    { source: 'feedback', target: 'loop', aspect: 'genus', reason: 'Feedback routes system output back as a regulating input loop.' },
    { source: 'cybernetics', target: 'feedback', aspect: 'instrument', reason: 'Cybernetics analyzes control and communication through circular feedback.' },
    { source: 'feedback', target: 'homeostasis', aspect: 'causal', reason: 'Negative feedback dampens deviations to preserve active homeostasis.' },
    { source: 'recursion', target: 'feedback', aspect: 'modifier', bidirectional: true, reason: 'Self-referential recursion parallels circular feedback across symbolic layers.' },
    { source: 'nonlinear', target: 'emergence', aspect: 'causal', reason: 'Nonlinear interactions among coupled units yield macro-scale emergence.' },
    { source: 'dynamic', target: 'system', aspect: 'modifier', reason: 'Coupled rates and delays form evolving nonlinear dynamic systems.' },
    { source: 'autopoiesis', target: 'boundary', aspect: 'instrument', reason: 'Autopoietic living systems continuously regenerate their own enclosing boundary.' },
    { source: 'hypothesis', target: 'experiment', aspect: 'actant', reason: 'Testable hypotheses guide controlled empirical experiments.' },
    { source: 'experiment', target: 'evidence', aspect: 'causal', reason: 'Reproducible experiments produce empirical evidence supporting or falsifying models.' },
    { source: 'evidence', target: 'inference', aspect: 'causal', reason: 'Empirical evidence constrains inductive and deductive inference.' },
    { source: 'induction', target: 'hypothesis', aspect: 'causal', reason: 'Inductive generalization extracts candidate hypotheses from observations.' },
    { source: 'deduction', target: 'proof', aspect: 'causal', reason: 'Valid deduction derives logically guaranteed conclusions and proofs.' },
    { source: 'premise', target: 'deduction', aspect: 'actant', reason: 'Deductive arguments operate strictly from stated axioms and premises.' },
    { source: 'logic', target: 'valid', aspect: 'causal', reason: 'Formal logic checks whether inference preserves truth validity.' },
    { source: 'contradiction', target: 'paradox', aspect: 'causal', reason: 'Mutually exclusive true-seeming premises create self-referential paradox.' },
    { source: 'model', target: 'predict', aspect: 'causal', reason: 'Causal models simulate interacting parts to predict unobserved outcomes.' },
    { source: 'error', target: 'feedback', aspect: 'actant', reason: 'Prediction error feeds corrective adjustment back into adaptive models.' },
    { source: 'memory', target: 'remember', aspect: 'causal', reason: 'Encoded traces allow active retrieval when remembering past structure.' },
    { source: 'memory', target: 'forget', aspect: 'causal', reason: 'Trace decay or interference removes low-salience entries via forgetting.' },
    { source: 'learn', target: 'decide', aspect: 'causal', reason: 'Learned causal weights bias future choice and decision making.' },
    { source: 'reason', target: 'decide', aspect: 'causal', reason: 'Structured reasoning weighs evidence and constraints to decide.' },
    { source: 'symmetry', target: 'invariance', aspect: 'causal', reason: 'Structural symmetries correspond mathematically to conservation and invariance.' },
    { source: 'fractal', target: 'scale', aspect: 'modifier', reason: 'Fractal geometry repeats self-similar patterns across multiple scales.' },
    { source: 'topology', target: 'manifold', aspect: 'instrument', reason: 'Topology characterizes global connectivity invariants of manifolds.' },
  ]),
];
