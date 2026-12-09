import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

/**
 * 相册工作台的本地写接口（只在 `astro dev` 里生效）
 * -------------------------------------------------------------------------
 * 站点是纯静态产物，线上不需要也不能提供写文件的能力，所以这里用 Vite 的
 * dev 中间件实现一套只在本地开发时存在的接口：上传 / 删除 / 改封面 / 改元信息。
 * `astro build` 时本插件只注册 configureServer（dev only），构建产物里不存在
 * 任何接口路由，静态托管也就没有可被写入的入口。
 */

const GALLERY_ROOT = path.join(process.cwd(), "public", "gallery");
const IMAGE_RE = /\.(jpe?g|png|webp|avif|gif)$/i;

function safeId(value) {
	return String(value || "")
		.trim()
		.replace(/[^a-zA-Z0-9_-]/g, "");
}

function safeFile(value) {
	return path.basename(String(value || "")).replace(/[^\w.\-]/g, "");
}

function albumDir(id) {
	const safe = safeId(id);
	if (!safe) return null;
	const dir = path.join(GALLERY_ROOT, safe);
	return dir.startsWith(GALLERY_ROOT) ? dir : null;
}

function readMeta(dir) {
	const file = path.join(dir, "album.json");
	if (!fs.existsSync(file)) return {};
	try {
		return JSON.parse(fs.readFileSync(file, "utf-8")) || {};
	} catch {
		return {};
	}
}

function writeMeta(dir, patch) {
	const next = { ...readMeta(dir), ...patch };
	fs.writeFileSync(path.join(dir, "album.json"), `${JSON.stringify(next, null, 2)}\n`, "utf8");
	return next;
}

function readBody(req, limit = 60 * 1024 * 1024) {
	return new Promise((resolve, reject) => {
		const chunks = [];
		let size = 0;
		req.on("data", (chunk) => {
			size += chunk.length;
			if (size > limit) {
				reject(new Error("文件超过 60MB"));
				req.destroy();
				return;
			}
			chunks.push(chunk);
		});
		req.on("end", () => resolve(Buffer.concat(chunks)));
		req.on("error", reject);
	});
}

function sendJson(res, code, data) {
	res.statusCode = code;
	res.setHeader("Content-Type", "application/json; charset=utf-8");
	res.setHeader("Cache-Control", "no-store");
	res.end(JSON.stringify(data));
}

function listAlbums() {
	if (!fs.existsSync(GALLERY_ROOT)) return [];
	return fs
		.readdirSync(GALLERY_ROOT, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
		.sort((a, b) => {
			const da = readMeta(path.join(GALLERY_ROOT, a.name)).date || "";
			const db = readMeta(path.join(GALLERY_ROOT, b.name)).date || "";
			return db.localeCompare(da) || a.name.localeCompare(b.name);
		})
		.map((entry) => {
			const dir = path.join(GALLERY_ROOT, entry.name);
			const meta = readMeta(dir);
			const photos = fs
				.readdirSync(dir)
				.filter((file) => IMAGE_RE.test(file))
				.sort()
				.map((file) => ({
					file,
					url: `/gallery/${entry.name}/${encodeURIComponent(file)}`,
					size: fs.statSync(path.join(dir, file)).size,
				}));
			return {
				id: entry.name,
				name: meta.name || entry.name,
				description: meta.description || "",
				location: meta.location || "",
				date: meta.date || "",
				tags: Array.isArray(meta.tags) ? meta.tags : [],
				cover: meta.cover || "",
				photos,
			};
		});
}

async function handle(req, res, url) {
	const action = url.pathname.replace(/^\/__gallery\/?/, "").replace(/^\/+/, "");

	if (req.method === "GET" && action === "list") {
		return sendJson(res, 200, { albums: listAlbums() });
	}

	if (req.method !== "POST") {
		return sendJson(res, 405, { error: "只支持 GET / POST" });
	}

	if (action === "upload") {
		const dir = albumDir(url.searchParams.get("album"));
		if (!dir) return sendJson(res, 400, { error: "相册 id 不合法" });
		fs.mkdirSync(dir, { recursive: true });
		const raw = await readBody(req);
		if (!raw.length) return sendJson(res, 400, { error: "没有收到文件" });
		const baseName =
			safeFile(url.searchParams.get("name") || "photo").replace(IMAGE_RE, "") || "photo";
		let file = `${baseName}.webp`;
		let i = 2;
		while (fs.existsSync(path.join(dir, file))) file = `${baseName}-${i++}.webp`;
		await sharp(raw)
			.rotate()
			.resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
			.webp({ quality: 86, effort: 5 })
			.toFile(path.join(dir, file));
		return sendJson(res, 200, { ok: true, file });
	}

	const body = await readBody(req).then((buf) => {
		try {
			return JSON.parse(buf.toString("utf8") || "{}");
		} catch {
			return {};
		}
	});

	if (action === "delete") {
		const dir = albumDir(body.album);
		const file = safeFile(body.file);
		if (!dir || !file) return sendJson(res, 400, { error: "参数不合法" });
		const target = path.join(dir, file);
		if (fs.existsSync(target)) fs.unlinkSync(target);
		const meta = readMeta(dir);
		if (meta.cover && meta.cover.endsWith(`/${file}`)) writeMeta(dir, { cover: "" });
		return sendJson(res, 200, { ok: true });
	}

	if (action === "cover") {
		const dir = albumDir(body.album);
		const file = safeFile(body.file);
		if (!dir || !file) return sendJson(res, 400, { error: "参数不合法" });
		writeMeta(dir, { cover: `/gallery/${body.album}/${file}` });
		return sendJson(res, 200, { ok: true });
	}

	if (action === "meta") {
		const dir = albumDir(body.album);
		if (!dir) return sendJson(res, 400, { error: "参数不合法" });
		fs.mkdirSync(dir, { recursive: true });
		const patch = {};
		if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim();
		if (typeof body.description === "string") patch.description = body.description;
		if (typeof body.location === "string") patch.location = body.location;
		if (typeof body.date === "string") patch.date = body.date;
		if (Array.isArray(body.tags)) {
			patch.tags = body.tags.filter((tag) => typeof tag === "string" && tag.trim());
		}
		return sendJson(res, 200, { ok: true, meta: writeMeta(dir, patch) });
	}

	if (action === "album") {
		const id = safeId(body.id);
		if (!id) return sendJson(res, 400, { error: "相册 id 只能用字母数字和 - _" });
		const dir = path.join(GALLERY_ROOT, id);
		fs.mkdirSync(dir, { recursive: true });
		writeMeta(dir, {
			name: body.name || id,
			description: body.description || "",
			date: new Date().toISOString().slice(0, 10),
			tags: [],
		});
		return sendJson(res, 200, { ok: true, id });
	}

	if (action === "delete-album") {
		const dir = albumDir(body.album);
		if (!dir) return sendJson(res, 400, { error: "参数不合法" });
		// 只删空相册，避免误删图片：有图时要求先逐张删除
		const remaining = fs.existsSync(dir)
			? fs.readdirSync(dir).filter((file) => IMAGE_RE.test(file))
			: [];
		if (remaining.length) {
			return sendJson(res, 400, { error: `相册里还有 ${remaining.length} 张图片，请先清空` });
		}
		// 用非递归删除：只允许删「已空」的相册目录，避免任何形式的批量删除
		try {
			if (fs.existsSync(path.join(dir, "album.json"))) fs.unlinkSync(path.join(dir, "album.json"));
			fs.rmdirSync(dir);
		} catch (error) {
			return sendJson(res, 400, { error: `目录未能删除：${error.message}` });
		}
		return sendJson(res, 200, { ok: true });
	}

	return sendJson(res, 404, { error: "未知操作" });
}

export function galleryDevApi() {
	return {
		name: "firefly-gallery-dev-api",
		apply: "serve",
		configureServer(server) {
			server.middlewares.use("/__gallery", (req, res, next) => {
				const url = new URL(req.url || "/", "http://localhost");
				handle(req, res, url).catch((error) => {
					sendJson(res, 500, { error: error?.message || "服务出错" });
				});
			});
		},
	};
}
