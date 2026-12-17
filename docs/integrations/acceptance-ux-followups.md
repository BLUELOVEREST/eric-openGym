# openGym Acceptance UX Follow-Ups

Date: 2026-10-31.

Implements the openGym-only follow-ups approved in SparkyFitness's
`docs/superpowers/plans/2026-10-31-sparkygym-test-and-followups.md`.

- Home's Start new workout opens the native workout picker, including freestyle
  and templates, even after multiple completed sessions. It does not create a
  session until the native start flow is used. Existing active sessions and saved
  workout editors remain resumable rather than being overwritten.
- Rest / skip this day opens the existing native date editor. Rest is an explicit
  owner action; displaying guidance never creates a rest note or excuses reminders.
- A covering dated SF plan with an omitted/empty weekday means Rest day. No
  covering plan (including after deletion) means No training arrangement. The
  date sheet retains native routine names and explicit local rest overrides.
  Offline metadata filtering and owner/server cache isolation are unchanged.
- Active and paused connections show peer identity, state, delivery counts and
  management actions without the primary setup invitation row. Re-pair with new
  keys deliberately opens the existing invitation form. Setup, pending approval,
  revoked and expired states retain the import entry. No origins, authorization,
  history consent, transport, stored data or binding rules change.

No session-to-plan association is introduced. Workouts, routines, private notes,
reminders and LAN/history behavior remain native and independently owned.

Two additive source strings are translated in all 19 locale packs, including
explicit pt-BR overrides: Start new workout and No training arrangement.

SF now supplies all 18 built-in circumferences. The BODY read model explicitly
maps SF's existing left/right biceps keys to native upper-arm fields, and maps
forearms, wrists, thighs, calves and ankles to their native left/right fields.
Keep peer wire IDs unchanged. Apply these aliases only to built-in numeric
length measurements in cm; custom definitions and incompatible units must not
overwrite native fields. Regression: `api/test/sparkygym-body.test.js`.

Native rotation rest steps remain Rest, not No training arrangement. A manual
rest override keeps the original scheduled routine in the date-sheet header
with the changed marker and the Rest option selected. Only unarranged gaps use
the empty-plan wording; this does not change actual scheduling or reminders.

Regression coverage: `Home.startdoor.test.jsx`, `sheets.day-note.test.jsx`,
`SparkyGymConnection.test.jsx` and the existing cache tests in
`lib/training-hints.test.js`. Run `npm test`,
`node scripts/check-locales.mjs` and
`node scripts/check-source-strings.mjs --strict` from `frontend/`.

No release build, commit, tag or production deployment is part of this change.
Local desktop/mobile-width browser checks use the existing source-preview stack;
native APK installation remains a separate acceptance step. A full frontend run
covered 553 files; its five failed files were corrected or rechecked outside
the sandbox together with related regressions (149 tests passed). Script tests
need permission to spawn local child processes; do not bypass their assertions.

## 2026-12-17 · 首页与训练历史（手机端、网页端）

五项已在共用 React 页面实现，尚未发布。单核分批回归覆盖首页、日期详情、历史分页、布局偏好、统计、月历与补录。临时浏览器使用模拟数据，360/1280 px 均通过月历、场次详情和分区切换检查；环境缺中文字体，中文换行及原生 APK 仍需真机确认。

### 01 · 首页日期栏与每日训练详情（已实现）

- 首页周日期栏目前一律打开 DayOverride。改为按日期查看当天内容，不默认进入模板选择或修改安排。标题旁增加月历入口，不依赖连续训练卡片。区分已完成、有计划未练、休息、其他运动和无安排，不能把无记录推断为休息。
- 过去：优先展示当天所有实际训练，可逐场查看详情；无记录显示空状态。提供预填所选日期的补录、其他运动、恢复活动和备注入口。已有记录可追加另一场，不默认覆盖。保留查看当天安排的能力。
- 今天：展示训练提示和全部已完成场次，有进行中训练时可继续，否则可开始新训练。保留休息日、补录和备注入口。
- 未来：查看 SparkyFitness 提示和 openGym 本地模板，可主动调整本地模板，不提供开始或补录。
- 周安排归 SparkyFitness，openGym 记录实际训练。提示、模板和实练不强制关联；浏览日期不写入安排，不改变提醒、同步方向或协议。

### 02 · 每日历史按时段分组、按场次摘要（已实现）

- 首页日期、月历、统计热力图、全部历史等按天查看入口统一展示。按记录所属日期和实际开始时间分组，不从计划猜测时间。时段边界待确认，缺少可靠时间的记录单列「时间未记录」。
- 每个时段内按开始时间排列，一场一张紧凑卡片，同一时段多场也不合并。显示开始时间、训练名、时长及动作名 × 完成组数；默认不铺开重量、次数、逐组数据。点击卡片进入原有场次详情，保留实际负重、编辑和媒体等能力。
- 默认只统计完成的正式组，每个动作一行，完整动作列表可滚动查看。凌晨、早上、中午、下午、晚上分别从 00、06、11、14、18 点开始。保持活动、恢复和备注可见，不把它们计作力量训练组数。

### 03 · 首页精简（已实现）

- 首页不再默认展示连续训练周数和体重，统计页保留。优先利用现有「首页 → 自定义 → 隐藏」，不关闭全局功能，不影响体重同步、负重计算或统计。
- 如调整默认布局，尊重已有用户的显式偏好；月历入口独立于连续训练卡片。注意每周肌群组数提示目前共用该卡片，不能随之意外丢失。

### 04 · 统计页使用真正的标签切换（已实现）

- 手机和网页共用 StatsIndex，目前是长页锚点导航。改为只展示选中分区，切换时从该分区顶部开始，不播放跨分区滚动动画；上下滑动只浏览当前分区，不自动切换标签。
- 保留自定义排序、隐藏、按数据可用性展示分区，以及切换时的统计周期、动作选择等状态。无指定目标时默认打开首个可见分区。
- 保留现有分区直达链接。只有明确指向具体卡片的入口（如计划页的每周肌群训练量）才在选中目标分区后定位到卡片。

### 05 · 统计概览优先展示活动热力图（已实现）

- 手机和网页的「统计 → 概览」默认顺序中，将「活动（过去 12 个月）」热力图从第六位移到第二位，紧跟包含训练次数的汇总卡片。其余卡片相对顺序不变。
- 保留用户自定义排序和隐藏设置，不改动热力图的统计口径与交互。
