<script lang="ts">
/**
 * 公共下拉面板选项组件 (Svelte 5 版本)
 * --------------------------------------------------------------------------
 * 统一成「图标 + 文案 + 右侧对勾」的整行按钮：
 *   · 图标放在圆角小底板里，和「显示设置」里的分区图标同族
 *   · 选中态用主题色描边 + 底色 + 对勾，一眼能看出当前值
 * 旧版是一行裸文字，选中只靠背景色区分，在多个面板里长得都不一样。
 */
import type { Snippet } from "svelte";
import Icon from "@/components/common/Icon.svelte";

interface Props {
	isActive?: boolean;
	isLast?: boolean;
	class?: string;
	onclick?: (event: MouseEvent) => void;
	role?: string;
	/** 左侧图标（iconify 名称），可选 */
	icon?: string;
	/** 右侧对勾图标，默认 check-rounded */
	checkIcon?: string;
	children?: Snippet;
}

let {
	isActive = false,
	class: className = "",
	onclick,
	role,
	icon,
	checkIcon = "material-symbols:check-circle-rounded",
	children,
	...restProps
}: Props = $props();

// 保留 isLast 以兼容旧调用方；统一间距后不再需要额外下边距
const _unusedIsLast = false;
void _unusedIsLast;
</script>

<button
	class={`ui-menu__item ${isActive ? "is-active" : ""} ${className}`.trim()}
	{onclick}
	{role}
	aria-pressed={isActive}
	{...restProps}
>
	{#if icon}
		<span class="ui-menu__item-icon" aria-hidden="true">
			<Icon {icon} />
		</span>
	{/if}
	<span class="ui-menu__item-label">
		{#if children}
			{@render children()}
		{/if}
	</span>
	<span class="ui-menu__item-check" aria-hidden="true">
		<Icon icon={checkIcon} />
	</span>
</button>
