// Bark live reload (feature 012). Add it to your site once:
//
//   <script src="/admin/live-reload.js" defer></script>
//
// (use your CMS path instead of /admin; a classic script, not type="module").
// Turn it on or off in Bark → Settings → Site. When it's on, open pages
// reload as soon as a new deploy is live: every save in Bark is a commit,
// the commit rebuilds the site, and `bark build` writes a new version.json.
(() => {
	const EVERY_MS = 20000;
	const script = document.currentScript;
	const url = new URL('version.json', script ? script.src : location.href);
	let first;

	async function read() {
		try {
			const res = await fetch(url, { cache: 'no-store' });
			return res.ok ? await res.json() : null;
		} catch {
			return null; // offline or mid-deploy: try again next time
		}
	}

	async function check() {
		if (document.visibilityState !== 'visible') return;
		const now = await read();
		if (now && now.liveReload && now.id && now.id !== first) location.reload();
	}

	read().then((version) => {
		if (!version) return; // no Bark build here (bark dev): nothing to watch
		// Keep watching while it's off too: the deploy that turns it on must reach
		// pages that are already open (found on Netlify, 2026-12-08).
		first = version.id;
		setInterval(check, EVERY_MS);
		document.addEventListener('visibilitychange', check);
	});
})();
