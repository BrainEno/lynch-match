import type { SceneKind } from '../art/scenes';

export type UniverseId = 'tp' | 'md' | 'bv' | 'wh' | 'lh' | 'eh' | 'em' | 'du' | 'ss' | 'ie';

export interface Universe {
  id: UniverseId;
  zh: string;
  en: string;
  color: string;
  glow: string;
}

export const UNIVERSES: Universe[] = [
  { id: 'tp', zh: '双峰', en: 'Twin Peaks', color: '#c8283a', glow: '#ff5a5a' },
  { id: 'md', zh: '穆赫兰道', en: 'Mulholland Dr.', color: '#d03a9a', glow: '#40d8e0' },
  { id: 'bv', zh: '蓝丝绒', en: 'Blue Velvet', color: '#3a5ee0', glow: '#8ab0ff' },
  { id: 'wh', zh: '我心狂野', en: 'Wild at Heart', color: '#f08a1c', glow: '#ffc84a' },
  { id: 'lh', zh: '妖夜慌踪', en: 'Lost Highway', color: '#e0a82e', glow: '#fff0a0' },
  { id: 'eh', zh: '橡皮头', en: 'Eraserhead', color: '#b4b4b4', glow: '#ffffff' },
  { id: 'em', zh: '象人', en: 'The Elephant Man', color: '#b89a6a', glow: '#ffe0a0' },
  { id: 'du', zh: '沙丘', en: 'Dune', color: '#d8a04a', glow: '#7ab0ff' },
  { id: 'ss', zh: '史崔特先生的故事', en: 'The Straight Story', color: '#7da83a', glow: '#d8f08a' },
  { id: 'ie', zh: '内陆帝国', en: 'Inland Empire', color: '#bcb83a', glow: '#c08aff' },
];

export const UNI: Record<UniverseId, Universe> = Object.fromEntries(UNIVERSES.map((u) => [u.id, u])) as Record<
  UniverseId,
  Universe
>;

export interface Character {
  id: string;
  zh: string;
  en: string;
  u: UniverseId;
  work: string;
  scene: SceneKind;
  line: string;
}

const C = (
  id: string,
  zh: string,
  en: string,
  u: UniverseId,
  work: string,
  scene: SceneKind,
  line: string,
): Character => ({ id, zh, en, u, work, scene, line });

export const CHARACTERS: Character[] = [
  // 双峰
  C('cooper', '戴尔·库珀', 'Dale Cooper', 'tp', '双峰 / 双峰：回归', 'woods', '把世界当成一桩需要用直觉与咖啡侦破的案子。他的眼神总朝向看不见的地方。'),
  C('laura', '劳拉·帕尔默', 'Laura Palmer', 'tp', '双峰 / 与火同行', 'woods', '一切故事的起点，被塑料包裹的蓝色嘴唇。小镇的完美表面就此裂开。'),
  C('bob', '鲍勃', 'Killer BOB', 'tp', '双峰', 'lodge', '披着牛仔夹克的恶灵，笑声里带着火柴的味道。'),
  C('mfap', '来自异地的人', 'The Man From Another Place', 'tp', '双峰', 'lodge', '红色的小个子，倒着说话，舞步在时间上留下残影。'),
  C('loglady', '木头女士', 'The Log Lady', 'tp', '双峰', 'woods', '怀里抱着的原木记录着林中的一切。她从不开玩笑，除非是木头在开玩笑。'),
  C('audrey', '奥黛丽·霍恩', 'Audrey Horne', 'tp', '双峰', 'roadhouse', '只要唱片转起来，她就会跳舞。会用舌头给樱桃梗打结的危险少女。'),
  C('giant', '巨人', 'The Giant', 'tp', '双峰 / 双峰：回归', 'lodge', '来自更高之处的低语者，手里的金色光球里装着旧时代的电影。'),
  C('mike', '独臂人', 'Mike / The One-Armed Man', 'tp', '双峰', 'woods', '失去的手臂上刻着誓言，他曾是恶灵的同伙，如今只想赎罪。'),
  C('nadine', '娜蒂·赫尔利', 'Nadine Hurley', 'tp', '双峰', 'woods', '用眼罩遮住一只眼睛，全部热情都投给了"无声窗帘杆"。'),
  C('jacoby', '雅各比医生', 'Dr. Jacoby / Dr. Amp', 'tp', '双峰 / 双峰：回归', 'roadhouse', '红蓝镜片后的心理医生，后来变成了镀金铲子的福音传道者。'),
  C('mrc', 'C 先生', 'Mr. C', 'tp', '双峰：回归', 'lodge', '库珀的黑色倒影，眼里没有光，嘴角只有礼貌的残忍。'),
  C('dougie', '道吉·琼斯', 'Dougie Jones', 'tp', '双峰：回归', 'mulholland', '空白的西装里装着一个沉睡的灵魂，在赌场里意外交了好运。'),
  C('gordon', '戈登·科尔', 'Gordon Cole', 'tp', '双峰 / 双峰：回归', 'industrial', '耳背的FBI局长，用最大音量说出最深奥的话。'),
  C('diane', '戴安', 'Diane', 'tp', '双峰：回归', 'mulholland', '被反复提起的名字终于现身——她的磁带、她的冷笑、她的另一个自己。'),
  C('woodsman', '伐木工', 'The Woodsman', 'tp', '双峰：回归', 'industrial', '被烟灰涂黑的脸，收音机里念着一首能让人昏睡的诗。'),
  C('sarah', '莎拉·帕尔默', 'Sarah Palmer', 'tp', '双峰：回归', 'woods', '一位母亲的悲伤。当脸被剥开时，里面是深不见底的黑夜。'),
  C('jeffries', '菲利普·杰弗里斯', 'Phillip Jeffries', 'tp', '双峰 / 双峰：回归', 'lodge', '消失多年的探员，后来以一把冒着蒸汽的水壶的形态继续发言。'),
  C('experiment', '实验体', 'The Experiment', 'tp', '双峰：回归', 'lodge', '纽约玻璃盒与核爆虚空中的苍白无眼实体，口中吐出包裹着鲍勃的黑烟与光球。'),
  C('truman', '杜鲁门警长', 'Sheriff Harry S. Truman', 'tp', '双峰', 'woods', '宽厚而稳重的警长，是小镇里最让人安心的那枚星徽。'),
  C('josie', '乔西·帕卡德', 'Josie Packard', 'tp', '双峰', 'woods', '在抽屉拉手里睁开眼睛的女人，木头记住了她的泪水。'),
  C('owl', '猫头鹰', 'The Owl', 'tp', '双峰', 'woods', '"猫头鹰不是它们看上去的那样。"洞穴壁画上的同心圆正在注视你。'),
  C('wally', '韦利·布兰多', 'Wally Brando', 'tp', '双峰：回归', 'roadhouse', '把《飞车党》穿在身上的青年，说话像在自己的电影里。'),
  C('naido', '奈朵', 'Naido', 'tp', '双峰：回归', 'lodge', '眼睛被皮肤封住的向导，却比任何人都更清楚下一扇门。'),
  C('leland', '利兰·帕尔默', 'Leland Palmer', 'tp', '双峰', 'roadhouse', '一夜白头的父亲，镜子里有另一张他不敢直视的脸。'),
  C('shelly', '雪莉·约翰逊', 'Shelly Johnson', 'tp', '双峰 / 双峰：回归', 'roadhouse', '在双 R 餐厅的咖啡雾气里熬过黑暗婚姻，依然没放弃去爱。'),
  C('norma', '诺玛·詹宁斯', 'Norma Jennings', 'tp', '双峰 / 双峰：回归', 'roadhouse', '双 R 餐厅真正的灵魂，用一块滚烫的樱桃派守住小镇最后的温柔。'),
  C('bobby', '鲍比·布里格斯', 'Bobby Briggs', 'tp', '双峰 / 双峰：回归', 'woods', '曾经狂妄的坏小子，二十五年后穿上了警服，在旧档案前红了眼眶。'),
  C('benhorne', '本杰明·霍恩', 'Benjamin Horne', 'tp', '双峰 / 双峰：回归', 'roadhouse', '大北方旅馆的操盘手，在雪茄烟雾与南北战争沙盘里寻找救赎。'),
  C('hawk', '霍克副警长', 'Deputy Tommy "Hawk" Hill', 'tp', '双峰 / 双峰：回归', 'woods', '比任何人都懂这片森林的追踪者，他知道火光背后藏着什么。'),
  C('lucy', '露西·莫兰', 'Lucy Moran', 'tp', '双峰 / 双峰：回归', 'woods', '警局总机台前最较真的接待员，甜甜圈与分机号都必须严丝合缝。'),
  C('andy', '安迪·布伦南', 'Deputy Andy Brennan', 'tp', '双峰 / 双峰：回归', 'woods', '见不得悲剧的善良副警长，却在白屋的巨幕前独自承接了启示。'),
  C('albert', '阿尔伯特·罗森菲尔德', 'Albert Rosenfield', 'tp', '双峰 / 双峰：回归', 'industrial', '言辞如手术刀般刻薄的法医专家，骨子里却信奉绝对的爱与和平。'),
  C('biged', '大艾德·赫尔利', 'Big Ed Hurley', 'tp', '双峰 / 双峰：回归', 'woods', '在加油站的油污里守了一辈子承诺，终于等来窗外那句久违的告白。'),
  C('windom', '温顿·厄尔', 'Windom Earle', 'tp', '双峰', 'lodge', '陷入疯狂的前联邦探员，把整座小镇摆成了通往黑屋的国际象棋盘。'),
  C('james', '詹姆斯·赫尔利', 'James Hurley', 'tp', '双峰 / 双峰：回归', 'roadhouse', '骑着摩托穿过松林夜色的忧郁青年，总在吉他声与逃离之间徘徊。'),
  C('donna', '唐娜·海沃德', 'Donna Hayward', 'tp', '双峰', 'woods', '劳拉生前最亲密的挚友，戴上她的墨镜后一步步踏入小镇暗面。'),
  C('petemartell', '皮特·马特尔', 'Pete Martell', 'tp', '双峰', 'woods', '清晨湖畔发现那具塑料布包裹遗体的老渔夫，也是小镇最暖心的棋友。'),
  C('catherine', '凯瑟琳·马特尔', 'Catherine Martell', 'tp', '双峰', 'roadhouse', '锯木厂里心机最深的铁腕女掌门，连死里逃生都成了她反击的筹码。'),
  C('majorbriggs', '布里格斯少校', 'Major Garland Briggs', 'tp', '双峰 / 双峰：回归', 'lodge', '执掌蓝书计划的空军少校，在森林深处的白光里看见了爱与恐惧的边界。'),
  C('janiee', '珍妮-E·琼斯', 'Janey-E Jones', 'tp', '双峰：回归', 'mulholland', '把迷糊的道吉照顾得无微不至，却敢在公园里当面把高利贷训得服服帖帖。'),
  C('annie', '安妮·布莱克本', 'Annie Blackburn', 'tp', '双峰', 'roadhouse', '在修道院与双 R 餐厅之间寻得片刻温柔，却因爱上库珀被卷进黑屋的迷雾。'),
  C('leo', '里奥·约翰逊', 'Leo Johnson', 'tp', '双峰', 'woods', '穿梭在夜间森林里的暴戾卡车司机，红靴子踩碎了小镇平静的表象。'),
  C('maddy', '玛蒂·弗格森', 'Maddy Ferguson', 'tp', '双峰', 'woods', '顶着一模一样的面容回到双峰，在眼镜片后悄悄替逝去的表姐追查真相。'),
  C('ronette', '罗内特·普拉斯基', 'Ronette Pulaski', 'tp', '双峰 / 与火同行', 'woods', '穿过铁路桥幸存下来的目击者，眼底映着那晚森林里无法言说的恐惧。'),
  C('haroldsmith', '哈罗德·史密斯', 'Harold Smith', 'tp', '双峰', 'woods', '终年足不出户的兰花守护者，替劳拉秘密藏起了那本最致命的日记。'),
  C('jerryhorne', '杰瑞·霍恩', 'Jerry Horne', 'tp', '双峰 / 双峰：回归', 'woods', '带着法式三明治与奇思妙想晃荡全镇的弟弟，总在迷路时看见更荒诞的幻象。'),
  C('tammy', '塔米·普雷斯顿', 'Tammy Preston', 'tp', '双峰：回归', 'industrial', '蓝玫瑰专案组最冷静敏锐的年轻探员，一笔笔记录下那些不可思议的异象。'),
  C('richardhorne', '理查德·霍恩', 'Richard Horne', 'tp', '双峰：回归', 'roadhouse', '在公路酒吧与荒原之间肆意施暴的危险分子，冷笑里找不到一丝悔意。'),
  C('mitchum', '米彻姆兄弟', 'The Mitchum Brothers', 'tp', '双峰：回归', 'mulholland', '拉斯维加斯赌场里脾气火爆却重情重义的兄弟，一块樱桃派就能赢下他们的忠诚。'),
  C('bushnell', '布什内尔·马林斯', 'Bushnell Mullins', 'tp', '双峰：回归', 'mulholland', '曾经挥拳上擂台的保险公司老派老板，始终替迷糊的道吉留着那道温厚退路。'),
  // 穆赫兰道
  C('betty', '贝蒂·埃尔姆斯', 'Betty Elms', 'md', '穆赫兰道', 'mulholland', '带着梦想抵达好莱坞的金发女孩，梦越亮，阴影越深。'),
  C('rita', '丽塔', 'Rita / Camilla', 'md', '穆赫兰道', 'mulholland', '在车祸之后失去名字，只剩下一个蓝色的盒子和一把钥匙。'),
  C('dianeS', '戴安·塞尔温', 'Diane Selwyn', 'md', '穆赫兰道', 'mulholland', '梦的另一面，疲惫的现实里只有一把左轮枪与一张蓝色桌子。'),
  C('cowboy', '牛仔', 'The Cowboy', 'md', '穆赫兰道', 'desert', '总是只说两句话的神秘人，帽檐下的侧脸在暗处停留。'),
  C('rebekah', '沉默俱乐部歌手', 'Club Silencio Singer', 'md', '穆赫兰道', 'velvet', '"没有乐队，一切都是录音。"她倒下了，歌声却没有停。'),
  C('bum', '餐厅背后的男人', 'The Man Behind Winkie\'s', 'md', '穆赫兰道', 'sepia', '梦里最恐怖的东西，其实只是墙角后面的一张脸。'),
  C('roque', '罗克先生', 'Mr. Roque', 'md', '穆赫兰道', 'mulholland', '坐在轮椅上操控好莱坞的苍白老人，隔着玻璃发号施令。'),
  C('adam', '亚当·凯舍', 'Adam Kesher', 'md', '穆赫兰道', 'mulholland', '被系统一再夺走控制权的导演，墨镜与场记板是他仅剩的盔甲。'),
  C('oldcouple', '梦里的老夫妇', 'The Old Couple', 'md', '穆赫兰道', 'mulholland', '飞机落地时微笑着的老人，最后从门缝下钻了出来。'),
  C('dan', '丹（温基餐厅做梦人）', 'Dan from Winkie\'s', 'md', '穆赫兰道', 'sepia', '在温基餐厅颤抖着讲述同一场噩梦，只想走到墙角后面确认它不存在。'),
  C('coco', '可可·莱努瓦', 'Coco Lenoix', 'md', '穆赫兰道', 'mulholland', '手握庭院钥匙的好莱坞房东，在梦与现实的交界处投来复杂目光。'),
  C('castigliane', '卡斯蒂利亚内兄弟', 'Luigi Castigliane', 'md', '穆赫兰道', 'mulholland', '只抿一口浓缩咖啡便吐进餐巾的幕后大佬，一句话就能改写整部电影选角。'),
  C('camilla', '卡米拉·罗兹', 'Camilla Rhodes', 'md', '穆赫兰道', 'mulholland', '「就是这位姑娘。」——站在现实聚光灯中央的明星，也是所有嫉妒与心碎的起点。'),
  C('bluehaired', '蓝发女士', 'Blue-Haired Lady', 'md', '穆赫兰道', 'velvet', '沉默俱乐部包厢高处静坐的神秘观演者，只吐出一声低沉的「安静」。'),
  C('emcee', '沉默俱乐部报幕人', 'Club Silencio Emcee', 'md', '穆赫兰道', 'velvet', '在聚光灯下宣布「没有乐队，一切都是录音」，亲手撕开整场幻梦。'),
  // 蓝丝绒
  C('jeffrey', '杰弗里·博蒙特', 'Jeffrey Beaumont', 'bv', '蓝丝绒', 'velvet', '在草丛里捡到一只耳朵的少年，他透过衣橱的百叶窗偷看了成年人的世界。'),
  C('dorothy', '桃乐丝·瓦伦斯', 'Dorothy Vallens', 'bv', '蓝丝绒', 'velvet', '在红灯下唱着《蓝丝绒》的歌女，蓝色的丝绒是她的伤口。'),
  C('frank', '弗兰克·布思', 'Frank Booth', 'bv', '蓝丝绒', 'velvet', '吸着气罐、喊着"妈妈"的暴徒，面罩下是一团失控的暴烈。'),
  C('sandy', '桑迪·威廉姆斯', 'Sandy Williams', 'bv', '蓝丝绒', 'field', '梦里白衣的光，她讲述了世界上知更鸟回来的那一天。'),
  C('ben', '本', 'Ben', 'bv', '蓝丝绒', 'velvet', '用工作灯当话筒假唱的绅士，粉底下的眼神温柔得令人发寒。'),
  C('yellowman', '黄衣人', 'The Yellow Man', 'bv', '蓝丝绒', 'velvet', '明明已经中了枪，却仍直直站在客厅里的黄色西装。'),
  C('raymond', '雷蒙德', 'Raymond', 'bv', '蓝丝绒', 'velvet', '弗兰克身旁沉默冷酷的副手，深夜公路上没有一丝多余表情。'),
  C('detwilliams', '威廉姆斯探长', 'Detective John Williams', 'bv', '蓝丝绒', 'velvet', '桑迪的刑警父亲，对兰伯顿镇表象之下的罪恶早有戒备，却低估了暗流之深。'),
  C('paulbv', '保罗', 'Paul', 'bv', '蓝丝绒', 'velvet', '本的豪宅里神情古怪的酒徒，也是杰弗里在荒诞深夜兜风里撞见的怪异同伙。'),
  C('donvallens', '唐·瓦伦斯', 'Don Vallens', 'bv', '蓝丝绒', 'velvet', '被弗兰克绑架当作人质的失踪丈夫，草丛里那只改变一切的断耳正属于他。'),
  // 我心狂野
  C('sailor', '水手·瑞普利', 'Sailor Ripley', 'wh', '我心狂野', 'desert', '"这件蛇皮夹克代表我的个性，也代表我对自由的信仰。"'),
  C('lula', '露拉·福琼', 'Lula Fortune', 'wh', '我心狂野', 'desert', '把爱情当成公路的女孩，卷发里藏着火与香烟的味道。'),
  C('bobbyperu', '鲍比·佩鲁', 'Bobby Peru', 'wh', '我心狂野', 'desert', '丝袜遮面的抢匪，烂牙笑出了整个沙漠的恶意。'),
  C('marietta', '玛丽埃塔·福琼', 'Marietta Fortune', 'wh', '我心狂野', 'desert', '把整张脸涂满口红的母亲，妒忌与爱在红色里混作一团。'),
  C('witch', '邪恶女巫', 'The Wicked Witch', 'wh', '我心狂野', 'desert', '扫帚划过晚霞，从《绿野仙踪》借来的恶意在公路上追着情侣。'),
  C('johnnief', '约翰尼·法拉格', 'Johnnie Farragut', 'wh', '我心狂野', 'desert', '心怀温柔的私家侦探，在荒漠公路的追查里一脚踏进致命陷阱。'),
  C('perdita', '佩尔迪塔·杜兰戈', 'Perdita Durango', 'wh', '我心狂野', 'desert', '在荒漠边境与亡命徒狼狈为奸的冷艳帮凶，笑着把猎物一步步送进伏击圈。'),
  C('santos', '马塞洛·桑托斯', 'Marcello Santos', 'wh', '我心狂野', 'desert', '幕后操控黑帮杀手的冷酷教父，一边与玛丽埃塔调情，一边签下追杀令。'),
  C('goodwitch', '好女巫格琳达', 'The Good Witch', 'wh', '我心狂野', 'desert', '从粉红泡泡里降临在公路尽头的天使，劝说迷途的水手千万别背弃真爱。'),
  // 妖夜慌踪
  C('fred', '弗雷德·麦迪逊', 'Fred Madison', 'lh', '妖夜慌踪', 'hwy', '吹着萨克斯的丈夫，在录像带里被拆成了两个人。'),
  C('renee', '蕾妮 / 爱丽丝', 'Renee / Alice', 'lh', '妖夜慌踪', 'hwy', '一半黑发、一半金发的女人，是欲望与谎言的同一个版本。'),
  C('mystery', '神秘人', 'The Mystery Man', 'lh', '妖夜慌踪', 'hwy', '"我现在就在你家。"他用笑容与电话同时出现在两个地点。'),
  C('pete', '皮特·戴顿', 'Pete Dayton', 'lh', '妖夜慌踪', 'hwy', '凭空从牢房里出现的年轻机修工，把黑暗修到了公路上。'),
  C('eddy', '艾迪先生', 'Mr. Eddy / Dick Laurent', 'lh', '妖夜慌踪', 'hwy', '嫌你车开得慢，就会在后视镜里把你吃掉的男人。'),
  C('sheila', '希拉', 'Sheila', 'lh', '妖夜慌踪', 'hwy', '在霓虹公路边追问真相的恋人，却眼睁睁看着熟悉的人变成陌生影。'),
  C('andyLH', '安迪', 'Andy', 'lh', '妖夜慌踪', 'hwy', '好莱坞山豪宅里端着酒杯的派对主人，神秘人的那通电话正是从他客厅打响。'),
  C('al', '阿尔侦探', 'Detective Al', 'lh', '妖夜慌踪', 'hwy', '面无表情查看神秘录像带的洛杉矶警探，却怎么也算不明白牢房里的掉包谜案。'),
  C('ed', '艾德侦探', 'Detective Ed', 'lh', '妖夜慌踪', 'hwy', '总跟在搭档身旁冷面吐槽的老派刑警，在黄灯走廊里盯着那卷无人承认的磁带。'),
  C('billdayton', '比尔·戴顿', 'Bill Dayton', 'lh', '妖夜慌踪', 'hwy', '守着儿子秘密不肯开口的焦虑父亲，只记得那个夜晚之后一切都不再正常。'),
  // 橡皮头
  C('henry', '亨利·斯潘塞', 'Henry Spencer', 'eh', '橡皮头', 'industrial', '一头冲天头发、拎着包裹的男人，工业世界里最孤单的度假者。'),
  C('baby', '婴儿', 'The Baby', 'eh', '橡皮头', 'industrial', '裹着绷带的细长生物，夜里的啼哭是整个房子的背景音。'),
  C('ladyrad', '暖气片里的女人', 'The Lady in the Radiator', 'eh', '橡皮头', 'industrial', '鼓着脸颊在暖气里唱歌，说"在天堂里一切都很好"。'),
  C('planetman', '星球上的人', 'The Man in the Planet', 'eh', '橡皮头', 'industrial', '在开裂的星球窗边拉动操纵杆，决定了这一切的运转。'),
  C('maryx', '玛丽·X', 'Mary X', 'eh', '橡皮头', 'industrial', '一头爆炸状的卷发，是整场家宴里所有焦虑的避雷针。'),
  C('mrx', '比尔·X', 'Bill X', 'eh', '橡皮头', 'industrial', '餐桌上对着迷你烤鸡僵硬大笑的古怪岳父，三十年的水管工生涯早已麻木了手臂。'),
  C('girlhall', '走廊对面的女孩', 'Beautiful Girl Across the Hall', 'eh', '橡皮头', 'industrial', '敲响亨利房门的神秘金发邻居，把整座工业公寓拖进更深沉的夜梦。'),
  // 象人
  C('merrick', '约翰·梅里克', 'John Merrick', 'em', '象人', 'sepia', '"我不是大象，我是人。"他在帽兜里拼着一座纸质的教堂。'),
  C('treves', '特雷弗斯医生', 'Dr. Frederick Treves', 'em', '象人', 'sepia', '一边愧疚、一边善良的医生，礼帽下的目光总在自责。'),
  C('bytes', '拜茨', 'Bytes', 'em', '象人', 'sepia', '喝着酒、拿着手杖的守夜人，把别人的痛苦当作门票。'),
  C('kendal', '肯达尔夫人', 'Mrs. Madge Kendal', 'em', '象人', 'sepia', '伦敦舞台上光芒四射的名伶，用一首《罗密欧与朱丽叶》让梅里克第一次走进剧院。'),
  C('mothershead', '莫瑟斯黑德护士长', 'Mrs. Mothershead', 'em', '象人', 'sepia', '嘴硬心软的医院护士长，严厉却真心护着梅里克的每一分尊严。'),
  C('carrgomm', '卡尔·戈姆院长', 'Francis Carr Gomm', 'em', '象人', 'sepia', '伦敦医院威严却公正的院长，最终力排众议让梅里克在病房里拥有了永久的家。'),
  C('nightporter', '夜班看门人', 'Night Porter', 'em', '象人', 'sepia', '伦敦医院里贪婪狡猾的夜班守卫，半夜偷偷收门票带酒客闯进病房围观梅里克。'),
  // 沙丘
  C('paul', '保罗·厄崔迪', 'Paul Atreides', 'du', '沙丘', 'dune', '"沉睡者必须醒来。"整片蓝色的眼睛，注视着沙漠与未来。'),
  C('baron', '哈肯能男爵', 'Baron Harkonnen', 'du', '沙丘', 'giedi', '浑身是脓疮的漂浮者，把残忍当作美食。'),
  C('feyd', '菲得·劳萨', 'Feyd-Rautha', 'du', '沙丘', 'giedi', '金属与刀刃之间的年轻继承者，笑容里没有一点温度。'),
  C('jessica', '杰西卡夫人', 'Lady Jessica', 'du', '沙丘', 'dune', '修女会的"声音"，从她唇间涌出的同心圆能改变命运。'),
  C('navigator', '公会领航员', 'The Guild Navigator', 'du', '沙丘', 'dune', '浸在香料气体里的胎儿般生物，靠折叠空间航行。'),
  C('mohiam', '莫希雅姆', 'Reverend Mother Mohiam', 'du', '沙丘', 'dune', '"把手伸进盒子。"高姆刺的针尖抵在你的颈间。'),
  C('sandworm', '沙虫', 'Shai-Hulud', 'du', '沙丘', 'dune', '沙漠真正的主人，同心圆的嘴里有无数闪光的牙。'),
  C('chani', '契妮', 'Chani', 'du', '沙丘', 'dune', '屡次在保罗预知梦里现身的弗雷曼战士，陪伴他穿越厄拉科斯的烈焰与沙暴。'),
  C('gurney', '哥尼·哈莱克', 'Gurney Halleck', 'du', '沙丘', 'dune', '左手弹巴利塞特琴、右手持战刃的厄崔迪剑术大师，至死效忠于年轻公爵。'),
  C('leto', '雷托公爵', 'Duke Leto Atreides', 'du', '沙丘', 'dune', '明知厄拉科斯是陷阱仍率族前往的贵族领袖，在离别前写下「沉睡者必须醒来」。'),
  C('duncan', '邓肯·艾达荷', 'Duncan Idaho', 'du', '沙丘', 'dune', '率先深入沙漠与弗雷曼人结盟的厄崔迪剑士，以性命护下年轻公爵的逃生之路。'),
  C('stilgar', '斯蒂尔格', 'Stilgar', 'du', '沙丘', 'dune', '沉稳刚毅的弗雷曼领袖，最先在保罗身上看见了沙漠传说里的救世征兆。'),
  C('irulan', '伊勒兰公主', 'Princess Irulan', 'du', '沙丘', 'dune', '在星际帝国的帷幕前低语开场——「开始是一个非常微妙的时刻。」'),
  // 史崔特
  C('alvin', '阿尔文·史崔特', 'Alvin Straight', 'ss', '史崔特先生的故事', 'field', '骑着割草机穿过整个中西部，只为去看一眼自己的兄弟。'),
  C('rose', '罗丝', 'Rose Straight', 'ss', '史崔特先生的故事', 'field', '说话慢吞吞、做鸟屋的女儿，沉默里有最诚实的爱。'),
  C('lyle', '莱尔·史崔特', 'Lyle Straight', 'ss', '史崔特先生的故事', 'field', '十年未曾联络的兄长，在看见弟弟骑着割草机抵达门口时红了眼眶。'),
  C('verlyn', '维尔林·海勒', 'Verlyn Heller', 'ss', '史崔特先生的故事', 'field', '在爱荷华乡间酒吧与阿尔文对饮的二战老兵，举杯间终于卸下五十年的战争梦魇。'),
  C('deerwoman', '撞鹿女司机', 'Deer Woman', 'ss', '史崔特先生的故事', 'field', '在爱荷华公路上接连撞到十三头鹿的崩溃通勤者，把整条乡间大道哭成了荒诞剧场。'),
  // 内陆帝国
  C('nikki', '妮基·格蕾丝', 'Nikki Grace / Susan Blue', 'ie', '内陆帝国', 'empire', '角色吞噬演员，两张脸在片场与梦之间叠印。'),
  C('lostgirl', '迷失的女孩', 'The Lost Girl', 'ie', '内陆帝国', 'empire', '在旅馆里哭着看电视的女孩，电视里是一家戴着兔耳的人。'),
  C('phantom', '幻影', 'The Phantom', 'ie', '内陆帝国', 'empire', '嘴里亮着灯泡的男人，红光里是一张怎么也捉不住的脸。'),
  C('rabbit', '兔子', 'The Rabbits', 'ie', '内陆帝国 / 兔子', 'empire', '穿西装的兔头一家，笑声罐头在每一句台词后响起。'),
  C('kingsley', '金斯利·斯图尔特', 'Kingsley Stewart', 'ie', '内陆帝国', 'empire', '执导翻拍片《高空明日》的英国导演，迟迟才说出口那个片场诅咒。'),
  C('visitor1', '1 号访客', 'Visitor #1', 'ie', '内陆帝国', 'empire', '开场敲开妮基家门的神秘波兰邻居，几句怪诞预言让现实与电影彻底重叠。'),
  C('devon', '德文·伯克', 'Devon Berk / Billy Side', 'ie', '内陆帝国', 'empire', '与妮基搭戏的魅力男主角，在片场灯光与戏中戏的边界里越陷越深。'),
  C('piotrek', '皮奥特雷克', 'Piotrek Krol', 'ie', '内陆帝国', 'empire', '气场冰冷的波兰富豪丈夫，在暗影长廊里淡淡警告旁人别碰属于他的东西。'),
  C('freddieH', '弗雷迪·霍华德', 'Freddie Howard', 'ie', '内陆帝国', 'empire', '守在 4 号摄影棚里的老派副导演，总觉得昏暗的片场角落有人在窥视。'),
  C('dorisside', '多丽丝·赛德', 'Doris Side', 'ie', '内陆帝国', 'empire', '在警局惨白灯下低语控诉的女子，仿佛被催眠般被卷进了诅咒的因果链。'),
];

export const CHAR_MAP: Record<string, Character> = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));
