export const stages=[
 ['brainstorm','头脑风暴','组合太空信号与地球物件，发散后选择一个值得继续的问题。','选定灵感与组合依据'],
 ['signal','未来信号','从素材库选取真实信号，区分事实、推测与设计想象。','信号来源；正在发生的变化；为什么值得关注'],
 ['steep','STEEP 分析','从社会、技术、经济、环境、政策五个角度分析变化。','S 社会；T 技术；E 经济；E 环境；P 政策；关键张力'],
 ['challenge','本地挑战','回到具体的人、地方和情境，明确真实需求。','受影响人群；地点与场景；当前痛点；约束；待验证证据'],
 ['pair','信号 × 挑战','解释信号为什么能回应这个挑战，建立设计假设。','选定信号；本地挑战；作用机制；设计假设'],
 ['future','未来解释','把变化、影响与设计机会连接起来。','正在改变什么；为什么重要；未来情境；设计机会'],
 ['concept','概念原型卡','具体描述使用者、交互机制、价值与风险。','项目名称；用户；使用过程；价值；风险；验证计划'],
 ['headline','明日头条','用未来新闻检验你的项目是否有清楚的社会意义。','未来日期；新闻标题；事件；使用者反应；争议'],
 ['roadmap','倒推路线图','从理想未来倒推到今天可以开始的动作。','理想未来；中期里程碑；近期实验；负责人与资源'],
 ['production','制作与呈现','选择适合项目的文档、网页、海报、视频或三维原型。','交付形式；原型链接；测试记录；待完善事项'],
 ['delivery','整理与交付','整理过程、来源和最终成果，保存本次提交快照。','项目摘要；方法过程；资产清单；来源；最终成果；自检']
].map(([id,title,guide,requirement])=>({id,title,guide,requirement}));
export const defaultConfig={title:'太空未来设计工作坊',teacher:'付老师',left:'太空信号',right:'地球产品',instruction:'寻找一个太空处境与地球日常之间意想不到的联系。不要只把两个外形拼在一起，要解释它为谁解决了什么问题。',stages};
export function generateIdeas(left,right,focus='',round=0){if(!left.length||!right.length)throw Error('请在左右两侧各选择至少一个素材');const a=left[round%left.length],b=right[round%right.length];const t=x=>x.title.split('（')[0];return [
 {title:`${t(a)} × ${t(b)}：日常锚点`,text:`为长期驻留者重新设计「${t(b)}」，回应「${t(a)}」中的处境。保留地球产品熟悉的使用动作，让一次日常操作成为稳定情绪与生活秩序的锚点。`,mechanism:`从太空处境提取需求，从地球案例提取使用动作与材料机制。`,test:'先做低保真交互模型，观察使用者能否理解它的用途，以及熟悉感是否真的产生。'},
 {title:`把${t(b)}变成共享仪式`,text:`将「${t(a)}」转译为可被感知的反馈，让「${t(b)}」连接异地的两个人。设计重点是共同参与的时刻，而不是更多功能。`,mechanism:'用同步或异步反馈连接两地体验；优先验证隐私、延迟与使用意愿。',test:'用角色扮演模拟一次完整使用，记录双方什么时候愿意参与、什么时候感到打扰。'},
 {title:`从${t(a)}反向设计地球日常`,text:`以「${t(a)}」的极端约束重新审视「${t(b)}」，把方案带回资源有限、临时居住或长期隔离的地球情境。`,mechanism:'比较太空与地球的共同约束，迁移原理，不直接宣称技术可行。',test:'访问一个具体地球场景的使用者，验证问题是否存在，再测试最小功能原型。'}
].map((x,i)=>({...x,id:`idea-${round}-${i}`,focus,sources:[...left,...right].map(s=>({id:s.id,title:s.title,source:s.source})),note:'组合推演示例，非事实结论。涉及技术和使用效果需进一步核验。'}))}
export function ideaText(idea){return `${idea.title}\n\n设计设想\n${idea.text}\n\n组合逻辑\n${idea.mechanism}\n\n验证方式\n${idea.test}\n\n补充方向\n${idea.focus||'待团队讨论'}\n\n素材来源\n${idea.sources.map(s=>`${s.id} ${s.title}\n${s.source}`).join('\n')}\n\n${idea.note}`}
