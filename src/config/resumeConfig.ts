/**
 * 我的简历 / 项目展示配置
 * --------------------------------------------------------------------------
 * · resumePdf：把 PDF 放进 public/assets/files/ 后填写站点内路径，
 *   例如 "/assets/files/resume.pdf"。留空时页面显示占位提示，不会输出死链。
 * · projects：左侧放项目实体（视频或链接封面），右侧写介绍。
 *   video  / link 二选一或都填；video 为 public 下的路径，link 为外链。
 *   poster 可选，填写视频封面图（public 下的路径）。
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
};

export const resumeConfig: {
	resumePdf: string;
	projects: ResumeProject[];
} = {
	// TODO: 上传自己的 PDF 后取消注释并改成真实路径
	// resumePdf: "/assets/files/resume.pdf",
	resumePdf: "",

	projects: [
		{
			title: "个人博客：从零搭建与持续改版",
			year: "2026",
			category: "前端 / 全栈",
			description:
				"基于 Astro 与 Svelte 搭建的二次元风格个人站点，包含文章、相册、留言、站点统计与双主题阅读模式。这里可以写项目背景、你负责的部分，以及最终成果。",
			highlights: [
				"负责整体信息架构与视觉设计，完成响应式布局与主题切换。",
				"实现樱花特效、封面自适应与本地音乐播放器等交互细节。",
			],
			tags: ["Astro", "Svelte", "TypeScript"],
			// video: "/assets/videos/project-demo.mp4",
			// poster: "/assets/images/projects/blog-cover.webp",
			link: "/posts/build-rainzt-blog/",
			linkLabel: "查看建站记录",
			featured: true,
		},
		{
			title: "洛克王国异色精灵展示平台",
			year: "2026",
			category: "全栈 / 数据展示",
			description:
				"基于 Vue 3 + TypeScript + FastAPI + SQLite 的异色精灵图鉴与后台管理平台，收录 246 只异色精灵及首领化形态，数据同步自洛克王国 BWIKI。",
			highlights: [
				"前台支持分组 / 赛季 / 类型 / 属性多维叠加筛选、关键词搜索与多维度排序，并提供 1024×1024 高清立绘详情弹窗。",
				"后台实现精灵增删改查与拖拽排序、批量上下架、公告与留言管理、管理员账号及审计日志，配套 JWT 登录鉴权与路由守卫。",
				"集成留言板、滚动公告、粒子背景与可拖动棱镜球等交互；提供一键启动与部署脚本，支持前后端一体化托管。",
			],
			tags: ["Vue 3", "TypeScript", "FastAPI", "SQLite", "Tailwind CSS", "Vite"],
			poster: "/assets/images/projects/luoke-yise-platform.webp",
			link: "https://pipiyise.traesite.cn/",
			linkLabel: "在线体验",
			sourceLink: "https://github.com/pipibigking/luokewangguo-quanzhan",
			sourceLinkLabel: "GitHub 源码",
			featured: true,
		},
		{
			title: "项目示例：在这里换成你的作品",
			year: "2026",
			category: "项目 / 作品",
			description:
				"复制这一项即可新增项目。左侧展示项目视频或入口，右侧放项目描述、亮点与技术标签；没有视频时会显示带链接的项目封面。",
			highlights: [
				"在 src/config/resumeConfig.ts 中替换标题与描述。",
				"填写 video / poster / link 即可自动切换左侧实体。",
			],
			tags: ["示例", "待替换"],
			link: "/about/",
			linkLabel: "项目链接",
		},
	],
};
