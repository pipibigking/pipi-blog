<script lang="ts">
/**
 * 公共下拉面板组件 (Svelte 5 版本)
 * --------------------------------------------------------------------------
 * 统一所有导航栏下拉面板的视觉语言：与「显示设置」面板同族的圆角、描边、阴影，
 * 以及「主题色竖条 + 加粗标题」的分区标题。标题通过 title 传入，缺省时只渲染选项。
 */
import type { Snippet } from "svelte";
import Icon from "@/components/common/Icon.svelte";

interface Props {
	class?: string;
	/** 面板标题，留空时不渲染标题行 */
	title?: string;
	/** 标题右侧的小图标（可选） */
	icon?: string;
	children?: Snippet;
}

let {
	class: className = "",
	title,
	icon,
	children,
	...restProps
}: Props = $props();
</script>

<div class={`float-panel ui-menu ${className}`.trim()} role="none" {...restProps}>
	{#if title}
		<div class="ui-menu__head">
			<span>{title}</span>
			{#if icon}
				<Icon {icon} class="ui-menu__head-icon" />
			{/if}
		</div>
	{/if}
	<div class="ui-menu__list">
		{#if children}
			{@render children()}
		{/if}
	</div>
</div>
