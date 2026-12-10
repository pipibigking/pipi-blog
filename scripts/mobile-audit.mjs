/**
 * 手机端交互自测（一次性脚本，不参与构建）
 * --------------------------------------------------------------------------
 * 用法：先起 astro dev，再起带 --remote-debugging-port=9222 的 Edge，
 *   node scripts/mobile-audit.mjs
 * 它会在 390x844 的触摸视口里逐一点击首屏与影院播放器的每个按钮，
 * 断言状态真的变了（而不是「点了没反应」），并输出截图与 JSON 报告。
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

// 产物必须放在项目目录之外：Vite 会 watch 项目根下的所有文件，
// 截图/日志每写一次就会触发一次 program reload，把 dev server 拖死。
const OUT = join(tmpdir(), "wb-mobile-audit");
mkdirSync(OUT, { recursive: true });

const CDP_HTTP = "http://127.0.0.1:9222";
const BASE = "http://127.0.0.1:4321";
// --landscape 跑横屏那一遍（横屏 CSS 是独立一套，必须单独验）
const LANDSCAPE = process.argv.includes("--landscape");
// --viewport=375x667 可以指定别的机型（默认 iPhone 14 的 390x844）
const vpArg = process.argv.find((a) => a.startsWith("--viewport="));
const parseVp = () => {
	if (!vpArg) return LANDSCAPE ? { width: 844, height: 390, dsf: 2 } : { width: 390, height: 844, dsf: 2 };
	const [w, h] = vpArg.split("=")[1].split("x").map(Number);
	return { width: w, height: h, dsf: 2 };
};
const VIEWPORT = parseVp();
const TAG = (LANDSCAPE ? "-landscape" : "") + (vpArg ? `-${VIEWPORT.width}x${VIEWPORT.height}` : "");
const IPHONE_UA =
	"Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws;
let seq = 0;
const pending = new Map();

function send(method, params = {}) {
	const id = ++seq;
	ws.send(JSON.stringify({ id, method, params }));
	return new Promise((resolve, reject) => {
		pending.set(id, { resolve, reject });
		setTimeout(() => {
			if (pending.has(id)) {
				pending.delete(id);
				reject(new Error(`CDP timeout: ${method}`));
			}
		}, 60000);
	});
}

const evaluate = async (expression) => {
	const res = await send("Runtime.evaluate", {
		expression,
		returnByValue: true,
		awaitPromise: true,
	});
	if (res.exceptionDetails) {
		throw new Error(res.exceptionDetails.exception?.description || "evaluate failed");
	}
	return res.result?.value;
};

async function shot(name) {
	const { data } = await send("Page.captureScreenshot", { format: "png" });
	writeFileSync(join(OUT, `${name}${TAG}.png`), Buffer.from(data, "base64"));
}

/** 用真实触摸事件点击元素中心，返回点击坐标 */
async function tap(selector) {
	const rect = await evaluate(`(() => {
		const el = document.querySelector(${JSON.stringify(selector)});
		if (!el) return null;
		const r = el.getBoundingClientRect();
		return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, top: r.top, bottom: r.bottom };
	})()`);
	if (!rect) throw new Error(`元素不存在: ${selector}`);
	if (rect.w === 0 || rect.h === 0) throw new Error(`元素尺寸为 0: ${selector}`);
	if (rect.y < 0 || rect.y > VIEWPORT.height) throw new Error(`元素不在视口内: ${selector} y=${rect.y}`);
	await pointer(rect.x, rect.y);
	await sleep(260);
	return rect;
}

/** 触摸尖点：优先触摸事件，不行就退回鼠标（已开启 setEmitTouchEventsForMouse） */
async function pointer(x, y) {
	try {
		await send("Input.dispatchTouchEvent", {
			type: "touchStart",
			touchPoints: [{ x, y, radiusX: 8, radiusY: 8, force: 1, id: 1 }],
		});
		await sleep(40);
		await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
	} catch {
		await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
		await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
		await sleep(40);
		await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
	}
	await sleep(320);
}

const results = [];
function record(name, pass, detail) {
	results.push({ name, pass: !!pass, detail });
	console.log(`${pass ? "PASS" : "FAIL"}  ${name}  ${detail ?? ""}`);
}

(async () => {
	// 连接一个空白页
	const targets = await (await fetch(`${CDP_HTTP}/json/list`)).json();
	const page = targets.find((t) => t.type === "page");
	if (!page) throw new Error("没有可用的页面 target");
	ws = new WebSocket(page.webSocketDebuggerUrl);
	ws.onmessage = (event) => {
		const msg = JSON.parse(event.data);
		if (msg.id && pending.has(msg.id)) {
			const { resolve, reject } = pending.get(msg.id);
			pending.delete(msg.id);
			msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
		}
	};
	await new Promise((resolve, reject) => {
		ws.onopen = resolve;
		ws.onerror = reject;
	});

	await send("Page.enable");
	await send("Runtime.enable");
	await send("Emulation.setDeviceMetricsOverride", {
		width: VIEWPORT.width,
		height: VIEWPORT.height,
		deviceScaleFactor: VIEWPORT.dsf,
		mobile: true,
		screenOrientation: LANDSCAPE
			? { type: "landscapePrimary", angle: 90 }
			: { type: "portraitPrimary", angle: 0 },
	});
	await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
	await send("Emulation.setEmitTouchEventsForMouse", { enabled: true, configuration: "mobile" });
	await send("Network.setUserAgentOverride", { userAgent: IPHONE_UA });

	// 首页资源多，navigate 的响应可能被主线程挤压，这里不阻塞等待
	send("Page.navigate", { url: `${BASE}/` }).catch(() => {});
	await sleep(9000); // 等入场动画与首屏资源

	// ── 首屏：沉浸观看入口的位置 ─────────────────────────────
	const layout = await evaluate(`(() => {
		const wrapper = document.querySelector("#wallpaper-wrapper");
		const btn = document.getElementById("bg-theater-btn");
		const band = document.getElementById("bg-player-overlay");
		const info = document.getElementById("bg-player-info");
		const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
		return { wrapper: r(wrapper), btn: r(btn), band: r(band), info: r(info), vh: innerHeight, vw: innerWidth, scrollY };
	})()`);
	console.log("首屏布局:", JSON.stringify(layout));
	await shot("01-home");

	if (!layout.btn) {
		record("沉浸观看按钮存在", false, "DOM 中找不到 #bg-theater-btn");
	} else {
		const inViewport = layout.btn.y >= 0 && layout.btn.y + layout.btn.h <= layout.vh;
		const bandBottom = layout.band ? layout.band.y + layout.band.h : 0;
		// 允许 12px 误差：按钮应贴在媒体带底部内侧
		const nearBandBottom = layout.band
			? Math.abs(layout.btn.y + layout.btn.h - bandBottom) <= 16
			: false;
		const rightAligned = layout.btn.x + layout.btn.w > layout.vw * 0.6;
		record(
			"沉浸观看按钮在媒体带右下角",
			inViewport && nearBandBottom && rightAligned,
			`btn=${JSON.stringify(layout.btn)} band=${JSON.stringify(layout.band)}`,
		);
	}

	// ── 打开影院 ─────────────────────────────────────────────
	await tap("#bg-theater-btn");
	await sleep(1200);
	const opened = await evaluate(`(() => {
		const root = document.getElementById("pipi-theater");
		const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), top: Math.round(b.top), bottom: Math.round(b.bottom) }; };
		return {
			isOpen: root.classList.contains("is-open"),
			stage: r(root.querySelector(".pipi-theater__stage")),
			video: r(document.getElementById("pipi-theater-video")),
			bar: r(root.querySelector(".pipi-theater__bar")),
			top: r(root.querySelector(".pipi-theater__top")),
			vh: innerHeight, vw: innerWidth,
			playing: !document.getElementById("pipi-theater-video").paused,
			locked: getComputedStyle(document.documentElement).overflow,
		};
	})()`);
	console.log("影院布局:", JSON.stringify(opened));
	await shot("02-theater");
	record("影院打开", opened.isOpen, `playing=${opened.playing}`);

	if (opened.isOpen && opened.video && opened.bar) {
		// 竖屏要求「视频铺满宽度、控制条在画面外」；横屏是常规播放器布局，
		// 视频至少一边贴满、控制条叠在画面底部即可。
		const fillsEdge =
			Math.abs(opened.video.w - opened.vw) <= 2 || Math.abs(opened.video.h - opened.vh) <= 2;
		record(
			LANDSCAPE ? "横屏：视频贴满可视区一边" : "竖屏：视频铺满宽度",
			LANDSCAPE ? fillsEdge : Math.abs(opened.video.w - opened.vw) <= 2,
			`video=${opened.video.w}x${opened.video.h} viewport=${opened.vw}x${opened.vh}`,
		);
		if (!LANDSCAPE) {
			const barBelowVideo = opened.bar.top >= opened.video.bottom - 2;
			record("竖屏：控制条在视频下方不遮画面", barBelowVideo, `bar.top=${opened.bar.top} video.bottom=${opened.video.bottom}`);
		} else {
			const barOnScreen = opened.bar.top + opened.bar.h <= opened.vh + 1 && opened.bar.bottom <= opened.vh + 1;
			record("横屏：控制条完整在屏幕内", barOnScreen, `bar.bottom=${opened.bar.bottom} vh=${opened.vh}`);
		}
		record("打开影院时锁住背景滚动", opened.locked === "hidden", `overflow=${opened.locked}`);
	}

	// ── 逐按钮点击 ───────────────────────────────────────────
	const videoState = () =>
		evaluate(`(() => {
			const v = document.getElementById("pipi-theater-video");
			const root = document.getElementById("pipi-theater");
			return {
				paused: v.paused,
				rate: v.playbackRate,
				muted: v.muted,
				volume: Math.round(v.volume * 100) / 100,
				t: Math.round(v.currentTime * 10) / 10,
				dur: Math.round((v.duration || 0) * 10) / 10,
				title: document.getElementById("pipi-theater-title").textContent,
				isFullscreen: root.classList.contains("is-fullscreen"),
				cssFs: root.dataset.cssFullscreen || "",
				fsIcon: getComputedStyle(document.getElementById("pipi-theater-fullscreen").querySelector(".is-exit")).display,
			};
		})()`);

	// 播放状态轮询：真机上 play() 可能要先等一次 canplay（AbortError 重试），
	// 固定等 580ms 会误判成「点了没反应」。
	const pollState = async (predicate, timeout = 3500) => {
		const end = Date.now() + timeout;
		let last = await videoState();
		while (Date.now() < end) {
			if (predicate(last)) return last;
			await sleep(120);
			last = await videoState();
		}
		return last;
	};

	// 播放/暂停
	let before = await videoState();
	await tap("#pipi-theater-toggle");
	let after = await pollState((s) => s.paused !== before.paused);
	record("播放/暂停按钮", before.paused !== after.paused, `${before.paused} → ${after.paused}`);
	if (after.paused) {
		await tap("#pipi-theater-toggle"); // 恢复播放
		await sleep(600);
	}

	// 中央大播放键（播放中会淡出，先暂停再点）
	await evaluate(`document.getElementById("pipi-theater-video").pause()`);
	await sleep(300);
	before = await videoState();
	await tap("#pipi-theater-bigplay");
	after = await pollState((s) => !s.paused);
	record("中央大播放键", before.paused && !after.paused, `${before.paused} → ${after.paused}`);

	// 倍速菜单
	before = await videoState();
	await tap("#pipi-theater-rate-btn");
	const menuOpen = await evaluate(
		`document.getElementById("pipi-theater-rate-menu").classList.contains("is-open")`,
	);
	record("倍速菜单展开", menuOpen, `is-open=${menuOpen}`);
	const rateBtns = await evaluate(`(() => {
		const items = [...document.querySelectorAll("#pipi-theater-rate-menu [data-rate]")];
		return items.map((el) => { const r = el.getBoundingClientRect(); return { rate: el.dataset.rate, x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; });
	})()`);
	const target = rateBtns.find((b) => b.rate === "1.5");
	if (target && target.w > 0) {
		await pointer(target.x, target.y);
		await sleep(300);
		after = await videoState();
		record("倍速切换 1.5x", Math.abs(after.rate - 1.5) < 0.01, `rate=${after.rate}`);
	} else {
		record("倍速切换 1.5x", false, "菜单项不可见");
	}

	// 静音
	before = await videoState();
	await tap("#pipi-theater-mute");
	after = await videoState();
	record("静音按钮", before.muted !== after.muted, `${before.muted} → ${after.muted}`);
	await tap("#pipi-theater-mute");

	// 进度条：点到 60%
	const progress = await evaluate(`(() => {
		const el = document.getElementById("pipi-theater-progress");
		const r = el.getBoundingClientRect();
		return { x: r.x + r.width * 0.6, y: r.y + r.height / 2, w: r.width, h: r.height };
	})()`);
	before = await videoState();
	await pointer(progress.x, progress.y);
	await sleep(500);
	after = await videoState();
	record(
		"进度条拖动定位",
		before.dur > 0 && Math.abs(after.t - before.dur * 0.6) < before.dur * 0.2,
		`t=${after.t} dur=${after.dur}`,
	);

	// 全屏
	before = await videoState();
	await tap("#pipi-theater-fullscreen");
	// 原生全屏可能要 300~650ms 才落地（否则走 CSS 兜底），轮询等它生效
	const fsWait = async () => {
		const end = Date.now() + 2500;
		let cur = null;
		while (Date.now() < end) {
			cur = await evaluate(`(() => {
				const root = document.getElementById("pipi-theater");
				const stage = root.querySelector(".pipi-theater__stage");
				const r = stage.getBoundingClientRect();
				return {
					isFullscreen: root.classList.contains("is-fullscreen"),
					cssFs: root.dataset.cssFullscreen || "",
					stage: { w: Math.round(r.width), h: Math.round(r.height) },
					vw: innerWidth, vh: innerHeight,
					native: !!document.fullscreenElement,
				};
			})()`);
			if (cur.isFullscreen) break;
			await sleep(150);
		}
		return cur;
	};
	const fs = await fsWait();
	console.log("全屏状态:", JSON.stringify(fs));
	await shot("03-fullscreen");
	record(
		"全屏按钮生效",
		fs.isFullscreen && (fs.stage.w >= fs.vw - 2 || fs.stage.h >= fs.vh - 2),
		`isFullscreen=${fs.isFullscreen} cssFs=${fs.cssFs} stage=${JSON.stringify(fs.stage)} native=${fs.native}`,
	);
	await tap("#pipi-theater-fullscreen");
	await sleep(700);
	const exited = await evaluate(
		`document.getElementById("pipi-theater").classList.contains("is-fullscreen")`,
	);
	record("退出全屏", !exited, `isFullscreen=${exited}`);

	// 上/下一支
	const hasPlaylist = await evaluate(
		`document.getElementById("pipi-theater").classList.contains("has-playlist")`,
	);
	if (hasPlaylist) {
		before = await videoState();
		await tap("#pipi-theater-next");
		await sleep(1200);
		after = await videoState();
		record("下一支视频", before.title !== after.title, `${before.title} → ${after.title}`);
		before = after;
		await tap("#pipi-theater-prev");
		await sleep(1200);
		after = await videoState();
		record("上一支视频", before.title !== after.title, `${before.title} → ${after.title}`);
	} else {
		record("上/下一支视频", false, "播放列表未启用（has-playlist 缺失）");
	}

	// 关闭
	await tap('[data-theater-close][aria-label="关闭影院模式"]');
	await sleep(700);
	const closed = await evaluate(`(() => ({
		isOpen: document.getElementById("pipi-theater").classList.contains("is-open"),
		scrolling: getComputedStyle(document.documentElement).overflow,
	}))()`);
	record("关闭影院", !closed.isOpen && closed.scrolling !== "hidden", `isOpen=${closed.isOpen} overflow=${closed.scrolling}`);

	// ── 立绘：滚动往返不应改变落点 ───────────────────────────
	const stickerTops = () =>
		evaluate(`(() => {
			const nodes = [...document.querySelectorAll('[data-home-wallpaper-mobile="true"]')].slice(0, 14);
			return nodes.map((n) => Math.round(n.getBoundingClientRect().top));
		})()`);
	const topsA = await stickerTops();
	await evaluate(`window.scrollTo({ top: 420, behavior: "auto" })`);
	await sleep(900);
	await evaluate(`window.scrollTo({ top: 0, behavior: "auto" })`);
	await sleep(900);
	const topsB = await stickerTops();
	const moved = topsA.filter((t, i) => Math.abs(t - topsB[i]) > 2).length;
	record(
		"滚动往返后立绘不偏移",
		moved === 0,
		`偏移个数=${moved} / ${topsA.length}`,
	);
	await shot("04-home-after-scroll");

	// ── 首屏左右切换按钮 ─────────────────────────────────────
	const trackName = () =>
		evaluate(`document.getElementById("bg-player-name").textContent`);
	const beforeTrack = await trackName();
	await tap("#bg-side-next-btn");
	await sleep(1500);
	const afterTrack = await trackName();
	record("首屏下一支按钮", beforeTrack !== afterTrack, `${beforeTrack} → ${afterTrack}`);

	const summary = {
		viewport: VIEWPORT,
		orientation: LANDSCAPE ? "landscape" : "portrait",
		passed: results.filter((r) => r.pass).length,
		failed: results.filter((r) => !r.pass).length,
		results,
	};
	writeFileSync(join(OUT, `report${TAG}.json`), JSON.stringify(summary, null, 2));
	console.log(`\n== ${summary.passed} passed / ${summary.failed} failed ==`);
	ws.close();
	process.exit(summary.failed ? 1 : 0);
})().catch((error) => {
	console.error("AUDIT ERROR:", error.message);
	writeFileSync(join(OUT, `report${TAG}.json`), JSON.stringify({ error: error.message, results }, null, 2));
	process.exit(2);
});
