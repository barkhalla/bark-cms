// Feature 045: how often each rule marks the test texts, per set and language.
// node --import tsx scripts/writing-calibrate.ts [extra-dir-with-<lang>/<set>/…]
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { analyze, blocksOf, RULE_IDS, type WritingLang } from '../src/lib/writing/index.ts';

const roots = ['features/fixtures/writing', ...process.argv.slice(2)];
const verbose = process.env.VERBOSE;
for (const lang of ['es', 'en', 'de'] as WritingLang[]) {
	for (const set of ['raw', 'own', 'cleaned']) {
		const files = roots.flatMap((r) => (existsSync(join(r, lang, set)) ? readdirSync(join(r, lang, set)).map((f) => join(r, lang, set, f)) : []));
		if (!files.length) continue;
		let words = 0;
		const per: Record<string, number> = {};
		const rates: { f: string; rate: number }[] = [];
		for (const f of files) {
			const blocks = blocksOf(readFileSync(f, 'utf8'));
			const a = analyze(blocks, lang);
			words += a.words;
			for (const m of a.marks) {
				per[m.rule] = (per[m.rule] ?? 0) + 1;
				if (verbose && (verbose === m.rule || verbose === 'all')) console.log(`   ${set} ${m.rule}: ${blocks[m.block].text.slice(m.from, m.to).slice(0, 90)}`);
			}
			rates.push({ f: f.split('/').pop()!, rate: (a.marks.length * 1000) / Math.max(1, a.words) });
		}
		const total = Object.values(per).reduce((a, b) => a + b, 0);
		rates.sort((a, b) => b.rate - a.rate);
		console.log(`${lang} ${set.padEnd(7)} ${files.length} texts ${words} words  ${((total * 1000) / words).toFixed(1)} per 1k  max ${rates[0].rate.toFixed(1)} (${rates[0].f})`);
		console.log('   ' + RULE_IDS.filter((r) => per[r]).map((r) => `${r} ${((per[r] * 1000) / words).toFixed(1)}`).join(' · '));
	}
}
