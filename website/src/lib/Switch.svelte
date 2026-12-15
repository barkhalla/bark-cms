<script lang="ts">
	// "Two looks. One switch." (spec 048, option B). The stage stays put while
	// the page scrolls: the real Classic + Sidebar screen thins out to its lines
	// and fields, they move to where Soft + Panes has them, and the real Soft
	// screen takes over. Positions were measured on the two demos at 1440 × 900.
	// Narrow screens and reduced motion get the same change as a clip; without
	// JavaScript, both screens side by side.
	import { onMount } from 'svelte';

	let { classic, soft, clip, onprogress }: { classic: string; soft: string; clip: string; onprogress?: (p: number) => void } =
		$props();

	let mode = $state<'static' | 'scroll' | 'clip'>('static');
	let reduced = $state(false);
	let track = $state<HTMLElement>();
	let box = $state<HTMLElement>();
	let stage = $state<HTMLElement>();
	let clipVideo = $state<HTMLVideoElement>();

	// The clip is created after hydration, where the autoplay attribute is ignored.
	$effect(() => {
		if (mode !== 'clip' || reduced || !clipVideo) return;
		clipVideo.muted = true;
		clipVideo.play().catch(() => {});
	});

	const W = 1280;
	const K = W / 1440;
	const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
	const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
	const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
	const mix = (a: number, b: number, t: number) => a + (b - a) * t;
	const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
	const hexMix = (a: string, b: string, t: number) => {
		const A = rgb(a);
		const B = rgb(b);
		return `rgb(${A.map((v, i) => Math.round(mix(v, B[i], t))).join(',')})`;
	};
	const R = (x: number, y: number, w: number, h: number) => [x * K, y * K, w * K, h * K];

	// [Classic rect, Soft rect, kind]: picture, file, summary, body, date, kind.
	const boxes: [number[], number[], string?][] = [
		[R(322, 257, 108, 108), R(574, 240, 108, 108)],
		[R(453, 257, 575, 55), R(705, 240, 692, 55)],
		[R(322, 424, 706, 144), R(574, 407, 823, 144)],
		[R(322, 665, 706, 400), R(574, 648, 823, 400)],
		[R(1101, 140, 296, 46), R(574, 1300, 823, 45), 'line'],
		[R(1101, 245, 296, 44), R(574, 1404, 823, 45), 'line']
	];
	// Sidebar items: [x, y, w] a grey label, [x, y, w, h] the black current item.
	const navItems = [[23, 172, 90], [14, 204, 251, 41], [23, 296, 70], [23, 396, 80], [23, 438, 100]];
	const bars: string[] = [];
	for (let i = 0; i < 3; i++) bars.push(`left:${76 * K}px;top:${(122 + i * 44) * K}px;width:${(110 - i * 20) * K}px`);
	for (let i = 0; i < 6; i++) {
		bars.push(`left:${276 * K}px;top:${(170 + i * 112) * K}px;width:${(200 - (i % 2) * 50) * K}px`);
		bars.push(`left:${276 * K}px;top:${(200 + i * 112) * K}px;width:${56 * K}px;background:#ecebe6`);
	}

	onMount(() => {
		const wide = matchMedia('(min-width: 760px) and (min-height: 560px)');
		const still = matchMedia('(prefers-reduced-motion: reduce)');
		const pick = () => {
			reduced = still.matches;
			mode = wide.matches && !still.matches ? 'scroll' : 'clip';
		};
		pick();
		wide.addEventListener('change', pick);
		still.addEventListener('change', pick);
		return () => {
			wide.removeEventListener('change', pick);
			still.removeEventListener('change', pick);
		};
	});

	$effect(() => {
		if (mode !== 'scroll' || !track || !box || !stage) return;
		const byId = (id: string) => stage!.querySelector<HTMLElement>(`[data-id="${id}"]`)!;
		const classicImg = byId('classic');
		const softImg = byId('soft');
		const wire = byId('wire');
		const title = byId('title');
		const titleRule = byId('title-rule');
		const nav = byId('nav');
		const top = byId('top');
		const details = byId('details');
		const rules = [0, 1, 2].map((i) => byId(`rule${i}`));
		const cols = [0, 1, 2].map((i) => byId(`col${i}`));
		const barEls = [...stage.querySelectorAll<HTMLElement>('[data-bar]')];
		const mbs = boxes.map((_, i) => byId(`box${i}`));

		const render = (p: number) => {
			classicImg.style.opacity = String(1 - ease(seg(p, 0.06, 0.16)));
			wire.style.opacity = String(ease(seg(p, 0.04, 0.1)) * (1 - ease(seg(p, 0.8, 0.86))));
			const L = ease(seg(p, 0.2, 0.46)); // layout: Sidebar → Panes
			const Th = ease(seg(p, 0.3, 0.52)); // theme: Classic → Soft
			const line = hexMix('#111111', '#e3e0da', Th);
			[62, 261, 531].forEach((x, i) => {
				const t = i === 2 ? L : ease(seg(p, 0.14 + i * 0.04, 0.4 + i * 0.04));
				rules[i].style.left = `${mix(279, x, t) * K}px`;
				rules[i].style.background = line;
			});
			top.style.background = line;
			details.style.background = line;
			details.style.opacity = String(1 - ease(seg(p, 0.2, 0.3)));
			details.style.transform = `translateX(${ease(seg(p, 0.2, 0.32)) * 300}px)`;
			boxes.forEach(([a, b, kind], i) => {
				const s = mbs[i].style;
				if (kind === 'line') {
					// Date and kind fold away downward: Soft + Panes has them below the fold.
					const d = ease(seg(p, 0.16, 0.3));
					s.left = `${a[0]}px`;
					s.top = `${a[1] + d * 60}px`;
					s.width = `${a[2]}px`;
					s.height = `${a[3]}px`;
					s.opacity = String(1 - d);
					return;
				}
				const [x, y, w, h] = a.map((v, j) => mix(v, b[j], L));
				s.left = `${x}px`;
				s.top = `${y}px`;
				s.width = `${w}px`;
				s.height = `${h}px`;
				s.borderRadius = `${Th * 8}px`;
				s.borderColor = hexMix('#111111', '#e0ddd7', Th);
			});
			title.style.left = `${mix(322, 574, L) * K}px`;
			title.style.top = `${mix(147.2, 140, L) * K}px`;
			title.style.color = hexMix('#111111', '#1c1b19', Th);
			titleRule.style.opacity = String(1 - Th);
			nav.style.opacity = String(1 - ease(seg(p, 0.2, 0.32)));
			cols.forEach((c, i) => (c.style.opacity = String(ease(seg(p, 0.4 + i * 0.04, 0.52 + i * 0.04)))));
			barEls.forEach((e, i) => (e.style.opacity = String(ease(seg(p, 0.5 + i * 0.008, 0.56 + i * 0.008)))));
			softImg.style.opacity = String(ease(seg(p, 0.7, 0.82)));
			onprogress?.(ease(seg(p, 0.78, 0.95)));
		};

		let frame = 0;
		const update = () => {
			frame = 0;
			const bw = box!.clientWidth;
			stage!.style.transform = `scale(${bw / W})`;
			const bh = box!.offsetHeight;
			const stickyTop = Math.max(16, (innerHeight - bh) / 2);
			box!.style.top = `${stickyTop}px`;
			const r = track!.getBoundingClientRect();
			render(clamp((stickyTop - r.top) / (r.height - bh)));
		};
		const schedule = () => (frame ||= requestAnimationFrame(update));
		update();
		addEventListener('scroll', schedule, { passive: true });
		addEventListener('resize', schedule);
		return () => {
			removeEventListener('scroll', schedule);
			removeEventListener('resize', schedule);
			cancelAnimationFrame(frame);
			onprogress?.(0);
		};
	});
</script>

{#if mode === 'scroll'}
	<div class="track" bind:this={track}>
		<div class="box" bind:this={box}>
			<div class="stage" bind:this={stage} aria-hidden="true">
				<img data-id="classic" src={classic} alt="" />
				<div class="wire" data-id="wire" style="opacity:0">
					<div class="col" data-id="col0" style="left:0;width:{62 * K}px;background:#f4f2ef"></div>
					<div class="col" data-id="col1" style="left:{62 * K}px;width:{199 * K}px;background:#f9f8f6"></div>
					<div class="col" data-id="col2" style="left:{261 * K}px;width:{270 * K}px;background:#fff"></div>
					{#each bars as style}<i data-bar {style}></i>{/each}
					<div data-id="nav">
						{#each navItems as [x, y, w, h]}
							{#if h}
								<div class="ink" style="left:{x * K}px;top:{y * K}px;width:{w * K}px;height:{h * K}px"></div>
							{:else}
								<div class="grey" style="left:{x * K}px;top:{(y + 8) * K}px;width:{w * K}px;height:{10 * K}px"></div>
							{/if}
						{/each}
					</div>
					<div class="rule" data-id="top" style="left:0;top:{76 * K}px;width:100%;height:1px"></div>
					{#each [0, 1, 2] as i}<div class="rule" data-id="rule{i}" style="left:{279 * K}px"></div>{/each}
					<div class="rule" data-id="details" style="left:{1064 * K}px;top:{96 * K}px;height:{800 * K}px"></div>
					{#each boxes as [, , kind], i}
						<div class="field" class:line={kind === 'line'} data-id="box{i}"></div>
					{/each}
					<div class="title" data-id="title" style="font-size:{34.2 * K}px;line-height:{41.04 * K}px">
						Autumn tour: six nights, five countries
					</div>
					<div class="ink" data-id="title-rule" style="left:{322 * K}px;top:{197 * K}px;width:{706 * K}px;height:1px"></div>
				</div>
				<img data-id="soft" src={soft} alt="" style="opacity:0" />
			</div>
		</div>
	</div>
	<p class="visually-hidden">
		The Classic theme with the Sidebar layout changes into the Soft theme with the Panes layout.
	</p>
{:else if mode === 'clip'}
	<div class="clip">
		<!-- svelte-ignore a11y_media_has_caption -->
		<video
			bind:this={clipVideo}
			src={clip}
			poster={classic}
			muted
			loop
			playsinline
			controls={reduced}
			aria-label="The Classic theme with the Sidebar layout changes into the Soft theme with the Panes layout."
		></video>
	</div>
{:else}
	<div class="pair">
		<figure>
			<img src={classic} alt="An entry in Bark's Classic theme with the Sidebar layout." width="1280" height="800" />
			<figcaption>Classic · Sidebar</figcaption>
		</figure>
		<figure>
			<img src={soft} alt="The same entry in the Soft theme with the Panes layout." width="1280" height="800" />
			<figcaption>Soft · Panes</figcaption>
		</figure>
	</div>
{/if}

<style>
	.track {
		height: 300vh;
		position: relative;
		margin-top: 50px;
	}
	.box {
		position: sticky;
		top: 50px;
		width: 100%;
		aspect-ratio: 16 / 10;
		overflow: hidden;
		border: 1px solid var(--ink);
		background: #fff;
	}
	.stage {
		position: absolute;
		left: 0;
		top: 0;
		width: 1280px;
		height: 800px;
		transform-origin: 0 0;
	}
	.stage img {
		position: absolute;
		inset: 0;
		width: 1280px;
		height: 800px;
	}
	.wire {
		position: absolute;
		inset: 0;
		background: #fff;
	}
	.col {
		position: absolute;
		top: 0;
		bottom: 0;
		opacity: 0;
	}
	[data-bar] {
		position: absolute;
		height: 10px;
		border-radius: 5px;
		background: #e3e0da;
		opacity: 0;
	}
	.rule {
		position: absolute;
		top: 0;
		width: 1px;
		height: 100%;
		background: var(--ink);
	}
	.ink,
	.grey {
		position: absolute;
		background: var(--ink);
	}
	.grey {
		background: #d6d6d6;
	}
	.field {
		position: absolute;
		border: 1px solid var(--ink);
		background: #fff;
	}
	.field.line {
		border-width: 0 0 1px;
	}
	.title {
		position: absolute;
		white-space: nowrap;
		font-family: Lora, serif;
		font-weight: 600;
		letter-spacing: -0.01em;
	}
	.clip video,
	.pair img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 10;
		border: 1px solid var(--ink);
		background: #fff;
	}
	.clip {
		margin-top: 32px;
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 24px;
		margin-top: 40px;
	}
	.pair figure {
		margin: 0;
	}
	.pair figcaption {
		font-style: italic;
		font-size: 15px;
		color: var(--mute);
		margin-top: 10px;
	}
	@media (max-width: 759px) {
		.pair {
			grid-template-columns: 1fr;
		}
	}
</style>
