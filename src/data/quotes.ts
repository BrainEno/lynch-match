/**
 * Verified verbatim iconic quotes from original films & series.
 * Sources: Wikiquote, Wikipedia, and TV Tropes (zero fabricated dialogue).
 * Characters not yet verified here gracefully fall back to work + bio + dossier clue.
 */
export interface CharacterQuote {
  /** Verified verbatim original English line. */
  quoteEn: string;
  /** Chinese translation of the quote. */
  quoteZh: string;
  /** Episode / scene context (Chinese). */
  sceneZh: string;
  /** Episode / scene context (English). */
  sceneEn: string;
  /** Verified source URL. */
  sourceUrl: string;
  /** Display name of source. */
  sourceLabel: string;
}

export const CHARACTER_QUOTES: Record<string, CharacterQuote> = {
  cooper: {
    quoteEn: 'You know, this is — excuse me — a damn fine cup of coffee!',
    quoteZh: '你知道吗，这——请原谅我——真是一杯该死的好咖啡！',
    sceneZh: '《双峰》第一季第 1 集（试播集），双 R 餐厅',
    sceneEn: 'Twin Peaks, Pilot (S1E01), Double R Diner',
    sourceUrl: 'https://en.wikiquote.org/wiki/Twin_Peaks',
    sourceLabel: 'Wikiquote',
  },
  petemartell: {
    quoteEn: "She's dead... wrapped in plastic.",
    quoteZh: '她死了……用塑料布包着。',
    sceneZh: '《双峰》第一季第 1 集（试播集），清晨湖畔报警电话',
    sceneEn: 'Twin Peaks, Pilot (Northwest Passage)',
    sourceUrl: 'https://tvtropes.org/pmwiki/pmwiki.php/Quotes/TwinPeaks',
    sourceLabel: 'TV Tropes',
  },
  loglady: {
    quoteEn: 'One day my log will have something to say about this. My log saw something that night.',
    quoteZh: '总有一天，我的木头会就这件事说点什么。那天晚上我的木头看见了什么。',
    sceneZh: '《双峰》第一季，木头女士的警示',
    sceneEn: 'Twin Peaks, Season 1',
    sourceUrl: 'https://en.wikiquote.org/wiki/Twin_Peaks',
    sourceLabel: 'Wikiquote',
  },
  mfap: {
    quoteEn: "Let's rock! I've got good news. That gum you like is going to come back in style.",
    quoteZh: '摇滚起来！我有个好消息：你喜欢的那款口香糖又要重新流行了。',
    sceneZh: '《双峰》库珀梦境中的红房间',
    sceneEn: "Twin Peaks, Cooper's Red Room dream",
    sourceUrl: 'https://en.wikiquote.org/wiki/Twin_Peaks',
    sourceLabel: 'Wikiquote',
  },
  laura: {
    quoteEn: 'I feel like I know her, but sometimes my arms bend back.',
    quoteZh: '我觉得我认识她，但有时候我的手臂会向后弯。',
    sceneZh: '《双峰》库珀梦境中的红房间',
    sceneEn: "Twin Peaks, Cooper's Red Room dream",
    sourceUrl: 'https://en.wikiquote.org/wiki/Twin_Peaks',
    sourceLabel: 'Wikiquote',
  },
  mike: {
    quoteEn: 'He is BOB! Eager for fun! He wears a smile. Everybody run!',
    quoteZh: '他就是鲍勃！渴望寻欢作乐！他面带微笑。大家快跑！',
    sceneZh: '《双峰》第二季，MIKE 指认恶灵鲍勃',
    sceneEn: 'Twin Peaks, S2 (Arbitrary Law)',
    sourceUrl: 'https://tvtropes.org/pmwiki/pmwiki.php/Quotes/TwinPeaks',
    sourceLabel: 'TV Tropes',
  },
  giant: {
    quoteEn: 'The owls are not what they seem.',
    quoteZh: '猫头鹰不是它们看上去的那样。',
    sceneZh: '《双峰》第二季，巨人现身提示线索',
    sceneEn: 'Twin Peaks, S2 (Coma)',
    sourceUrl: 'https://en.wikiquote.org/wiki/Twin_Peaks',
    sourceLabel: 'Wikiquote',
  },
  albert: {
    quoteEn: 'I reject absolutely revenge, aggression, and retaliation. The foundation of such a method is love. I love you, Sheriff Truman.',
    quoteZh: '我绝对拒绝复仇、侵略和报复。这种方式的根基是爱。我爱你，杜鲁门警长。',
    sceneZh: '《双峰》第二季，法医阿尔伯特的和平宣言',
    sceneEn: "Twin Peaks, S2 (The Orchid's Curse)",
    sourceUrl: 'https://tvtropes.org/pmwiki/pmwiki.php/Quotes/TwinPeaks',
    sourceLabel: 'TV Tropes',
  },
  gordon: {
    quoteEn: "THAT'S SPECIAL AGENT DALE COOPER! FOR GOD'S SAKES, JEFFRIES, WHERE THE HELL HAVE YOU BEEN?",
    quoteZh: '那是特别探员戴尔·库珀！看在上帝的份上，杰弗里斯，你到底去哪儿了？',
    sceneZh: '《双峰：与火同行》，FBI 费城办公室',
    sceneEn: 'Twin Peaks: Fire Walk with Me, FBI Philadelphia office',
    sourceUrl: 'https://en.wikiquote.org/wiki/Twin_Peaks:_Fire_Walk_with_Me',
    sourceLabel: 'Wikiquote',
  },
  donna: {
    quoteEn: 'Do you think that if you were falling in space... that you would slow down after a while, or go faster and faster?',
    quoteZh: '你觉得如果你在太空中坠落……过一会儿你会慢下来，还是越来越快？',
    sceneZh: '《双峰：与火同行》，唐娜与劳拉的对话',
    sceneEn: 'Twin Peaks: Fire Walk with Me',
    sourceUrl: 'https://en.wikiquote.org/wiki/Twin_Peaks:_Fire_Walk_with_Me',
    sourceLabel: 'Wikiquote',
  },
  jeffrey: {
    quoteEn: "It's a strange world, Sandy.",
    quoteZh: '这是个奇怪的世界，桑迪。',
    sceneZh: '《蓝丝绒》（1986），兰伯顿镇夜谈',
    sceneEn: 'Blue Velvet (1986)',
    sourceUrl: 'https://en.wikiquote.org/wiki/Blue_Velvet_(film)',
    sourceLabel: 'Wikiquote',
  },
  sandy: {
    quoteEn: "I don't know if you're a detective or a pervert.",
    quoteZh: '我不知道你到底是个侦探，还是个变态。',
    sceneZh: '《蓝丝绒》（1986），桑迪质问杰弗里',
    sceneEn: 'Blue Velvet (1986)',
    sourceUrl: 'https://en.wikiquote.org/wiki/Blue_Velvet_(film)',
    sourceLabel: 'Wikiquote',
  },
  detwilliams: {
    quoteEn: "It's horrible too.",
    quoteZh: '它也很可怕。',
    sceneZh: '《蓝丝绒》（1986），与杰弗里谈论侦探工作',
    sceneEn: 'Blue Velvet (1986)',
    sourceUrl: 'https://en.wikiquote.org/wiki/Blue_Velvet_(film)',
    sourceLabel: 'Wikiquote',
  },
  frank: {
    quoteEn: "Now it's dark.",
    quoteZh: '现在天黑了。',
    sceneZh: '《蓝丝绒》（1986），桃乐丝的公寓',
    sceneEn: "Blue Velvet (1986), Dorothy's apartment",
    sourceUrl: 'https://en.wikiquote.org/wiki/Blue_Velvet_(film)',
    sourceLabel: 'Wikiquote',
  },
  rebekah: {
    quoteEn: 'No hay banda.',
    quoteZh: '没有乐队。（一切都是录音。）',
    sceneZh: '《穆赫兰道》（2001），沉默俱乐部',
    sceneEn: 'Mulholland Drive (2001), Club Silencio',
    sourceUrl: 'https://en.wikiquote.org/wiki/Mulholland_Drive_(film)',
    sourceLabel: 'Wikiquote',
  },
  castigliane: {
    quoteEn: 'This is the girl.',
    quoteZh: '就是这位姑娘。',
    sceneZh: '《穆赫兰道》（2001），制片厂选角会议',
    sceneEn: 'Mulholland Drive (2001), studio casting meeting',
    sourceUrl: 'https://en.wikiquote.org/wiki/Mulholland_Drive_(film)',
    sourceLabel: 'Wikiquote',
  },
  sailor: {
    quoteEn: "This is a snakeskin jacket! And for me it's a symbol of my individuality",
    quoteZh: '这是一件蛇皮夹克！对我来说，它象征着我的个性',
    sceneZh: '《我心狂野》（1990），水手的开场宣言',
    sceneEn: 'Wild at Heart (1990)',
    sourceUrl: 'https://en.wikiquote.org/wiki/Wild_at_Heart_(film)',
    sourceLabel: 'Wikiquote',
  },
  mystery: {
    quoteEn: "We've met before, haven't we?",
    quoteZh: '我们以前见过面，不是吗？',
    sceneZh: '《妖夜慌踪》（1997），派对现场',
    sceneEn: 'Lost Highway (1997), party scene',
    sourceUrl: 'https://en.wikiquote.org/wiki/Lost_Highway_(film)',
    sourceLabel: 'Wikiquote',
  },
  ladyrad: {
    quoteEn: "In Heaven, everything is fine. You've got your good things, and I've got mine.",
    quoteZh: '在天堂里，一切都很好。你有你的好事，我也有我的。',
    sceneZh: '《橡皮头》（1977），暖气片舞台歌曲《In Heaven》',
    sceneEn: 'Eraserhead (1977), "In Heaven"',
    sourceUrl: 'https://en.wikipedia.org/wiki/In_Heaven',
    sourceLabel: 'Wikipedia',
  },
  merrick: {
    quoteEn: 'I am not an elephant! I am not an animal! I am a human being! I am a man!',
    quoteZh: '我不是大象！我不是动物！我是人！我是一个男人！',
    sceneZh: '《象人》（1980），利物浦街车站',
    sceneEn: 'The Elephant Man (1980), Liverpool Street station',
    sourceUrl: 'https://en.wikipedia.org/wiki/The_Elephant_Man_(1980_film)',
    sourceLabel: 'Wikipedia',
  },
  paul: {
    quoteEn: 'I must not fear. Fear is the mind-killer.',
    quoteZh: '我决不能恐惧。恐惧是思维的杀手。',
    sceneZh: '《沙丘》（1984），厄崔迪家族的恐惧祷词',
    sceneEn: 'Dune (1984), Litany Against Fear',
    sourceUrl: 'https://medium.com/illumination/3-life-lessons-from-the-scifi-novel-dune-2fd1ffba33ab',
    sourceLabel: 'Dune (Litany Against Fear)',
  },
};
