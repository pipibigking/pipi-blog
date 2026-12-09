/**
 * B 站收藏实时同步
 * --------------------------------------------------------------------------
 * 之前「我的 B 站收藏」页面完全依赖构建期的静态快照
 * （src/data/favorites-cache.json，由 .tmp/fetch-favorites.mjs 抓取生成），
 * 于是有两个问题：
 *   1. 收藏夹顺序不对 —— 快照按 fid 数值排序，而 B 站账号里的真实顺序是
 *      「默认收藏夹 → ai → ue游戏制作 → blender → …」，两者完全不同；
 *   2. 不是实时的 —— 每次都要手动跑脚本重新抓取，重新构建，访客看到的永远是旧的。
 *
 * 这里在客户端直接调用 B 站公开接口：
 *   · 收藏夹列表：/x/v3/fav/folder/created/list-all?up_mid=<uid>
 *   · 收藏夹内容：/x/v3/fav/resource/list?media_id=<id>&pn=<n>&ps=20
 * 两个接口都无需登录，只要带上 Referer 即可（已实测 code === 0）。
 *
 * 策略：首屏先用构建期快照渲染（不白屏），挂载后拉取最新数据并整体替换；
 * 拉取失败则保留快照，页面照常可用。列表顺序一律以接口返回为准。
 */

const UA =
	"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export interface FavFolder {
	id: number;
	title: string;
	count: number;
}

export interface FavVideo {
	id: number;
	bvid: string;
	title: string;
	cover: string;
	intro: string;
	up: string;
	upMid: number;
	duration: number;
	views: number;
	favAt: number;
	folder: string;
	folderId: number;
	tname: string;
}

export interface FavSnapshot {
	folders: FavFolder[];
	videos: FavVideo[];
	/** 数据来源：live = 实时接口，cache = 构建期快照 */
	source: "live" | "cache";
	fetchedAt: number;
}

interface BiliFolder {
	id: number;
	fid: number;
	title: string;
	media_count: number;
}

interface BiliMedia {
	id: number;
	bvid: string;
	title: string;
	cover: string;
	intro: string;
	duration: number;
	fav_time: number;
	ctime: number;
	upper?: { name?: string; mid?: number };
	cnt_info?: { play?: number };
}

const BILI_HEADERS: Record<string, string> = {
	"User-Agent": UA,
	Referer: "https://space.bilibili.com/",
};

/** 拉取收藏夹列表，顺序即 B 站账号里的真实顺序 */
async function fetchFolders(uid: string): Promise<FavFolder[]> {
	const url = `https://api.bilibili.com/x/v3/fav/folder/created/list-all?up_mid=${encodeURIComponent(uid)}`;
	const res = await fetch(url, { headers: BILI_HEADERS, credentials: "omit" });
	if (!res.ok) throw new Error(`folders ${res.status}`);
	const json = await res.json();
	if (json?.code !== 0 || !json?.data?.list)
		throw new Error("folders bad payload");
	return (json.data.list as BiliFolder[]).map((f) => ({
		// 列表接口返回的 id 是 media_id（= fid * 100 + 22 之类），
		// 内容接口要用的正是这个 id，这里统一存成 id。
		id: f.id,
		title: f.title,
		count: f.media_count,
	}));
}

/** 拉取单个收藏夹的全部视频（分页直到取完） */
async function fetchFolderVideos(
	folder: FavFolder,
	maxPages = 12,
): Promise<FavVideo[]> {
	const out: FavVideo[] = [];
	for (let pn = 1; pn <= maxPages; pn++) {
		const url =
			"https://api.bilibili.com/x/v3/fav/resource/list" +
			`?media_id=${folder.id}&pn=${pn}&ps=20&order=mtime&type=0&tid=0&platform=web`;
		const res = await fetch(url, {
			headers: BILI_HEADERS,
			credentials: "omit",
		});
		if (!res.ok) break;
		const json = await res.json();
		if (json?.code !== 0) break;
		const medias: BiliMedia[] = json?.data?.medias ?? [];
		if (!medias.length) break;

		for (const m of medias) {
			out.push({
				id: m.id,
				bvid: m.bvid ?? "",
				title: m.title ?? "",
				// B 站返回的封面是 http，统一升到 https 避免混合内容被拦
				cover: (m.cover ?? "").replace(/^http:\/\//i, "https://"),
				intro: m.intro ?? "",
				up: m.upper?.name ?? "",
				upMid: m.upper?.mid ?? 0,
				duration: m.duration ?? 0,
				views: m.cnt_info?.play ?? 0,
				favAt: m.fav_time ?? m.ctime ?? 0,
				folder: folder.title,
				folderId: folder.id,
				tname: "",
			});
		}

		// has_more 为 false 或已取够 media_count 就停
		const total = json?.data?.info?.media_count ?? folder.count;
		if (!json?.data?.has_more || out.length >= total) break;
	}
	return out;
}

/**
 * 拉取完整快照。
 * onProgress 用于让 UI 显示「正在同步 x / y 个收藏夹」。
 */
export async function fetchFavorites(
	uid: string,
	onProgress?: (done: number, total: number) => void,
): Promise<FavSnapshot> {
	const folders = await fetchFolders(uid);
	if (!folders.length) throw new Error("no folders");

	const videos: FavVideo[] = [];
	let done = 0;
	// 并发 3：太多会被 B 站风控，太少首屏等待太久
	const queue = [...folders];
	const workers = Array.from({ length: 3 }, async () => {
		while (queue.length) {
			const folder = queue.shift();
			if (!folder) break;
			try {
				const items = await fetchFolderVideos(folder);
				videos.push(...items);
			} catch {
				/* 单个收藏夹失败不影响整体 */
			}
			done += 1;
			onProgress?.(done, folders.length);
		}
	});
	await Promise.all(workers);

	if (!videos.length) throw new Error("no videos");

	return {
		folders,
		videos,
		source: "live",
		fetchedAt: Date.now(),
	};
}

/* ── 快照缓存：避免每次进页面都重新拉一遍 ─────────────────────────── */

const CACHE_KEY = "pipi:favorites:live.v1";
const CACHE_TTL = 10 * 60 * 1000; // 10 分钟

export function readCachedSnapshot(): FavSnapshot | null {
	try {
		const raw = localStorage.getItem(CACHE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as FavSnapshot;
		if (!parsed?.videos?.length || !parsed?.folders?.length) return null;
		if (Date.now() - (parsed.fetchedAt || 0) > CACHE_TTL) return null;
		return parsed;
	} catch {
		return null;
	}
}

export function writeCachedSnapshot(snapshot: FavSnapshot): void {
	try {
		localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot));
	} catch {
		/* 超出配额时放弃缓存，不影响本次展示 */
	}
}

export function clearCachedSnapshot(): void {
	try {
		localStorage.removeItem(CACHE_KEY);
	} catch {
		/* ignore */
	}
}
