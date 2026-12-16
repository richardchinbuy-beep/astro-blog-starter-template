<script lang="ts">
	import { onMount } from 'svelte';

	// Flow-field particle simulation — the mood board's signature texture.
	// Pure canvas, no deps; pauses when the tab is hidden and renders a
	// static composition when the user prefers reduced motion.

	const PALETTE = ['#3b82f6', '#22c55e', '#8b5cf6', '#f59e0b'];
	const BASE_SPEED = 1.4; // px per step at speed = 1
	const FADE = 0.07; // trail decay per frame

	type Particle = { x: number; y: number; c: string };

	let canvas: HTMLCanvasElement;
	let ctx: CanvasRenderingContext2D | null;
	let raf = 0;
	let particles: Particle[] = [];
	let t = 0;
	let last = performance.now();
	let fpsEma = 60;
	let hudClock = 0;
	let reducedMotion = false;
	let width = 0;
	let height = 0;

	let running = $state(true);
	let speed = $state(1);
	let hud = $state({ n: 0, fps: 60, t: '0.00' });

	const COUNT = 700;

	function field(x: number, y: number, time: number): number {
		// layered trigonometric pseudo-noise — cheap and stable across devices
		return (
			Math.sin(x * 0.0022 + time * 0.35) +
			Math.cos(y * 0.0019 - time * 0.28) +
			Math.sin((x + y) * 0.0011 + time * 0.18)
		) * Math.PI;
	}

	function seed() {
		particles = Array.from({ length: COUNT }, () => ({
			x: Math.random() * width,
			y: Math.random() * height,
			c: PALETTE[(Math.random() * PALETTE.length) | 0],
		}));
		hud.n = particles.length;
	}

	function step(dt: number) {
		if (!ctx) return;
		t += dt * 0.5;

		// translucent obsidian wash → glowing particle trails
		ctx.fillStyle = `rgba(9, 9, 11, ${FADE})`;
		ctx.fillRect(0, 0, width, height);

		ctx.lineWidth = 1;
		const v = BASE_SPEED * speed * (60 * dt); // normalize to 60fps

		for (const p of particles) {
			const a = field(p.x, p.y, t);
			const nx = p.x + Math.cos(a) * v;
			const ny = p.y + Math.sin(a) * v;
			ctx.strokeStyle = p.c;
			ctx.globalAlpha = 0.55;
			ctx.beginPath();
			ctx.moveTo(p.x, p.y);
			ctx.lineTo(nx, ny);
			ctx.stroke();
			p.x = nx;
			p.y = ny;
			// respawn at edges or after drifting off-canvas
			if (p.x < 0 || p.x > width || p.y < 0 || p.y > height || Math.random() < 0.004) {
				p.x = Math.random() * width;
				p.y = Math.random() * height;
			}
		}
		ctx.globalAlpha = 1;
	}

	function resize() {
		if (!canvas || !ctx) return;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		width = canvas.clientWidth;
		height = canvas.clientHeight;
		canvas.width = Math.round(width * dpr);
		canvas.height = Math.round(height * dpr);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.fillStyle = '#09090b';
		ctx.fillRect(0, 0, width, height);
		seed();
	}

	function loop(now: number) {
		const dt = Math.min((now - last) / 1000, 0.05);
		last = now;
		if (dt > 0) fpsEma = fpsEma * 0.95 + (1 / dt) * 0.05;

		if (running) step(dt);

		hudClock += dt;
		if (hudClock > 0.5) {
			hudClock = 0;
			hud.fps = Math.round(fpsEma);
			hud.t = t.toFixed(2);
		}
		raf = requestAnimationFrame(loop);
	}

	onMount(() => {
		ctx = canvas.getContext('2d');
		reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reducedMotion) running = false;

		const ro = new ResizeObserver(() => resize());
		ro.observe(canvas);
		resize();

		// static composition for reduced-motion users
		if (reducedMotion) for (let i = 0; i < 240; i++) step(1 / 60);

		raf = requestAnimationFrame(loop);

		const onVis = () => {
			last = performance.now();
		};
		document.addEventListener('visibilitychange', onVis);

		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
			document.removeEventListener('visibilitychange', onVis);
		};
	});

	function reset() {
		if (!ctx) return;
		ctx.fillStyle = '#09090b';
		ctx.fillRect(0, 0, width, height);
		t = 0;
		seed();
		if (reducedMotion) for (let i = 0; i < 240; i++) step(1 / 60);
	}
</script>

<div class="sim">
	<div class="stage scanlines">
		<canvas bind:this={canvas} aria-hidden="true"></canvas>
		<div class="hud hud-tl">FLOW_FIELD // AGENTS {hud.n}</div>
		<div class="hud hud-tr">FPS {hud.fps} // t = {hud.t}s</div>
	</div>
	<div class="controls">
		<label class="hud-label">
			SPEED
			<input type="range" min="0.2" max="3" step="0.1" bind:value={speed} />
		</label>
		<div class="buttons">
			<button type="button" onclick={() => (running = !running)}>
				{running ? 'PAUSE' : 'RUN'}
			</button>
			<button type="button" onclick={reset}>RESET</button>
		</div>
	</div>
</div>

<style>
	.sim {
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--panel);
		overflow: hidden;
	}
	.stage {
		position: relative;
		height: 440px;
		border-bottom: 1px solid var(--border);
	}
	canvas {
		display: block;
		width: 100%;
		height: 100%;
	}
	.hud {
		position: absolute;
		top: 10px;
		font-size: 0.68rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: rgba(228, 228, 231, 0.55);
		pointer-events: none;
		text-shadow: 0 0 6px rgba(0, 0, 0, 0.8);
	}
	.hud-tl {
		left: 12px;
	}
	.hud-tr {
		right: 12px;
	}
	.controls {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1.5em;
		padding: 0.8em 1.1em;
		background: var(--bg-raised);
	}
	label {
		display: flex;
		align-items: center;
		gap: 0.9em;
	}
	input[type='range'] {
		accent-color: var(--accent);
		width: 160px;
	}
	.buttons {
		display: flex;
		gap: 0.6em;
	}
	button {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--text-dim);
		background: var(--panel);
		border: 1px solid var(--border);
		border-radius: 3px;
		padding: 0.35em 1em;
		cursor: pointer;
		transition:
			color 0.2s ease,
			border-color 0.2s ease,
			box-shadow 0.2s ease;
	}
	button:hover {
		color: var(--accent);
		border-color: var(--accent);
		box-shadow: var(--glow);
	}
	@media (max-width: 720px) {
		.stage {
			height: 300px;
		}
		.controls {
			flex-direction: column;
			align-items: stretch;
			gap: 0.8em;
		}
		input[type='range'] {
			width: 100%;
		}
	}
</style>
