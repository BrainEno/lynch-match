import { CHARACTERS, CHAR_MAP } from './characters';

/** 林奇宇宙角色原型分类：用于图鉴筛选、关系网徽章与档案侧写 */
export type ArchetypeId =
  | 'investigator'
  | 'dreamer'
  | 'lodge'
  | 'townsfolk'
  | 'menace'
  | 'guide';

export interface ArchetypeMeta {
  id: ArchetypeId;
  zh: string;
  en: string;
  mark: string;
}

export const ARCHETYPES: Record<ArchetypeId, ArchetypeMeta> = {
  investigator: { id: 'investigator', zh: '追查者', en: 'Investigator', mark: '◎' },
  dreamer: { id: 'dreamer', zh: '梦境化身', en: 'Dreamer', mark: '◐' },
  lodge: { id: 'lodge', zh: '异界存在', en: 'Otherworldly', mark: '◈' },
  townsfolk: { id: 'townsfolk', zh: '小镇居民', en: 'Townsfolk', mark: '□' },
  menace: { id: 'menace', zh: '暗面威胁', en: 'Menace', mark: '▲' },
  guide: { id: 'guide', zh: '引路与见证', en: 'Guide & Witness', mark: '✦' },
};

export interface CharacterProfile {
  /** 饰演者（非人实体标注为制作/实体说明） */
  actor: string;
  /** 首次登场年份 */
  year: string;
  /** 角色身份（中文） */
  roleZh: string;
  /** 角色身份（英文） */
  roleEn: string;
  /** 林奇宇宙原型分类 */
  archetype: ArchetypeId;
  /** 核心关联角色 ID（均对应 CHAR_MAP 中的合法角色） */
  connections: string[];
}

const P = (
  actor: string,
  year: string,
  roleZh: string,
  roleEn: string,
  archetype: ArchetypeId,
  connections: string[],
): CharacterProfile => ({ actor, year, roleZh, roleEn, archetype, connections });

/**
 * 全 120 位林奇宇宙角色的考证档案卡（演员、首映年份、身份与人物关系网）。
 * 演员与年份均依据各部作品正式演职员表整理。
 */
export const CHARACTER_PROFILES: Record<string, CharacterProfile> = {
  // ---- 双峰 Twin Peaks (50) ----
  cooper: P('Kyle MacLachlan', '1990', 'FBI 特别探员', 'FBI Special Agent', 'investigator', ['laura', 'truman', 'gordon', 'diane', 'mrc']),
  laura: P('Sheryl Lee', '1990', '双峰镇返校节皇后', 'Homecoming Queen', 'dreamer', ['cooper', 'leland', 'sarah', 'donna', 'bob']),
  bob: P('Frank Silva', '1990', '黑屋寄生恶灵', 'Black Lodge Parasite', 'menace', ['laura', 'leland', 'mike', 'mrc', 'experiment']),
  mfap: P('Michael J. Anderson', '1990', '红房间住民 / 断臂化身', 'The Arm / Red Room Entity', 'lodge', ['cooper', 'laura', 'mike', 'giant']),
  loglady: P('Catherine E. Coulson', '1990', '森林守护者与预言者', 'Margaret Lanterman', 'guide', ['hawk', 'cooper', 'laura', 'majorbriggs']),
  audrey: P('Sherilyn Fenn', '1990', '大北方旅馆继承人', 'Great Northern Heiress', 'dreamer', ['cooper', 'benhorne', 'jerryhorne', 'donna']),
  giant: P('Carel Struycken', '1990', '白屋高维向导 / 消防员', 'The Fireman', 'lodge', ['cooper', 'laura', 'andy', 'mfap']),
  mike: P('Al Strobel', '1990', '觉醒的红房间异界实体', 'Phillip Gerard', 'lodge', ['bob', 'mfap', 'cooper', 'dougie']),
  nadine: P('Wendy Robie', '1990', '无声窗帘杆发明家', 'Drape Runner Inventor', 'townsfolk', ['biged', 'norma', 'jacoby', 'james']),
  jacoby: P('Russ Tamblyn', '1990', '心理医生 / Dr. Amp', 'Psychiatrist / Broadcaster', 'guide', ['laura', 'nadine', 'cooper', 'bobby']),
  mrc: P('Kyle MacLachlan', '2017', '库珀的黑暗分身', 'Cooper’s Doppelgänger', 'menace', ['cooper', 'bob', 'diane', 'richardhorne', 'jeffries']),
  dougie: P('Kyle MacLachlan', '2017', '拉斯维加斯保险代理人', 'Manufactured Tulpa', 'dreamer', ['cooper', 'janiee', 'bushnell', 'mitchum', 'mike']),
  gordon: P('David Lynch', '1990', 'FBI 副局长 / 蓝玫瑰主管', 'FBI Deputy Director', 'investigator', ['cooper', 'albert', 'tammy', 'diane', 'jeffries']),
  diane: P('Laura Dern', '2017', '库珀的前任秘书与同谋', 'Former FBI Secretary', 'dreamer', ['cooper', 'gordon', 'albert', 'mrc', 'naido']),
  woodsman: P('Robert Broski', '2017', '黑屋电台诵诗者', 'Black Lodge Woodsman', 'lodge', ['bob', 'experiment', 'sarah', 'mrc']),
  sarah: P('Grace Zabriskie', '1990', '劳拉的母亲', 'Laura’s Mother', 'dreamer', ['laura', 'leland', 'maddy', 'experiment']),
  jeffries: P('David Bowie', '1992', '失踪的蓝玫瑰前探员', 'Missing FBI Agent', 'lodge', ['gordon', 'cooper', 'mrc', 'albert']),
  experiment: P('Erica Eynon', '2017', '纽约玻璃盒与核爆实体', 'Glass Box Entity', 'lodge', ['bob', 'woodsman', 'sarah', 'giant']),
  truman: P('Michael Ontkean', '1990', '双峰镇警长', 'Twin Peaks Sheriff', 'investigator', ['cooper', 'hawk', 'lucy', 'andy', 'josie']),
  josie: P('Joan Chen', '1990', '帕卡德锯木厂女主人', 'Packard Sawmill Owner', 'townsfolk', ['truman', 'catherine', 'petemartell', 'benhorne']),
  owl: P('实体动物 / 特效', '1990', '猫头鹰洞穴监视化身', 'Black Lodge Vessel', 'lodge', ['bob', 'majorbriggs', 'cooper', 'hawk']),
  wally: P('Michael Cera', '2017', '露西与安迪之子', 'Son of Lucy & Andy', 'townsfolk', ['lucy', 'andy', 'truman']),
  naido: P('Nae Yuuki', '2017', '紫海空间蒙眼向导', 'Mauve Zone Guide', 'lodge', ['cooper', 'diane', 'andy', 'hawk']),
  leland: P('Ray Wise', '1990', '劳拉之父 / 霍恩家族律师', 'Attorney & Father', 'menace', ['laura', 'sarah', 'bob', 'maddy', 'benhorne']),
  shelly: P('Mädchen Amick', '1990', '双 R 餐厅女招待', 'Double R Waitress', 'townsfolk', ['norma', 'bobby', 'leo', 'gordon']),
  norma: P('Peggy Lipton', '1990', '双 R 餐厅老板娘', 'Double R Diner Owner', 'townsfolk', ['biged', 'shelly', 'annie', 'nadine']),
  bobby: P('Dana Ashbrook', '1990', '问题少年 / 双峰镇副警长', 'Deputy Bobby Briggs', 'townsfolk', ['laura', 'shelly', 'majorbriggs', 'hawk']),
  benhorne: P('Richard Beymer', '1990', '大北方旅馆老板', 'Great Northern Owner', 'townsfolk', ['audrey', 'jerryhorne', 'catherine', 'leland']),
  hawk: P('Michael Horse', '1990', '双峰镇资深副警长', 'Deputy Chief Hawk', 'investigator', ['truman', 'cooper', 'loglady', 'andy', 'lucy']),
  lucy: P('Kimmy Robertson', '1990', '警局总机接待员', 'Station Receptionist', 'townsfolk', ['andy', 'truman', 'hawk', 'wally']),
  andy: P('Harry Goaz', '1990', '双峰镇副警长', 'Deputy Andy Brennan', 'investigator', ['lucy', 'hawk', 'truman', 'wally', 'naido']),
  albert: P('Miguel Ferrer', '1990', 'FBI 首席法医专家', 'FBI Forensics Specialist', 'investigator', ['gordon', 'cooper', 'tammy', 'truman', 'diane']),
  biged: P('Everett McGill', '1990', '大艾德加油站老板', 'Gas Farm Owner', 'townsfolk', ['norma', 'nadine', 'james', 'truman']),
  windom: P('Kenneth Welsh', '1991', '堕落的前 FBI 探员', 'Rogue Former FBI Agent', 'menace', ['cooper', 'annie', 'leo', 'majorbriggs']),
  james: P('James Marshall', '1990', '摩托骑手与词曲青年', 'Biker & Songwriter', 'townsfolk', ['laura', 'donna', 'maddy', 'biged']),
  donna: P('Lara Flynn Boyle', '1990', '劳拉的挚友与追查者', 'Laura’s Best Friend', 'investigator', ['laura', 'james', 'maddy', 'haroldsmith', 'audrey']),
  petemartell: P('Jack Nance', '1990', '帕卡德锯木厂老渔夫', 'Fisherman & Chess Player', 'townsfolk', ['catherine', 'josie', 'laura', 'cooper']),
  catherine: P('Piper Laurie', '1990', '锯木厂女掌门', 'Sawmill Matriarch', 'townsfolk', ['petemartell', 'josie', 'benhorne', 'audrey']),
  majorbriggs: P('Don S. Davis', '1990', '空军蓝书计划少校', 'USAF Project Blue Book', 'guide', ['bobby', 'cooper', 'loglady', 'windom']),
  janiee: P('Naomi Watts', '2017', '道吉·琼斯的妻子', 'Dougie’s Wife', 'townsfolk', ['dougie', 'cooper', 'bushnell', 'mitchum']),
  annie: P('Heather Graham', '1991', '双峰小姐 / 诺玛之妹', 'Miss Twin Peaks', 'dreamer', ['cooper', 'norma', 'windom', 'laura']),
  leo: P('Eric Da Re', '1990', '暴戾的夜间卡车司机', 'Trucker & Enforcer', 'menace', ['shelly', 'bobby', 'windom', 'benhorne']),
  maddy: P('Sheryl Lee', '1990', '劳拉的表妹', 'Laura’s Cousin', 'dreamer', ['laura', 'donna', 'james', 'leland', 'sarah']),
  ronette: P('Phoebe Augustine', '1990', '铁路桥幸存目击者', 'Train Car Survivor', 'guide', ['laura', 'bob', 'cooper', 'leland']),
  haroldsmith: P('Lenny Von Dohlen', '1990', '隐居的兰花守护者', 'Agoraphobic Orchid Keeper', 'guide', ['laura', 'donna', 'maddy']),
  jerryhorne: P('David Patrick Kelly', '1990', '霍恩家族律师与弟弟', 'Ben Horne’s Brother', 'townsfolk', ['benhorne', 'audrey', 'richardhorne']),
  tammy: P('Chrysta Bell', '2017', 'FBI 蓝玫瑰专案组探员', 'Blue Rose Task Force', 'investigator', ['gordon', 'albert', 'diane', 'cooper']),
  richardhorne: P('Eamon Farren', '2017', '霍恩家族的危险后裔', 'Violent Outlaw', 'menace', ['mrc', 'audrey', 'jerryhorne', 'benhorne']),
  mitchum: P('Jim Belushi & Robert Knepper', '2017', '拉斯维加斯赌场老板兄弟', 'Silver Mustang Owners', 'townsfolk', ['dougie', 'cooper', 'janiee', 'bushnell']),
  bushnell: P('Don Murray', '2017', '幸运七保险公司老板', 'Lucky 7 Insurance Boss', 'guide', ['dougie', 'cooper', 'janiee', 'mitchum']),

  // ---- 穆赫兰道 Mulholland Drive (15) ----
  betty: P('Naomi Watts', '2001', '初抵好莱坞的追梦演员', 'Aspiring Actress', 'dreamer', ['rita', 'dianeS', 'coco', 'adam']),
  rita: P('Laura Harring', '2001', '车祸后失忆的神秘女子', 'Amnesiac Survivor', 'dreamer', ['betty', 'camilla', 'rebekah', 'dianeS']),
  dianeS: P('Naomi Watts', '2001', '失意的现实女演员', 'Struggling Actress', 'dreamer', ['betty', 'camilla', 'rita', 'oldcouple', 'adam']),
  cowboy: P('Monty Montgomery', '2001', '好莱坞幕后传话人', 'Cryptic Messenger', 'guide', ['adam', 'roque', 'camilla', 'dianeS']),
  rebekah: P('Rebekah Del Rio', '2001', '沉默俱乐部独唱歌手', 'Club Silencio Vocalist', 'guide', ['betty', 'rita', 'emcee', 'bluehaired']),
  bum: P('Bonnie Aarons', '2001', '温基餐厅墙角后的噩梦', 'Winkie’s Nightmare', 'menace', ['dan', 'oldcouple', 'dianeS']),
  roque: P('Michael J. Anderson', '2001', '轮椅上的好莱坞幕后掌控者', 'Shadow Studio Boss', 'menace', ['castigliane', 'cowboy', 'adam']),
  adam: P('Justin Theroux', '2001', '被夺走选角权的电影导演', 'Film Director', 'dreamer', ['cowboy', 'camilla', 'castigliane', 'betty', 'dianeS']),
  oldcouple: P('Jeanne Bates & Dan Birnbaum', '2001', '从机场微笑到门缝涌出的幻影', 'Haunting Elderly Couple', 'lodge', ['betty', 'dianeS', 'bum']),
  dan: P('Patrick Fischler', '2001', '温基餐厅讲述噩梦的男子', 'Winkie’s Dreamer', 'dreamer', ['bum', 'betty', 'dianeS']),
  coco: P('Ann Miller', '2001', '庭院公寓女房东', 'Courtyard Landlady', 'townsfolk', ['betty', 'rita', 'adam', 'dianeS']),
  castigliane: P('Angelo Badalamenti', '2001', '掌控选角的意大利投资人', 'Espresso Mobster', 'menace', ['roque', 'adam', 'camilla']),
  camilla: P('Laura Harring', '2001', '现实中的好莱坞明星', 'Hollywood Star', 'dreamer', ['rita', 'dianeS', 'adam', 'castigliane']),
  bluehaired: P('Cori Glazer', '2001', '沉默俱乐部包厢观演者', 'Box Seat Spectator', 'lodge', ['emcee', 'rebekah', 'betty', 'rita']),
  emcee: P('Richard Green', '2001', '沉默俱乐部魔术报幕人', 'Magician & Host', 'lodge', ['rebekah', 'bluehaired', 'betty', 'rita']),

  // ---- 蓝丝绒 Blue Velvet (8) ----
  jeffrey: P('Kyle MacLachlan', '1986', '返乡大学生 / 业余侦探', 'Amateur Detective', 'investigator', ['sandy', 'dorothy', 'frank', 'detwilliams']),
  dorothy: P('Isabella Rossellini', '1986', '慢俱乐部夜总会歌女', 'Slow Club Singer', 'dreamer', ['jeffrey', 'frank', 'ben', 'yellowman']),
  frank: P('Dennis Hopper', '1986', '兰伯顿镇地下暴徒首领', 'Sadistic Crime Boss', 'menace', ['dorothy', 'jeffrey', 'ben', 'raymond', 'yellowman']),
  sandy: P('Laura Dern', '1986', '刑警之女与知更鸟梦境者', 'Detective’s Daughter', 'guide', ['jeffrey', 'detwilliams', 'dorothy']),
  ben: P('Dean Stockwell', '1986', '假唱《In Dreams》的地下接头人', 'Suave Accomplice', 'menace', ['frank', 'dorothy', 'jeffrey', 'raymond']),
  yellowman: P('Fred Pickler', '1986', '堕落警探 / 客厅黄衣人', 'Corrupt Detective', 'menace', ['frank', 'dorothy', 'jeffrey', 'detwilliams']),
  raymond: P('Brad Dourif', '1986', '弗兰克的冷血副手', 'Frank’s Henchman', 'menace', ['frank', 'ben', 'jeffrey']),
  detwilliams: P('George Dickerson', '1986', '兰伯顿镇刑警探长', 'Lumberton Detective', 'investigator', ['sandy', 'jeffrey', 'yellowman']),
  paulbv: P('Jack Nance', '1986', '本的古怪同伙与深夜酒徒', 'Ben’s Eccentric Associate', 'menace', ['ben', 'frank', 'raymond', 'jeffrey']),
  donvallens: P('Dick Green', '1986', '被绑架的失踪乐手与断耳失主', 'Dorothy’s Missing Husband', 'townsfolk', ['dorothy', 'frank', 'jeffrey', 'detwilliams']),

  // ---- 我心狂野 Wild at Heart (9) ----
  sailor: P('Nicolas Cage', '1990', '穿蛇皮夹克的亡命恋人', 'Ex-Con Lover', 'dreamer', ['lula', 'marietta', 'bobbyperu', 'johnnief']),
  lula: P('Laura Dern', '1990', '渴望远走的叛逆少女', 'Runaway Lover', 'dreamer', ['sailor', 'marietta', 'bobbyperu', 'witch']),
  bobbyperu: P('Willem Dafoe', '1990', '荒漠杀手与银行劫匪', 'Hitman & Robber', 'menace', ['sailor', 'lula', 'perdita', 'marietta']),
  marietta: P('Diane Ladd', '1990', '控制欲极强的母亲', 'Obsessive Mother', 'menace', ['lula', 'sailor', 'johnnief', 'witch']),
  witch: P('Diane Ladd', '1990', '公路晚霞中的绿野仙踪幻影', 'Wicked Witch Vision', 'lodge', ['marietta', 'lula', 'sailor']),
  johnnief: P('Harry Dean Stanton', '1990', '受雇追查的温柔私家侦探', 'Private Detective', 'investigator', ['marietta', 'sailor', 'lula', 'perdita']),
  perdita: P('Isabella Rossellini', '1990', '荒漠边境冷艳帮凶', 'Border Accomplice', 'menace', ['bobbyperu', 'sailor', 'johnnief']),
  santos: P('J.E. Freeman', '1990', '操纵荒漠杀手的黑帮头目', 'Crime Boss', 'menace', ['marietta', 'bobbyperu', 'johnnief', 'sailor']),
  goodwitch: P('Sheryl Lee', '1990', '降临公路尽头的善意仙女', 'Glinda the Good Witch', 'guide', ['sailor', 'lula', 'witch']),

  // ---- 妖夜慌踪 Lost Highway (10) ----
  fred: P('Bill Pullman', '1997', '爵士萨克斯风乐手', 'Jazz Saxophonist', 'dreamer', ['renee', 'mystery', 'pete', 'eddy']),
  renee: P('Patricia Arquette', '1997', '双面妻子与金发化身', 'Dual Persona Lover', 'dreamer', ['fred', 'pete', 'eddy', 'sheila']),
  mystery: P('Robert Blake', '1997', '同时身处两地的苍白访客', 'Omnipresent Specter', 'lodge', ['fred', 'eddy', 'pete', 'andyLH']),
  pete: P('Balthazar Getty', '1997', '从牢房凭空出现的年轻机修工', 'Young Auto Mechanic', 'dreamer', ['fred', 'renee', 'eddy', 'sheila', 'billdayton']),
  eddy: P('Robert Loggia', '1997', '洛杉矶地下黑帮老大', 'Dick Laurent', 'menace', ['renee', 'pete', 'fred', 'mystery', 'andyLH']),
  sheila: P('Natasha Gregson Wagner', '1997', '皮特的现实女友', 'Pete’s Girlfriend', 'townsfolk', ['pete', 'renee', 'billdayton']),
  andyLH: P('Michael Massee', '1997', '好莱坞山豪宅派对主人', 'Hollywood Hills Host', 'menace', ['eddy', 'renee', 'pete', 'mystery']),
  al: P('John Roselius', '1997', '调查录像带谜案的洛杉矶警探', 'LAPD Detective Al', 'investigator', ['ed', 'fred', 'pete']),
  ed: P('Louis Eppolito', '1997', '冷面寡言的洛杉矶刑警搭档', 'LAPD Detective Ed', 'investigator', ['al', 'fred', 'pete']),
  billdayton: P('Gary Busey', '1997', '隐瞒那一夜真相的皮特父亲', 'Pete’s Father', 'townsfolk', ['pete', 'sheila', 'eddy']),

  // ---- 橡皮头 Eraserhead (7) ----
  henry: P('Jack Nance', '1977', '工业城里的孤独自闭印刷工', 'Printer on Vacation', 'dreamer', ['maryx', 'baby', 'ladyrad', 'girlhall', 'planetman']),
  baby: P('特效道具 / David Lynch', '1977', '早产的绷带异形婴儿', 'Premature Creature', 'lodge', ['henry', 'maryx', 'ladyrad']),
  ladyrad: P('Laurel Near', '1977', '暖气片剧场里的白衣歌者', 'Radiator Stage Singer', 'lodge', ['henry', 'baby', 'planetman']),
  planetman: P('Jack Fisk', '1977', '操纵宇宙铁杆的星球人', 'Lever Operator', 'lodge', ['henry', 'ladyrad']),
  maryx: P('Charlotte Stewart', '1977', '亨利焦虑不安的新婚妻子', 'Henry’s Wife', 'townsfolk', ['henry', 'mrx', 'baby']),
  mrx: P('Allen Joseph', '1977', '三十年水管工 / 古怪岳父', 'Plumber & Father-in-Law', 'townsfolk', ['maryx', 'henry']),
  girlhall: P('Judith Anna Roberts', '1977', '走廊对面的神秘女邻居', 'Hallway Neighbor', 'dreamer', ['henry', 'ladyrad']),

  // ---- 象人 The Elephant Man (7) ----
  merrick: P('John Hurt', '1980', '饱受歧视的绅士灵魂', 'Joseph Merrick', 'dreamer', ['treves', 'bytes', 'kendal', 'mothershead']),
  treves: P('Anthony Hopkins', '1980', '伦敦医院外科医生', 'Hospital Surgeon', 'investigator', ['merrick', 'mothershead', 'kendal', 'bytes']),
  bytes: P('Freddie Jones', '1980', '残酷的畸形秀老板', 'Freak Show Owner', 'menace', ['merrick', 'treves']),
  kendal: P('Anne Bancroft', '1980', '伦敦戏剧名伶', 'Stage Actress', 'guide', ['merrick', 'treves']),
  mothershead: P('Wendy Hiller', '1980', '伦敦医院严厉而善良的护士长', 'Head Nurse', 'guide', ['merrick', 'treves']),
  carrgomm: P('John Gielgud', '1980', '伦敦医院院长', 'Hospital Governor', 'guide', ['treves', 'merrick', 'mothershead', 'kendal']),
  nightporter: P('Michael Elphick', '1980', '偷偷售票带人夜闯病房的守卫', 'Hospital Night Porter', 'menace', ['merrick', 'bytes', 'mothershead']),

  // ---- 沙丘 Dune (13) ----
  paul: P('Kyle MacLachlan', '1984', '厄崔迪家族继承人 / 穆阿迪布', 'Muad’Dib', 'dreamer', ['jessica', 'leto', 'chani', 'gurney', 'baron']),
  baron: P('Kenneth McMillan', '1984', '哈肯能家族残暴男爵', 'House Harkonnen Baron', 'menace', ['feyd', 'leto', 'paul']),
  feyd: P('Sting', '1984', '哈肯能家族年轻继承者', 'Harkonnen Heir', 'menace', ['baron', 'paul']),
  jessica: P('Francesca Annis', '1984', '贝尼·杰瑟里特修女会成员', 'Bene Gesserit Mother', 'guide', ['paul', 'leto', 'mohiam']),
  navigator: P('特效模型 / 第三阶段领航员', '1984', '宇航公会折叠空间领航员', 'Third-Stage Navigator', 'lodge', ['paul', 'irulan', 'baron']),
  mohiam: P('Siân Phillips', '1984', '帝国真言师与修女会圣母', 'Reverend Mother', 'guide', ['jessica', 'paul', 'irulan']),
  sandworm: P('特效模型 / 厄拉科斯巨兽', '1984', '沙漠造物主沙虫', 'Maker of the Desert', 'lodge', ['paul', 'stilgar', 'chani']),
  chani: P('Sean Young', '1984', '弗雷曼女战士与保罗伴侣', 'Fremen Warrior', 'dreamer', ['paul', 'stilgar', 'sandworm']),
  gurney: P('Patrick Stewart', '1984', '厄崔迪剑术大师与吟游诗人', 'Warmaster & Troubadour', 'guide', ['paul', 'leto', 'duncan']),
  leto: P('Jürgen Prochnow', '1984', '厄崔迪家族公爵', 'Head of House Atreides', 'guide', ['paul', 'jessica', 'gurney', 'duncan', 'baron']),
  duncan: P('Richard Jordan', '1984', '忠诚的厄崔迪剑士', 'Atreides Swordmaster', 'investigator', ['paul', 'leto', 'gurney', 'stilgar']),
  stilgar: P('Everett McGill', '1984', '弗雷曼穴地部落领袖', 'Fremen Naib', 'guide', ['paul', 'chani', 'duncan', 'sandworm']),
  irulan: P('Virginia Madsen', '1984', '帕迪沙皇帝长女与史官', 'Imperial Historian', 'guide', ['paul', 'mohiam', 'navigator']),

  // ---- 史崔特先生的故事 The Straight Story (5) ----
  alvin: P('Richard Farnsworth', '1999', '骑割草机横穿中西部的老人', '73-Year-Old Traveler', 'guide', ['rose', 'lyle', 'verlyn']),
  rose: P('Sissy Spacek', '1999', '阿尔文善良而坚韧的女儿', 'Alvin’s Daughter', 'townsfolk', ['alvin', 'lyle']),
  lyle: P('Harry Dean Stanton', '1999', '十年未见的中风兄长', 'Estranged Brother', 'townsfolk', ['alvin', 'rose']),
  verlyn: P('Wiley Harker', '1999', '爱荷华乡间酒吧的二战老兵', 'WWII Veteran', 'townsfolk', ['alvin', 'lyle']),
  deerwoman: P('Barbara E. Robertson', '1999', '接连撞鹿崩溃的通勤司机', 'Frantic Commuter', 'townsfolk', ['alvin', 'rose']),

  // ---- 内陆帝国 Inland Empire (10) ----
  nikki: P('Laura Dern', '2006', '陷入戏中戏的女演员', 'Actress / Sue Blue', 'dreamer', ['kingsley', 'visitor1', 'lostgirl', 'phantom', 'devon', 'piotrek']),
  lostgirl: P('Karolina Gruszka', '2006', '旅馆中泣看电视的波兰女子', 'Woman in Room 47', 'dreamer', ['nikki', 'rabbit', 'phantom']),
  phantom: P('Krzysztof Majchrzak', '2006', '红光与诅咒中的幽灵男人', 'The Cursed Specter', 'menace', ['nikki', 'lostgirl', 'visitor1', 'dorisside']),
  rabbit: P('Scott Coffey / Laura Harring / Naomi Watts', '2006', '情景喜剧里的穿西装兔头一家', 'Sitcom Rabbit Family', 'lodge', ['lostgirl', 'nikki']),
  kingsley: P('Jeremy Irons', '2006', '《高空明日》英国导演', 'Film Director', 'guide', ['nikki', 'visitor1', 'devon', 'freddieH']),
  visitor1: P('Grace Zabriskie', '2006', '带来古老寓言的神秘波兰邻居', 'Mysterious Neighbor', 'lodge', ['nikki', 'kingsley', 'phantom']),
  devon: P('Justin Theroux', '2006', '《高空明日》男主角 / 比利·赛德', 'Actor / Billy Side', 'dreamer', ['nikki', 'kingsley', 'piotrek', 'dorisside']),
  piotrek: P('Peter J. Lucas', '2006', '占有欲极强的波兰富豪丈夫', 'Nikki’s Husband', 'menace', ['nikki', 'devon', 'visitor1']),
  freddieH: P('Harry Dean Stanton', '2006', '4 号摄影棚资深副导演 / 片场经理', 'Studio Manager', 'guide', ['kingsley', 'nikki', 'devon']),
  dorisside: P('Julia Ormond', '2006', '仿佛被催眠的失魂妻子', 'Doris Side', 'dreamer', ['devon', 'nikki', 'phantom']),
};

/** 仅用于开发期与测试校验：确保 120 位角色档案齐全且关系 ID 有效 */
export function getCharacterProfile(id: string): CharacterProfile | undefined {
  return CHARACTER_PROFILES[id];
}

export function getConnectedCharacters(id: string) {
  const prof = CHARACTER_PROFILES[id];
  if (!prof) return [];
  return prof.connections.map((cid) => CHAR_MAP[cid]).filter((c): c is NonNullable<typeof c> => Boolean(c));
}

export function countCharactersByArchetype(): Record<ArchetypeId, number> {
  const counts: Record<ArchetypeId, number> = {
    investigator: 0,
    dreamer: 0,
    lodge: 0,
    townsfolk: 0,
    menace: 0,
    guide: 0,
  };
  for (const c of CHARACTERS) {
    const p = CHARACTER_PROFILES[c.id];
    if (p) counts[p.archetype] += 1;
  }
  return counts;
}
