// The 20 civics questions marked with an asterisk in USCIS M-1778 (2025 version),
// used for the 65/20 special consideration. Chinese translations are unofficial.
//
// Officials change. Update OFFICIALS from https://www.uscis.gov/citizenship/testupdates
// and the state governor from https://www.usa.gov/states-and-territories.
const OFFICIALS = {
  asOf: "2026-12-12",
  speaker: { zh: "迈克·约翰逊", en: "Mike Johnson" },
  president: { zh: "唐纳德·特朗普", en: "Donald J. Trump" },
  vicePresident: { zh: "J.D.万斯", en: "JD Vance" },
  governor: { zh: "凯西·霍楚尔", en: "Kathy Hochul" }, // New York
};

const QUESTIONS = [
  { no: 2, zh: "美国的最高法律是什么？", en: "What is the supreme law of the land?",
    azh: ["宪法"], aen: ["The (U.S.) Constitution"] },
  { no: 7, zh: "美国宪法有多少条修正案？", en: "How many amendments does the U.S. Constitution have?",
    azh: ["二十七条（27条）"], aen: ["Twenty-seven (27)"] },
  { no: 12, zh: "美国的经济制度是什么？", en: "What is the economic system of the United States?",
    azh: ["资本主义", "自由市场经济"], aen: ["Capitalism", "Free market economy"] },
  { no: 20, zh: "说出美国国会的一项权力。", en: "Name one power of the U.S. Congress.",
    azh: ["制定法律", "宣战", "制定联邦预算"], aen: ["Writes laws", "Declares war", "Makes the federal budget"] },
  { no: 30, zh: "现任众议院议长叫什么名字？", en: "What is the name of the Speaker of the House of Representatives now?",
    dynamic: "speaker" },
  { no: 36, zh: "美国总统的任期是几年？", en: "The President of the United States is elected for how many years?",
    azh: ["四年"], aen: ["Four (4) years"] },
  { no: 38, zh: "现任美国总统叫什么名字？", en: "What is the name of the President of the United States now?",
    dynamic: "president" },
  { no: 39, zh: "现任美国副总统叫什么名字？", en: "What is the name of the Vice President of the United States now?",
    dynamic: "vicePresident" },
  { no: 44, zh: "谁可以否决法案？", en: "Who vetoes bills?",
    azh: ["美国总统"], aen: ["The President (of the United States)"] },
  { no: 52, zh: "美国最高的法院是什么？", en: "What is the highest court in the United States?",
    azh: ["最高法院"], aen: ["Supreme Court"] },
  { no: 61, zh: "你所在的州现任州长是谁？", en: "Who is the governor of your state now?",
    dynamic: "governor" },
  { no: 66, zh: "宣读效忠誓词时，我们是对什么表示忠诚？", en: "What do we show loyalty to when we say the Pledge of Allegiance?",
    azh: ["美国", "国旗"], aen: ["The United States", "The flag"] },
  { no: 74, zh: "欧洲人到来之前，谁居住在美洲？", en: "Who lived in America before the Europeans arrived?",
    azh: ["美洲印第安人", "美洲原住民"], aen: ["American Indians", "Native Americans"] },
  { no: 78, zh: "谁撰写了《独立宣言》？", en: "Who wrote the Declaration of Independence?",
    azh: ["托马斯·杰斐逊"], aen: ["(Thomas) Jefferson"] },
  { no: 86, zh: "乔治·华盛顿因很多事情而闻名，说出一件。", en: "George Washington is famous for many things. Name one.",
    azh: ["“国父”", "美国第一任总统", "大陆军总司令", "制宪会议主席"],
    aen: ["“Father of Our Country”", "First president of the United States", "General of the Continental Army", "President of the Constitutional Convention"] },
  { no: 94, zh: "亚伯拉罕·林肯因很多事情而闻名，说出一件。", en: "Abraham Lincoln is famous for many things. Name one.",
    azh: ["解放了奴隶（《解放奴隶宣言》）", "拯救（维护）了联邦", "南北战争期间领导美国", "美国第16任总统", "发表了《葛底斯堡演说》"],
    aen: ["Freed the slaves (Emancipation Proclamation)", "Saved (or preserved) the Union", "Led the United States during the Civil War", "16th president of the United States", "Delivered the Gettysburg Address"] },
  { no: 113, zh: "马丁·路德·金因很多事情而闻名，说出一件。", en: "Martin Luther King, Jr. is famous for many things. Name one.",
    azh: ["为民权而奋斗", "为全体美国人的平等而努力", "努力确保人们“不以肤色，而以品格被评判”"],
    aen: ["Fought for civil rights", "Worked for equality for all Americans", "Worked to ensure that people would “not be judged by the color of their skin, but by the content of their character”"] },
  { no: 115, zh: "2001年9月11日，美国发生了什么重大事件？", en: "What major event happened on September 11, 2001 in the United States?",
    azh: ["恐怖分子袭击了美国", "恐怖分子劫持两架飞机撞向纽约世界贸易中心", "恐怖分子劫持一架飞机撞向弗吉尼亚州阿灵顿的五角大楼", "恐怖分子劫持的一架飞机在宾夕法尼亚州的一块田地坠毁"],
    aen: ["Terrorists attacked the United States", "Terrorists took over two planes and crashed them into the World Trade Center in New York City", "Terrorists took over a plane and crashed into the Pentagon in Arlington, Virginia", "Terrorists took over a plane originally aimed at Washington, D.C., and crashed in a field in Pennsylvania"] },
  { no: 121, zh: "国旗上为什么有13道条纹？", en: "Why does the flag have 13 stripes?",
    azh: ["因为有13个原始殖民地", "条纹代表原始殖民地"], aen: ["(Because there were) 13 original colonies", "(Because the stripes) represent the original colonies"] },
  { no: 126, zh: "说出三个美国全国性节日。", en: "Name three national U.S. holidays.",
    azh: ["元旦", "马丁·路德·金纪念日", "总统日（华盛顿诞辰）", "阵亡将士纪念日", "六月节（Juneteenth）", "独立日", "劳动节", "哥伦布日", "退伍军人节", "感恩节", "圣诞节"],
    aen: ["New Year’s Day", "Martin Luther King, Jr. Day", "Presidents Day", "Memorial Day", "Juneteenth", "Independence Day", "Labor Day", "Columbus Day", "Veterans Day", "Thanksgiving Day", "Christmas Day"],
    needs: 3 },
];

// Fill in the answers that depend on who holds office.
for (const q of QUESTIONS) {
  if (q.dynamic) {
    const o = OFFICIALS[q.dynamic];
    q.azh = [o.zh];
    q.aen = [o.en];
  }
}
