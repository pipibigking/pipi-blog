import fs from "node:fs";
import path from "node:path";
import { galleryConfig } from "@/config";
import type { GalleryAlbum } from "@/types/config";
import { url } from "@/utils/url-utils";

const GALLERY_ROOT = path.join(process.cwd(), "public", "gallery");

function withBase(assetPath: string): string {
	if (!assetPath) return "";
	if (/^(https?:)?\/\//i.test(assetPath) || /^(data|blob):/i.test(assetPath)) {
		return assetPath;
	}
	const normalizedPath = assetPath.startsWith("/")
		? assetPath
		: `/${assetPath}`;
	const base = import.meta.env.BASE_URL || "/";
	if (base !== "/" && normalizedPath.startsWith(base)) {
		return normalizedPath;
	}
	return url(normalizedPath);
}

/**
 * 读取相册目录下的 album.json（相册工作台写入的元信息）
 */
export function readAlbumMeta(albumId: string): Partial<GalleryAlbum> | null {
	const file = path.join(GALLERY_ROOT, albumId, "album.json");
	if (!fs.existsSync(file)) return null;
	try {
		const raw = JSON.parse(fs.readFileSync(file, "utf-8"));
		if (!raw || typeof raw !== "object") return null;
		const meta: Partial<GalleryAlbum> = {};
		if (typeof raw.name === "string" && raw.name.trim())
			meta.name = raw.name.trim();
		if (typeof raw.description === "string") meta.description = raw.description;
		if (typeof raw.date === "string") meta.date = raw.date;
		if (typeof raw.location === "string") meta.location = raw.location;
		if (Array.isArray(raw.tags)) {
			meta.tags = raw.tags.filter(
				(t: unknown): t is string => typeof t === "string",
			);
		}
		if (typeof raw.cover === "string") meta.cover = raw.cover;
		if (typeof raw.password === "string" && raw.password)
			meta.password = raw.password;
		if (typeof raw.passwordHint === "string")
			meta.passwordHint = raw.passwordHint;
		return meta;
	} catch {
		return null;
	}
}

/**
 * 汇总所有相册
 * --------------------------------------------------------------------------
 * 数据来源三处，后者覆盖前者：
 *   1. public/gallery/ 下的目录名（放一个文件夹就自动出现一个相册）
 *   2. src/config/galleryConfig.ts 的静态配置（老数据兼容）
 *   3. 目录内的 album.json（相册工作台写入，优先级最高）
 * 因此新增相册不再必须改代码：建目录 + 放图即可，工作台里改名也只是写 json。
 */
export function getAlbums(): GalleryAlbum[] {
	const fromConfig = new Map<string, GalleryAlbum>();
	const order = new Map<string, number>();
	galleryConfig.albums.forEach((album, index) => {
		fromConfig.set(album.id, album);
		order.set(album.id, index);
	});

	const dirs = fs.existsSync(GALLERY_ROOT)
		? fs
				.readdirSync(GALLERY_ROOT, { withFileTypes: true })
				.filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
				.map((entry) => entry.name)
		: [];

	const albums = new Map<string, GalleryAlbum>();
	for (const [id, album] of fromConfig) albums.set(id, { ...album });
	for (const id of dirs) {
		const base: GalleryAlbum = albums.get(id) ?? {
			id,
			name: id,
			description: "",
			tags: [],
		};
		albums.set(id, { ...base, ...(readAlbumMeta(id) ?? {}) });
	}

	const list = [...albums.values()];
	const dateOf = (album: GalleryAlbum) => album.date ?? "";
	return list.sort((a, b) => {
		const byDate = dateOf(b).localeCompare(dateOf(a));
		if (byDate !== 0) return byDate;
		return (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999);
	});
}

export function getAlbumById(albumId: string): GalleryAlbum | undefined {
	return getAlbums().find((album) => album.id === albumId);
}

/**
 * 扫描相册目录中的所有图片文件
 */
export function scanAlbumPhotos(albumId: string): string[] {
	const dir = path.join(process.cwd(), "public", "gallery", albumId);
	if (!fs.existsSync(dir)) return [];
	const files = fs
		.readdirSync(dir)
		.filter((f) => /\.(jpe?g|png|webp|avif|gif)$/i.test(f))
		.sort();
	// 将 cover.* 排到第一位
	const coverIdx = files.findIndex((f) => /^cover\./i.test(f));
	if (coverIdx > 0) {
		const [coverFile] = files.splice(coverIdx, 1);
		files.unshift(coverFile);
	}
	const localPhotos = files.map((f) => withBase(`/gallery/${albumId}/${f}`));

	// 读取 urls.txt 中的远程图片 URL
	const urlsFile = path.join(dir, "urls.txt");
	let remotePhotos: string[] = [];
	if (fs.existsSync(urlsFile)) {
		remotePhotos = fs
			.readFileSync(urlsFile, "utf-8")
			.split("\n")
			.map((line) => line.trim())
			.filter((line) => line && !line.startsWith("#"));
	}

	return [...localPhotos, ...remotePhotos];
}

/**
 * 获取相册封面图
 * 优先级：手动指定 > cover.* 文件 > 第一张图片
 */
export function getAlbumCover(album: GalleryAlbum, photos: string[]): string {
	if (album.cover) return withBase(album.cover);
	const coverFile = photos.find((p) => /\/cover\./i.test(p));
	return coverFile || photos[0] || "";
}
