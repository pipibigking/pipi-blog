/**
 * 我的简历 / 项目展示配置
 * --------------------------------------------------------------------------
 * · profile：简历抬头信息（姓名、求职意向、教育、联系方式），页面顶部直接展示，
 *   让 HR / 面试官不用下载 PDF 就能一眼看清「是谁、要什么岗位」。
 * · resumePdf：把 PDF 放进 public/assets/files/ 后填写站点内路径。
 * · resumePreviewPages：PDF 预览用的逐页图片（比直接加载 3MB PDF 快得多）。
 * · resumeSections：结构化的简历正文（教育 / 实习 / 奖项 / 技能 / 自我评价）。
 * · projects：项目展示，左侧放项目实体（视频或链接封面），右侧写介绍。
 */

export type ResumeProject = {
	title: string;
	year: string;
	category: string;
	description: string;
	highlights?: string[];
	tags: string[];
	video?: string;
	poster?: string;
	link?: string;
	linkLabel?: string;
	// 可选的第二入口（如 GitHub 源码），与主链接并排展示
	sourceLink?: string;
	sourceLinkLabel?: string;
	featured?: boolean;
	// 简历里最想让人记住的一句话成果，会以高亮条展示
	metric?: string;
};

export type ResumeMetric = {
	value: string;
	label: string;
	note: string;
};

export type ResumeSectionItem = {
	title: string;
	subtitle?: string;
	period?: string;
	description?: string;
	bullets?: string[];
};

export type ResumeSection = {
	id: string;
	icon: string;
	title: string;
	enTitle: string;
	items: ResumeSectionItem[];
};

export type ResumeSkillGroup = {
	category: string;
	icon: string;
	items: string[];
};

export const resumeConfig: {
	profile: {
		name: string;
		nickname: string;
		role: string;
		tagline: string;
		graduation: string;
		school: string;
		major: string;
		degree: string;
		period: string;
		city: string;
		age: string;
		phone: string;
		email: string;
		wechat: string;
		blog: string;
		github: string;
		gitee: string;
		target: string;
	};
	metrics: ResumeMetric[];
	resumePdf: string;
	resumePreviewPages: string[];
	sections: ResumeSection[];
	skills: ResumeSkillGroup[];
	projects: ResumeProject[];
} = {
	profile: {
		name: "张俊",
		nickname: "屁屁大王",
		role: "游戏客户端开发（UE5 / C++）",
		tagline:
			"把玩法做成能复用的框架，把卡顿量化到具体调用栈再动手。2027 届应届生，目前在数字孪生方向做 UE 客户端实习。",
		graduation: "2027 届应届生",
		school: "华东交通大学",
		major: "测绘工程（自修软件工程核心课程）",
		degree: "本科",
		period: "2023.09 - 2027.06",
		city: "广东深圳",
		age: "21 岁",
		phone: "136-9799-2934",
		email: "2807380340@qq.com",
		wechat: "zsbqhzr777",
		blog: "pipihome.traesite.cn",
		github: "github.com/pipibigking",
		gitee: "gitee.com/zj2807380340",
		target: "魔方工作室群",
	},

	metrics: [
		{ value: "28×", label: "性能优化", note: "背包单帧 500ms → 18ms" },
		{ value: "8 层", label: "GAS 战斗框架", note: "同一套框架驱动玩家与敌人" },
		{
			value: "19 个",
			label: "背包功能模块",
			note: "三层对象模型，新增内容零改码",
		},
		{ value: "4 项", label: "国家级竞赛奖项", note: "含全国一等奖 1 项" },
	],

	resumePdf: "/assets/files/zhangjun-game-client-resume.pdf",
	// PDF 预览用的逐页图片（比直接加载 3MB PDF 快得多），按页顺序填写
	resumePreviewPages: [
		"/assets/files/resume-pages/resume-1.webp",
		"/assets/files/resume-pages/resume-2.webp",
	],

	sections: [
		{
			id: "education",
			icon: "material-symbols:school-rounded",
			title: "教育经历",
			enTitle: "EDUCATION",
			items: [
				{
					title: "华东交通大学",
					subtitle: "测绘工程（自修软件工程核心课程）· 本科",
					period: "2023.09 - 2027.06",
					bullets: [
						"核心课程：数据结构与算法、计算机图形学、面向对象程序设计（C++ / C#）、计算机网络、操作系统、计算机组成原理、数据库原理、软件工程、线性代数、概率论与数理统计",
					],
				},
			],
		},
		{
			id: "internship",
			icon: "material-symbols:work-history-rounded",
			title: "实习经历",
			enTitle: "INTERNSHIP",
			items: [
				{
					title: "深圳悦诚节能科技",
					subtitle: "UE 数字孪生开发实习生（游戏客户端方向）",
					period: "2026.07 - 至今",
					description:
						"数字孪生仿真客户端｜蓝图 → C++ 工程化重构 · AIGC 资产管线",
					bullets: [
						"引擎工程化重构：主导存量蓝图业务向 C++ 工程迁移，按职责拆分模块重建 Runtime 架构；实现天气光照系统、鸟瞰视角漫游与预设运镜基础设施，完成从低效蓝图脚本到高性能 C++ 客户端的完整迭代。",
						"构建发布与跨平台：利用 Agent 工具开发项目配套辅助插件，完成 Windows 开发程序的 Linux 打包适配与国产化操作系统运行配置，覆盖「构建—发布—部署」完整链路。",
						"AIGC 3D 资产管线：基于腾讯混元 3D + Blender MCP 构建「AI 生成 → 人工审批 → 精修入库」资产生产管线，压缩建模交付周期；搭建后台 AI 助手，自然语言问答响应 15s → 5s。",
					],
				},
			],
		},
		{
			id: "awards",
			icon: "material-symbols:workspace-premium-rounded",
			title: "奖项荣誉",
			enTitle: "AWARDS",
			items: [
				{
					title: "2025 全国大学生测绘学科创新创业智能大赛 · 程序设计",
					subtitle: "全国一等奖",
					period: "2025",
				},
				{
					title: "第十五届蓝桥杯 · Python B 组",
					subtitle: "全国二等奖",
					period: "2025",
				},
				{
					title: "第 18 届中国大学生计算机设计大赛",
					subtitle: "全国三等奖",
					period: "2025",
				},
				{
					title: "第十九届「挑战杯」",
					subtitle: "省级二等奖",
					period: "2025",
				},
			],
		},
	],

	skills: [
		{
			category: "游戏引擎",
			icon: "material-symbols:sports-esports-rounded",
			items: [
				"UE5（C++ Gameplay 框架 · GAS · 3C）",
				"动画状态机 / 混合空间",
				"Enhanced Input",
				"行为树",
				"Niagara / MetaSound",
				"网络复制与预测",
				"Unity（C# · 泛型对象池 · 状态机 · DOTween）",
			],
		},
		{
			category: "语言与基础",
			icon: "material-symbols:code-rounded",
			items: [
				"C++（继承多态 · 组件化 · 事件委托）",
				"UObject 反射 / CDO · 内存管理 · 模板与 STL",
				"C# · Python · TypeScript",
				"数据结构与算法",
				"计算机网络 · 计算机图形学 · 3D 数学",
			],
		},
		{
			category: "工程 · 全栈 · 部署",
			icon: "material-symbols:build-circle-rounded",
			items: [
				"Unreal Insights 性能分析",
				"Git · Blender（建模 / UV / 材质）",
				"多系统环境切换（Windows / Linux / 国产化）",
				"Vue 3 · Three.js · FastAPI / SQLite",
				"前后端独立开发 · 服务器部署",
			],
		},
		{
			category: "AI 工程能力",
			icon: "material-symbols:neurology",
			items: [
				"本地部署开源大模型，完成量化与显存调优，构建离线可用的推理与知识问答环境",
				"RAG 检索增强：文档解析 → 分块 → Embedding → 向量库检索 → 重排 → 生成，沉淀团队知识库",
				"Harness 与 MCP：Codex / Claude Code / DeepSeek Harness / Trae AI 等做 AI 结对开发",
				"接入 Blender MCP 与 UE MCP，让 Agent 驱动场景搭建、资产批量编辑与编译报错定位",
			],
		},
	],

	projects: [
		{
			title: "UE5 GAS 多人技能与战斗系统",
			poster: "/assets/images/projects/ue-gas-combat.webp",
			year: "2026.05 - 2026.08",
			category: "个人项目 · C++ / 蓝图 / GAS",
			metric: "八层落地，同一套框架驱动玩家与敌人，新增技能只配资产不改代码",
			description:
				"以 GAS 为底座从零搭建可复用技能与战斗框架，按「ASC 初始化 → 属性与效果 → 能力授予与输入 → 标签治理 → 战斗内容 → 伤害管线 → 联机同步 → 天赋成长」八层落地，覆盖冲刺、轻重击、三连击、AOE、投射物、护盾、受击死亡与反应式被动等十余个技能，Listen Server 完成双端联调。",
			highlights: [
				"框架与 ASC 归属：C++ 基类实现 IAbilitySystemInterface，玩家 ASC 挂 PlayerState（死亡重生不丢技能与冷却），敌人挂 Pawn；复制模式按对象取 Mixed / Minimal。",
				"标签治理：冷却、消耗、互斥与打断全部收敛到 GameplayTag；互斥由装备、受击能力反向声明 Activation Blocked Tags，新增技能无需改动判断逻辑。",
				"伤害管线：伤害先写入 Damage 元属性，再按「护盾 → 生命」依次分配；减伤实现为 ExecutionCalculation 而非 GE 配置，改一处即对全部伤害来源生效。",
				"联机同步：能力副作用按 Net Mode 挡掉客户端重复执行；技能栏监听 OnRep_ActivateAbilities 在复制到达时重填，而不是用 Delay 掩盖开局为空。",
				"天赋成长：天赋做成 PrimaryDataAsset，只复制 TArray<STalentGranted>、句柄留在服务器；升级就地调整等级，避免 DOT 重置与冷却清零。",
			],
			tags: [
				"UE5.6",
				"C++",
				"GAS",
				"GameplayTag",
				"Enhanced Input",
				"UMG",
				"网络复制与预测",
				"PrimaryDataAsset",
				"Unreal Insights",
			],
			sourceLink: "https://github.com/pipibigking",
			sourceLinkLabel: "GitHub",
			featured: true,
		},
		{
			title: "UE5 数据驱动背包与交互系统",
			poster: "/assets/images/projects/ue-inventory-system.webp",
			year: "2026.09 - 2026.11",
			category: "个人项目 · C++ / UMG",
			metric: "单帧 500ms → 18ms，约 28× 性能优化",
			description:
				"独立设计并实现可复用的 UE5 物品与交互框架，以「物品定义（CDO）→ 物品实例（每件状态）→ 片段 / 动作（可插拔能力）」三层对象模型承载数据与行为，支撑堆叠、装备、快捷栏、分类筛选、详情面板、容器宝箱、存档与虚拟化列表等 19 个功能模块。",
			highlights: [
				"性能优化：构造 1000 堆 / 约 2 万可拾取物压测复现卡顿，用 Unreal Insights 下钻定位到销毁阶段 Set User Focus 被调用 1000 次，修复后降至 200ms；再将 Wrap Box 全量重建改为 Tile View 虚拟化 + User Object List Entry 复用 + 局部刷新，稳定 18ms。",
				"三层对象模型：定义以 CDO 存共享配置，实例以 TMap<GameplayTag,float> 存每件独有状态，能力经 Instanced 片段 + 动作子对象按需挂载，新增物品只配数据资产、新增行为只加动作蓝图。",
				"数值修改器模型：以「基础 500 → +100 → ×0.5 → 卸装 → ×2 = 400 ≠ 500」证明加减必然漂移，改为「基础值只读 + 修改器列表（Override / Add / Multiply）+ 每次重算」，语义与 GAS GameplayEffect 对齐。",
				"生命周期与一致性：把丢弃、拾取、跨容器转移、读档统一收敛为「读快照 → 重建实例」一条路径；操作键从数组索引迁移到物品实例，修复「筛选后点药水却装备斧头」的身份错位。",
			],
			tags: [
				"C++",
				"UObject 反射 / CDO",
				"GameplayTag",
				"Instanced 子对象",
				"UMG Tile View",
				"SaveGame",
				"Unreal Insights",
			],
			sourceLink: "https://github.com/pipibigking",
			sourceLinkLabel: "GitHub",
			featured: true,
		},
		{
			title: "FPS 第一人称射击游戏",
			poster: "/assets/images/projects/fps-game.webp",
			year: "2026.05 - 2026.06",
			category: "UE5 蓝图 → C++ 混合架构",
			metric: "纯蓝图项目重构为 C++ 混合架构",
			description:
				"模块化武器与 3C 的完整 FPS 雏形：武器基类 + 子蓝图继承实现换弹、开火、射击模式切换；Enhanced Input 统一移动 / 视角 / 射击 / 瞄准；动画蓝图 + 混合空间覆盖换弹、冲刺、瞄准；5 种物理材质驱动弹孔、特效与音效；行为树实现 Patrol / Chase。",
			highlights: [
				"武器系统：基类沉淀通用流程，子蓝图只填配置，新增武器不需要复制逻辑。",
				"输入与表现：Enhanced Input 统一全部操作；动画蓝图 + 混合空间覆盖换弹、冲刺、瞄准三种状态。",
				"物理反馈：5 种物理材质分别驱动弹孔、特效与音效，命中反馈按材质区分。",
				"架构演进：项目前期为纯蓝图，后期按「能复用 / 需性能」拆出 C++ 基类，形成混合架构。",
			],
			tags: [
				"UE5",
				"3C",
				"Enhanced Input",
				"行为树",
				"Niagara",
				"MetaSound",
				"物理材质",
			],
			sourceLink: "https://github.com/pipibigking",
			sourceLinkLabel: "GitHub",
		},
		{
			title: "洛克王国世界 · 异色精灵图鉴平台",
			year: "2026.04 - 2026.05",
			category: "全栈独立开发 · AI Agent 全流程",
			metric: "以 AI Agent 为主力独立完成开发与上线",
			description:
				"以 Trae AI / Claude Code 为主 Agent，结合 DeepSeek / Kimi 与自定义 Skill / Rule 独立完成图鉴站开发，支持精灵展示、多条件筛选、价格标注与后台管理，并完成阿里云 ECS 部署上线。",
			highlights: [
				"前台：分组 / 赛季 / 类型 / 属性多维叠加筛选、关键词搜索与多维度排序，1024×1024 高清立绘详情弹窗。",
				"后台：精灵增删改查与拖拽排序、批量上下架、公告与留言管理、管理员账号及审计日志，配套 JWT 登录鉴权与路由守卫。",
				"交付方式：AI Agent 全流程开发 + 阿里云 ECS 部署上线，覆盖从需求到线上可用产品的完整闭环。",
			],
			tags: [
				"Vue 3",
				"TypeScript",
				"Vite",
				"Tailwind CSS",
				"FastAPI",
				"SQLite",
				"阿里云 ECS",
				"Trae AI",
				"Claude Code",
			],
			poster: "/assets/images/projects/luoke-yise-platform.webp",
			link: "https://pipiyise.traesite.cn/",
			linkLabel: "在线体验",
			sourceLink: "https://github.com/pipibigking/luokewangguo-quanzhan",
			sourceLinkLabel: "GitHub 源码",
		},
		{
			title: "个人博客（本站）",
			year: "2026",
			category: "前端 / 站点工程",
			metric: "双主题静态站，构建期全自动产物",
			description:
				"基于 Astro + Svelte + TypeScript 的个人站，文章用 Markdown / MDX 管理，构建期自动生成图标、LQIP 与 Pagefind 索引，产出纯静态 dist 部署在腾讯云 CloudBase。Aemeath 壁纸风与 Pure 简洁阅读风两套主题是站点的主要特色。",
			highlights: [
				"整体架构与视觉：双站点主题、深浅色独立存储、响应式导航、首页角色立绘与壁纸轮播。",
				"交互体系：Swup 无刷新切页保持侧栏稳定、沉浸式影院播放器、背景视频轮播与声音开关、全局 BGM 与歌词、樱花特效、站点统计与搜索。",
				"内容构建链路：草稿过滤、图片模糊占位、字体子集化、RSS / Sitemap / Pagefind，构建后一键上传静态托管。",
			],
			tags: [
				"Astro",
				"Svelte",
				"TypeScript",
				"Tailwind CSS",
				"Pagefind",
				"CloudBase",
			],
			poster: "/assets/images/projects/pipi-blog-home.webp",
			link: "https://pipihome-awkward-flyingfish-d8c3geffd15d7.webapps.tcloudbase.com/",
			linkLabel: "访问在线站点",
			sourceLink: "https://github.com/pipibigking/pipi-blog",
			sourceLinkLabel: "GitHub 源码",
		},
		{
			title: "更多 UE5 / Unity 练手项目",
			year: "2025 - 2026",
			category: "架构练习",
			metric: "继承架构 · 伤害解耦 · 对象池规避 GC",
			description:
				"UE5 跑酷解密、坦克对战合集（继承架构 + 伤害解耦）与 Unity 塔防（泛型对象池规避 GC）等一批以「练架构」为目的的小项目，用来验证不同的复用与性能方案。",
			highlights: [
				"坦克对战：验证继承架构 + 伤害解耦在多兵种下的可维护性。",
				"Unity 塔防：用泛型对象池规避子弹与敌人的 GC 抖动。",
			],
			tags: ["UE5", "Unity", "C#", "对象池", "架构设计"],
		},
	],
};
