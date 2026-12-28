import type { Character } from './characters';
import type { Lang } from '../i18n';

/**
 * English translations of work titles used in `Character.work` (including slash-separated multi-work entries).
 */
export const WORK_TITLE_EN: Record<string, string> = {
  双峰: 'Twin Peaks',
  '双峰：回归': 'Twin Peaks: The Return',
  与火同行: 'Fire Walk with Me',
  穆赫兰道: 'Mulholland Dr.',
  蓝丝绒: 'Blue Velvet',
  我心狂野: 'Wild at Heart',
  妖夜慌踪: 'Lost Highway',
  橡皮头: 'Eraserhead',
  象人: 'The Elephant Man',
  沙丘: 'Dune',
  史崔特先生的故事: 'The Straight Story',
  内陆帝国: 'Inland Empire',
  兔子: 'Rabbits',
};

/**
 * English character profile lines (`Character.line`) for all 136 characters.
 */
export const CHAR_LINE_EN: Record<string, string> = {
  // Twin Peaks (tp)
  cooper: 'Treats the world as a mystery solved with intuition and damn fine coffee. His gaze always drifts toward what cannot be seen.',
  laura: 'Where the story begins: blue lips wrapped in plastic. The town’s spotless surface cracks open right here.',
  bob: 'A malevolent spirit in a denim jacket whose laughter carries the scent of struck matches.',
  mfap: 'A small figure in red who speaks backwards, leaving afterimages across time with every dance step.',
  loglady: 'The log in her arms records everything in the woods. She never jokes—unless the log is joking.',
  audrey: 'Whenever the record spins, she dances. A dangerous young woman who can tie a cherry stem with her tongue.',
  giant: 'A whisperer from somewhere higher; the golden orb in his hands holds cinema from another age.',
  mike: 'A vow carved into a missing arm. Once the spirit’s accomplice, now seeking only atonement.',
  nadine: 'With an eyepatch over one eye, she pours all her passion into silent drape runners.',
  jacoby: 'A psychiatrist behind red-and-blue lenses who later returns as a gold-shovel gospel broadcaster.',
  mrc: 'Cooper’s dark reflection—no light in his eyes, only polite cruelty at the corners of his mouth.',
  dougie: 'A sleeping soul inside a blank suit, stumbling into impossible luck on the casino floor.',
  gordon: 'The hard-of-hearing FBI chief who shouts the most cryptic truths at maximum volume.',
  diane: 'The name called into countless tapes finally appears—her smoke, her wry smile, her other self.',
  woodsman: 'A soot-blackened face reciting a radio poem that puts an entire town to sleep.',
  sarah: 'A mother’s grief. When her face peels away, an endless night waits underneath.',
  jeffries: 'An agent lost for years who keeps speaking from inside a whistling kettle of steam.',
  experiment: 'A pale, eyeless entity in a New York glass box and nuclear void, spewing black smoke and the orb of BOB.',
  truman: 'The steady, warm-hearted sheriff whose star anchors the town.',
  josie: 'A woman who opens her eyes inside a drawer pull—the wood remembers her tears.',
  owl: '“The owls are not what they seem.” Concentric rings on the cave wall are watching you.',
  wally: 'A young rebel dressed in The Wild One, speaking as if stuck inside his own movie.',
  naido: 'A guide whose eyes are sealed over with skin, yet who sees the next door more clearly than anyone.',
  leland: 'A father whose hair turned white overnight; inside the mirror waits a face he dare not look at.',
  shelly: 'Survived a dark marriage through the steam of Double R Diner coffee and never gave up on love.',
  norma: 'The true soul of the Double R Diner, guarding the town’s last tenderness with warm cherry pie.',
  bobby: 'Once a reckless bad boy; twenty-five years later in a deputy’s uniform, tearing up over old case files.',
  benhorne: 'The Great Northern’s schemer, searching for redemption amid cigar smoke and Civil War dioramas.',
  hawk: 'The tracker who knows these woods better than anyone—and what hides behind the firelight.',
  lucy: 'The most exacting receptionist at the switchboard; doughnuts and extensions must align perfectly.',
  andy: 'A kind deputy who cannot bear tragedy, yet receives a solitary revelation beneath the White Lodge screen.',
  albert: 'A razor-tongued forensic expert who secretly lives by a creed of absolute love and peace.',
  biged: 'Kept a lifelong promise amidst gas station grease, waiting for the confession outside the window.',
  windom: 'A brilliant former FBI agent turned madman, turning the town into a chessboard leading to the Black Lodge.',
  james: 'A brooding biker slicing through midnight pines, forever torn between guitar chords and running away.',
  donna: 'Laura’s closest friend, stepping deeper into the town’s shadow the moment she puts on Laura’s sunglasses.',
  petemartell: 'The old fisherman who found the plastic-wrapped body at dawn—and the warmest chess partner in town.',
  catherine: 'The iron-willed schemer behind the sawmill, turning even a brush with death into leverage.',
  majorbriggs: 'The Air Force officer running Project Blue Book, who saw the border between love and fear in forest light.',
  janiee: 'Cares tenderly for a dazed Dougie yet chews out loan sharks in the park without blinking.',
  annie: 'Found brief peace between a convent and the Double R Diner before love pulled her into the Black Lodge mist.',
  leo: 'A violent trucker prowling the midnight woods; his red boots trampled the town’s calm veneer.',
  maddy: 'Returned to Twin Peaks wearing a familiar face, quietly digging for the truth behind her cousin’s death.',
  ronette: 'The witness who stumbled across the railroad bridge, eyes still reflecting that unspeakable night in the woods.',
  haroldsmith: 'A reclusive orchid keeper who secretly guarded Laura’s most dangerous diary.',
  jerryhorne: 'The younger brother wandering town with French sandwiches and wild whims, stumbling into stranger visions when lost.',
  tammy: 'The calmest, sharpest young agent on the Blue Rose task force, logging every impossible anomaly.',
  richardhorne: 'A reckless predator between the Roadhouse and the desert, devoid of any trace of remorse.',
  mitchum: 'Hot-tempered yet fiercely loyal Vegas casino brothers—one cherry pie wins their devotion.',
  bushnell: 'An old-school boxing boss running an insurance firm, always leaving a gentle safety net for dazed Dougie.',

  // Mulholland Dr. (md)
  betty: 'A wide-eyed blonde arriving in Hollywood with a dream; the brighter the dream, the deeper the shadow.',
  rita: 'Lost her name in a midnight car crash, left with only a blue box and a key.',
  dianeS: 'The waking side of the dream—exhausted reality holding a revolver and a blue table.',
  cowboy: 'A mysterious visitor who says only two things, his face half-hidden beneath the brim.',
  rebekah: '“No hay banda—it is all a tape.” She collapses onstage, yet the singing never stops.',
  bum: 'The worst nightmare isn’t a monster at all—just a face waiting behind the diner wall.',
  roque: 'A pale old man pulling Hollywood’s strings from behind glass in a wheelchair.',
  adam: 'A director stripped of control again and again; dark glasses and a clapperboard are his last armor.',
  oldcouple: 'Smiling elders waving goodbye at the airport, later crawling out from under the bedroom door.',
  dan: 'Trembles in Winkie’s diner describing the same recurring nightmare, walking behind the wall to prove it isn’t real.',
  coco: 'The courtyard landlord holding the keys, watching the border between dream and waking with complicated eyes.',
  castigliane: 'A shadowy studio boss who spits espresso into a napkin and rewrites a movie’s lead with one sentence.',
  camilla: '“This is the girl.” The radiant star standing in the spotlight—and the spark of every heartbreak.',
  bluehaired: 'The silent observer high in the Club Silencio box who whispers a single word: “Silencio.”',
  emcee: 'Announces beneath the spotlight that there is no band, tearing the illusion open with his own hands.',

  // Blue Velvet (bv)
  jeffrey: 'The young man who found a severed ear in the grass and peered through closet slats into the adult world.',
  dorothy: 'Singing “Blue Velvet” beneath red lights; the blue velvet is her wound.',
  frank: 'A gas-huffing brute shouting “Mommy”—behind the mask burns uncontrolled violence.',
  sandy: 'A ray of white light from a dream, speaking of the day the robins finally return.',
  ben: 'A gentle host lip-syncing into a work light, unsettlingly tender beneath heavy powder.',
  yellowman: 'Shot dead yet still standing straight upright in the living room in a yellow suit.',
  raymond: 'Frank’s silent, stone-faced lieutenant on the midnight highway.',
  detwilliams: 'Sandy’s detective father, wary of Lumberton’s rot yet still underestimating how deep it runs.',
  paulbv: 'The strange hanger-on at Ben’s mansion and accomplice on Jeffrey’s absurd midnight joyride.',
  donvallens: 'The kidnapped husband held hostage by Frank—the severed ear in the grass belongs to him.',

  // Wild at Heart (wh)
  sailor: '“This snakeskin jacket is a symbol of my individuality, and my belief in personal freedom.”',
  lula: 'Treats love like an open highway; her curls carry the scent of fire and cigarettes.',
  bobbyperu: 'A stocking-masked bandit whose rotten grin holds all the malice of the desert.',
  marietta: 'A mother who smears lipstick across her whole face, blending jealousy and love into pure red.',
  witch: 'Sweeping across the desert sunset—malice borrowed from Oz chasing two lovers down the road.',
  johnnief: 'A tender-hearted private eye stepping straight into a fatal trap along the desert highway.',
  perdita: 'A cold borderland accomplice laughing as she lures targets into the ambush.',
  santos: 'The ruthless mob boss flirting with Marietta while signing off on the hit.',
  goodwitch: 'An angel descending in a pink bubble at road’s end, urging Sailor not to abandon true love.',

  // Lost Highway (lh)
  fred: 'A saxophone-playing husband split into two separate men inside the videotapes.',
  renee: 'Half dark-haired, half blonde—desire and deceit wearing the exact same voice.',
  mystery: '“I’m in your house right now.” Smiling into a telephone while standing in two places at once.',
  pete: 'A young mechanic who appears out of thin air inside a jail cell, fixing the darkness right onto the highway.',
  eddy: 'Tailgate him on the highway and he’ll swallow you whole in his rearview mirror.',
  sheila: 'A lover chasing the truth along neon roads, watching someone familiar turn into a stranger.',
  andyLH: 'The party host lifting a glass in the Hollywood Hills where the Mystery Man’s call begins.',
  al: 'An impassive L.A. detective replaying the mysterious tapes, unable to solve the cell swap.',
  ed: 'The gruff veteran partner staring down a hallway under yellow lights at a tape nobody claims.',
  billdayton: 'An anxious father guarding his son’s secret—nothing felt normal after that night.',

  // Eraserhead (eh)
  henry: 'A man with towering hair carrying a parcel—the loneliest vacationer in an industrial world.',
  baby: 'A slender bandaged creature whose cries form the house’s eternal soundtrack.',
  ladyrad: 'Puffing her cheeks inside the radiator as she sings, “In heaven, everything is fine.”',
  planetman: 'Pulling levers behind a cracked planet window, deciding how the entire nightmare turns.',
  maryx: 'An explosive halo of curls acting as the lightning rod for every ounce of dinner-table dread.',
  mrx: 'An eccentric father-in-law laughing stiffly over miniature chickens; thirty years of plumbing numbed his arm.',
  girlhall: 'The mysterious blonde neighbor knocking on Henry’s door, pulling the building into deeper dreams.',

  // The Elephant Man (em)
  merrick: '“I am not an animal! I am a human being!” Building a paper cathedral beneath his hood.',
  treves: 'A gentle doctor caught between kindness and guilt, eyes full of self-reproach beneath his top hat.',
  bytes: 'A boozy, cane-waving keeper who treats another person’s suffering as a ticket booth.',
  kendal: 'The radiant London stage actress whose Romeo and Juliet brings Merrick to the theater for the first time.',
  mothershead: 'A sharp-tongued, warm-hearted matron fiercely guarding every inch of Merrick’s dignity.',
  carrgomm: 'The stern yet fair hospital director who secures Merrick a permanent home in the ward.',
  nightporter: 'The greedy night watchman secretly charging drunks to gawk inside Merrick’s room.',

  // Dune (du)
  paul: '“The sleeper must awaken.” Entire blue-within-blue eyes fixed on the desert and the future.',
  baron: 'A floating, pustule-covered tyrant who treats cruelty like a banquet.',
  feyd: 'A young heir forged of blade and steel, with not a trace of warmth in his smile.',
  jessica: 'Master of the Bene Gesserit Voice; concentric ripples from her lips bend fate itself.',
  navigator: 'A fetal entity suspended in spice gas, folding space to cross the stars.',
  mohiam: '“Put your right hand in the box.” The poisoned gom jabbar presses at your neck.',
  sandworm: 'True ruler of the desert—rings of glittering teeth waiting beneath the dunes.',
  chani: 'The Fremen warrior haunting Paul’s visions, walking beside him through flame and sandstorm.',
  gurney: 'Atreides weapons master with a baliset in one hand and a blade in the other, loyal unto death.',
  leto: 'A noble duke marching knowingly into the Arrakis trap, leaving behind a final warning.',
  duncan: 'The loyal swordmaster sent ahead to ally with the Fremen, sacrificing himself so Paul can escape.',
  stilgar: 'The steady Fremen leader who first recognizes the desert prophecy inside Paul.',
  irulan: 'Whispering the opening overture of the empire: “A beginning is a very delicate time.”',

  // The Straight Story (ss)
  alvin: 'Riding a lawnmower across the Midwest just to see his brother one more time.',
  rose: 'His gentle, slow-speaking daughter who builds birdhouses and loves with quiet honesty.',
  lyle: 'The estranged brother of ten years whose eyes brim with tears when the lawnmower rolls up.',
  verlyn: 'A WWII veteran sharing a quiet drink in Iowa, finally laying down fifty years of nightmares.',
  deerwoman: 'A frantic commuter who hit thirteen deer on the Iowa road, turning the highway into absurd theater.',

  // Inland Empire (ie)
  nikki: 'When the role swallows the actress whole, two faces double-expose between set and dream.',
  lostgirl: 'Crying in a motel room watching a TV filled with a family of suit-wearing rabbits.',
  phantom: 'A man with a glowing bulb in his mouth—a face you can never pin down through red light.',
  rabbit: 'A rabbit-headed family in dark suits; canned laughter echoes after every disjointed line.',
  kingsley: 'The British director of On High in Blue Tomorrows who finally admits the set is cursed.',
  visitor1: 'The strange Polish neighbor knocking at the start, whose odd prophecy fuses film and reality.',
  devon: 'The charming co-star sinking deeper into the blurred edge between actor and character.',
  piotrek: 'A chillingly composed Polish husband warning outsiders away from what belongs to him.',
  freddieH: 'The veteran assistant director on Stage 4 who senses someone watching from the shadows.',
  dorisside: 'A woman whispering under harsh police-station lights, trapped as if hypnotized inside the curse.',
};

/** Translate a potentially slash-separated `Character.work` string for the active language. */
export function charWork(c: Character, lang: Lang): string {
  if (lang !== 'en') return c.work;
  return c.work
    .split('/')
    .map((part) => {
      const trimmed = part.trim();
      return WORK_TITLE_EN[trimmed] ?? trimmed;
    })
    .join(' / ');
}

/** Return the localized character profile line (`Character.line`) for the active language. */
export function charLine(c: Character, lang: Lang): string {
  if (lang !== 'en') return c.line;
  return CHAR_LINE_EN[c.id] ?? c.line;
}

/** Return a single localized work title token (used by Dossier `work` clues). */
export function workTitleEn(title: string): string {
  return WORK_TITLE_EN[title] ?? title;
}
