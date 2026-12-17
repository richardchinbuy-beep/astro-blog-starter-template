<script lang="ts">
	// Client-side quick filter for the blog index grid.
	// Category pages remain the static/SEO path; this island just makes
	// /blog/ snappy for JS-enabled visitors.

	interface Post {
		title: string;
		description: string;
		date: string; // ISO
		category: string;
		url: string;
		standalone?: string | null; // interactive pieces: the card opens the app itself
	}
	interface Category {
		slug: string;
		label: string;
		colorVar: string;
	}

	let { posts, categories }: { posts: Post[]; categories: Category[] } = $props();

	let active = $state<string | null>(null);

	const visible = $derived(
		active ? posts.filter((p) => p.category === active) : posts
	);

	function count(slug: string) {
		return posts.filter((p) => p.category === slug).length;
	}

	const colorVar = (c: string) => `var(--cat-${c})`;
</script>

<div class="toolbar">
	<button
		type="button"
		class:active={active === null}
		onclick={() => (active = null)}
	>
		ALL [{posts.length}]
	</button>
	{#each categories as c (c.slug)}
		<button
			type="button"
			style={`--c: ${colorVar(c.slug)}`}
			class:active={active === c.slug}
			onclick={() => (active = active === c.slug ? null : c.slug)}
		>
			{c.label.toUpperCase()} [{count(c.slug)}]
		</button>
	{/each}
</div>

<p class="hud-label status">
	QUERY: {active ? active.toUpperCase() : 'ALL'} // RESULTS: {visible.length}
</p>

<ul class="grid">
	{#each visible as post (post.url)}
		<li class="panel card">
			<a href={post.standalone || post.url} class="card-link">
				<div class="meta">
					<span
						class="chip"
						style={`--chip: ${colorVar(post.category)}`}
					>
						{post.category.toUpperCase()}
					</span>
					<time class="hud-label" datetime={post.date}>{post.date}</time>
				</div>
				<h3 class="title">{post.title}</h3>
				<p class="description">{post.description}</p>
				<span class="read hud-label">{post.standalone ? 'open' : 'read_entry'} &raquo;</span>
			</a>
		</li>
	{/each}
</ul>

{#if visible.length === 0}
	<p class="empty">// no entries in this category yet_</p>
{/if}

<style>
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6em;
		margin-bottom: 1.2em;
	}
	button {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		letter-spacing: 0.12em;
		color: var(--text-dim);
		background: var(--panel);
		border: 1px solid var(--border);
		border-radius: 3px;
		padding: 0.4em 0.9em;
		cursor: pointer;
		transition:
			color 0.2s ease,
			border-color 0.2s ease,
			box-shadow 0.2s ease;
	}
	button:hover {
		color: var(--text);
		border-color: var(--border-strong);
	}
	button.active {
		color: var(--c, var(--accent));
		border-color: var(--c, var(--accent));
		box-shadow: 0 0 10px color-mix(in srgb, var(--c, #3b82f6) 30%, transparent);
	}
	.status {
		margin: 0 0 1.4em;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
		gap: 1.2em;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.card-link {
		display: flex;
		flex-direction: column;
		gap: 0.6em;
		height: 100%;
		padding: 1.3em 1.4em;
		color: var(--text);
		text-decoration: none;
	}
	.card-link:hover {
		text-decoration: none;
	}
	.meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1em;
	}
	.chip {
		font-size: 0.68rem;
		letter-spacing: 0.12em;
		color: var(--chip);
		background: color-mix(in srgb, var(--chip) 9%, transparent);
		border: 1px solid color-mix(in srgb, var(--chip) 40%, transparent);
		border-radius: 3px;
		padding: 0.15em 0.6em;
		white-space: nowrap;
	}
	.title {
		margin: 0;
		font-size: 1.05rem;
		line-height: 1.45;
	}
	.card-link:hover .title {
		color: var(--accent);
		text-shadow: var(--glow);
	}
	.description {
		margin: 0;
		color: var(--text-dim);
		font-size: 0.85rem;
		line-height: 1.65;
		flex-grow: 1;
	}
	.read {
		color: var(--text-faint);
	}
	.card-link:hover .read {
		color: var(--accent);
	}
	.empty {
		color: var(--text-faint);
		padding: 2em 0;
	}
</style>
