#!/usr/bin/env python3
"""Generate missing student-space mockups with gpt-image-2, using the existing Notion mocks as style refs."""
import base64, json, sys, time, yaml, requests
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

cfg = yaml.safe_load(open('/root/.hermes/profiles/yiwen/config.yaml'))['model']
BASE_URL, KEY = cfg['base_url'].rstrip('/'), cfg['api_key']
D = Path('/root/morrow-platform/docs/design/2026-11-03-学生工作区全套')
OUT = Path('/root/morrow-shots/gen'); OUT.mkdir(exist_ok=True)
orig = {x['name']: x['prompt'] for x in json.load(open(D / 'prompts.json'))}
BASE = orig['01-我的空间'].split('SCREEN:')[0]
STYLE = ("REFERENCE IMAGES: images 1-3 are approved screens of this exact product. Copy their app shell exactly: "
         "slim left icon rail with 'm·' logo and two tiny project thumbnails, thin top bar with the 'morrow' wordmark and breadcrumb, "
         "the same warm off-white background, serif Songti-style large page headings, small sans body text, hairline dividers, "
         "tiny realistic photo avatars, small black primary buttons, outlined secondary buttons. Do not invent a different style. "
         "Workshop: 太空未来设计训练营, teacher 付老师. Four stages: 灵感碰撞, 研究探索, 概念发展, 制作与交付. "
         "All Chinese text must be crisp, correct and readable.\n")

SCREENS = {
 '14-提交与教师反馈': orig['14-提交与教师反馈'].split('SCREEN:')[1].replace('five-stage', 'four-stage').replace('提出概念', '概念发展'),
 '16-阶段任务详情': "Student stage task detail page, a sub page under 我的课堂. Top-left small '‹ 返回课堂' link, breadcrumb 我的课堂 / 太空未来设计训练营 / 概念发展. Serif heading '概念发展' with a small status '进行中' and deadline '截止 11月20日 示例'. Left main column: section 老师的要求 with a short paragraph from 付老师 and his tiny photo; section 必交成果 as a quiet checklist of three items (概念草案, 海报初稿, 研究笔记) each showing whether a version is selected, e.g. '已选 v3' or '未选择'; section 通过规则 one line '教师审核通过后进入下一阶段，未通过可继续探索'. Right narrow column: 阶段进度 vertical four-step list with the third current; 参考资料 with two small resource rows (讲义 PDF, 案例视频). Bottom of main column: black primary button '进入团队项目' and outlined '选择版本并提交'. No stats tiles, no charts.",
 '17-课程阅读与视频': "Student course reading and video page, a sub page under 我的课堂. Top-left '‹ 返回课堂'. Left narrow outline list of 课程资料 with 5 items (short lecture video, PDF 讲义, case study, reading) and the current one highlighted. Center: a well composed 16:9 video player paused on a warm lunar habitat interior scene (not a talking head), thin progress bar, time 03:12 / 08:40, below it serif title '从两条线索开始' and a short readable article with two paragraphs, one sentence highlighted pale yellow with a tiny floating action '引用到项目'. Right 280px column titled 我的摘录 with two saved excerpt snippets each with timestamp or page and a small '放到画布' link, and at the bottom an outlined button '把这节资料引用到项目'. Calm reading layout.",
 '18-作品档案': "Student 作品档案 page under 我的空间 (portfolio archive across projects). Secondary nav same as reference with 作品档案 current. Serif heading '作品档案' with one-line subtitle '跨项目积累的作品与个人贡献'. A quiet filter row of text tabs 全部 / 海报 / 网页 / 笔记 / 视频 / 模型, and at right outlined '导出' and black '创建项目展示页'. Main: editorial masonry of 7 real-looking work thumbnails grouped under two small project headings 月球上的一封家书 and 把传统带进日常: lunar poster, web prototype screenshot, research note page, storyboard frame, small 3D kiosk render, pattern mug product photo, pattern sketch. Under each thumbnail tiny caption: title, 'v3', role like '我主笔' or '与王适合作', small avatars. Right slim column '我的贡献' as a plain list: three lines such as '主笔 4 件 · 参与 3 件 示例', recent adopted versions. No stat tiles, no charts.",
 '19-项目展示页': "Student project showcase builder page (项目展示页), sub page of 作品档案. Top-left '‹ 返回作品档案', breadcrumb, top right a small visibility selector '仅团队可见' with a lock icon, outlined '预览' and black '发布展示页'. Left 260px panel '选择作品与版本': list of 5 project works each with tiny thumbnail, name, a version dropdown like 'v4 采用稿', a checkbox, and drag handle; three are checked. Center: live preview of an elegant editorial showcase page for 月球上的一封家书: large lunar poster hero, serif title, short editable intro paragraph with a subtle text cursor, then a two-column section showing web prototype screenshot and research note excerpt, team credits 林可 王适 陈知遥 with tiny avatars. A thin note under the header '发布前请确认范围 · 团队内容不会自动公开'. Calm, like a beautiful portfolio editor.",
 '20-通知与团队动态': "The 我的空间 home screen exactly like reference image 1 (heading 继续你的创作, three project covers) but with a right 340px drawer open titled '通知与动态'. Drawer has text tabs 全部 / 与我有关 / 教师反馈, then a chronological list: '付老师 给「概念草案 v2」留下反馈 · 需要修改' with teacher photo; '王适 修改了 月球家书海报 v3→v4' with tiny poster thumbnail; '陈知遥 在 研究笔记 留言' with a quoted line; an '更早' divider; '林可 上传了 月面生活访谈.pdf'. Each row has a small avatar, time such as '10 分钟前', an unread dot on the first two and a small '定位' arrow link. At the drawer bottom a text link '全部标为已读'. The main page is slightly narrowed, not dimmed.",
 '21-团队空间': "Student 团队空间 page under 我的空间, secondary nav with 团队空间 current. Serif heading '团队空间', subtitle '和同学一起推进的项目'. Top right outlined '加入项目' and black '新建团队项目'. Main: two generous team project rows (not tiles). Row 1: lunar poster cover at left, '月球上的一封家书', '太空未来设计训练营 · 概念发展阶段', three tiny photo avatars 林可 王适 陈知遥 with roles, last change '王适 10 分钟前修改了海报', a small unread note '2 条新留言', arrow button. Row 2: a different team project '校园共享工具箱' with website cover, two avatars. Below a section '我的个人草稿' with a subtle explanation '个人草稿只有你能看到，选择后才会分享到团队' and two small draft items each with a text link '分享到团队…'. A small centered dialog is NOT shown. Calm and airy.",
 '22-创作额度': "The lunar project canvas (like reference image 3 background: pale canvas with poster version stack and note cards) with a right 320px drawer open titled '创作额度'. Drawer content: a line '本次将使用 · 班级额度' with a small switch link '更换'; two quiet rows 班级额度 '剩余 1,240 点 示例' and 个人额度 '剩余 80 点 示例' with thin hairline progress bars in charcoal (no colors); section '本次预计' showing '生成视频分镜 · 约 120 点 示例' with a quality selector 标准 / 高清; section '最近明细' with four small rows (who initiated with tiny avatar, task, points, time); footer text '不会自动使用个人额度' and an outlined button '申请追加'. Bottom of canvas keeps the single AI composer. Minimal, no gauges, no pie charts.",
}
REFS = ['01-我的空间.png', '02-课堂与工作坊.png', '13-团队活动与权限.png']

def gen(name):
    out = OUT / f'{name}.png'
    if out.exists(): return name, 'cached'
    prompt = BASE + STYLE + 'SCREEN: ' + SCREENS[name]
    files = [('image[]', (r, open(D / r, 'rb').read(), 'image/png')) for r in REFS]
    t = time.time()
    for attempt in range(3):
        try:
            r = requests.post(f'{BASE_URL}/images/edits', headers={'Authorization': f'Bearer {KEY}'},
                              data={'model': 'gpt-image-2', 'prompt': prompt, 'size': '1536x960', 'n': '1', 'quality': 'high'},
                              files=files, timeout=420)
            if r.status_code == 200:
                d = r.json()['data'][0]
                raw = base64.b64decode(d['b64_json']) if d.get('b64_json') else requests.get(d['url'], timeout=120).content
                out.write_bytes(raw)
                return name, f'ok {time.time()-t:.0f}s'
            err = f'{r.status_code} {r.text[:300]}'
        except Exception as e:
            err = repr(e)[:300]
        time.sleep(5)
    return name, 'FAIL ' + err

names = sys.argv[1:] or list(SCREENS)
with ThreadPoolExecutor(3) as ex:
    for n, s in ex.map(gen, names): print(n, s, flush=True)
