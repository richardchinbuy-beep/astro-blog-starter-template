/**
 * Build-time related-post scoring — deterministic, zero runtime cost.
 *
 * Score between two posts:
 *   +1.5 per shared tag
 *   +0.5 per shared content token (title/description/body), capped at 8 tokens
 *
 * Posts are excluded by explicit id (the current post + whatever the
 * MORE_IN://siblings section already shows), so this section is strictly
 * "beyond the category" discovery.
 */

const STOPWORDS = new Set([
	'a', 'an', 'and', 'are', 'as', 'at', 'be', 'but', 'by', 'can', 'com',
	'do', 'for', 'from', 'has', 'have', 'how', 'in', 'into', 'is', 'it',
	'its', 'may', 'more', 'new', 'no', 'not', 'of', 'on', 'or', 'our',
	'out', 'over', 'own', 'than', 'that', 'the', 'their', 'them', 'then',
	'there', 'these', 'they', 'this', 'to', 'up', 'was', 'we', 'were',
	'what', 'when', 'which', 'who', 'why', 'will', 'with', 'without',
	'you', 'your', 'www', 'http', 'https', 'org', 'github', 'also',
	'about', 'after', 'all', 'any', 'because', 'been', 'before',
]);

export interface RelatedInput {
	id: string;
	title: string;
	description: string;
	category: string;
	tags: string[];
	pubDate?: Date;
	body?: string;
}

export interface RelatedPost extends RelatedInput {
	url: string;
	score: number;
}

export function tokenize(text: string): string[] {
	const clean = String(text)
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // markdown links → link text
		.replace(/<[^>]*>/g, ' '); // html tags
	return (
		clean.toLowerCase().match(/[a-z0-9][a-z0-9'-]{2,}/g)?.filter(
			(t) => !STOPWORDS.has(t),
		) ?? []
	);
}

const tokenCache = new WeakMap<RelatedInput, Set<string>>();

function tokenSet(post: RelatedInput): Set<string> {
	let set = tokenCache.get(post);
	if (!set) {
		set = new Set(
			tokenize(`${post.title} ${post.description} ${post.body ?? ''}`),
		);
		tokenCache.set(post, set);
	}
	return set;
}

export function scorePosts(a: RelatedInput, b: RelatedInput): number {
	const sharedTags = a.tags.filter((t) => b.tags.includes(t)).length * 2.0;
	const shared = [...tokenSet(a)].filter((t) => tokenSet(b).has(t)).length;
	return sharedTags + 0.25 * Math.min(shared, 6);
}

export function getRelated(
	current: RelatedInput,
	all: RelatedInput[],
	opts: { excludeIds?: string[]; limit?: number; minScore?: number } = {},
): RelatedPost[] {
	const { excludeIds = [], limit = 3, minScore = 1.0 } = opts;
	const exclude = new Set([current.id, ...excludeIds]);

	return all
		.filter((p) => !exclude.has(p.id))
		.map((p) => ({
			...p,
			url: `/blog/${p.id}/`,
			score: scorePosts(current, p),
		}))
		.filter((p) => p.score >= minScore)
		.sort((a, b) => b.score - a.score)
		.slice(0, limit);
}
