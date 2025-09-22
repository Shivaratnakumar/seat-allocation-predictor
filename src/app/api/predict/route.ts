import { NextResponse } from "next/server";
import { z } from "zod";
import { supabase } from "@/lib/supabaseClient";

const requestSchema = z.object({
	rank: z.number().int().nonnegative(),
	category: z.string().min(1),
	isObcNcl: z.boolean().optional().default(false),
});

type HistoricalAllocation = {
	year: number;
	college: string;
	branch: string | null;
	category: string;
	is_obc_ncl: boolean | null;
	closing_rank: number;
};

const mockData: HistoricalAllocation[] = [
	{ year: 2025, college: "hirasugar college", branch: "CSE", category: "GM", is_obc_ncl: false, closing_rank: 50000 },
	{ year: 2025, college: "hirasugar college", branch: "ECE", category: "GM", is_obc_ncl: false, closing_rank: 5500 },
	{ year: 2025, college: "hirasugar college", branch: "EEE", category: "GM", is_obc_ncl: false, closing_rank: 8000 },
	{ year: 2025, college: "hirasugar college", branch: "MECH", category: "GM",is_obc_ncl: false, closing_rank: 8200 },
	
];

function aggregateByCollege(records: HistoricalAllocation[]) {
	const map = new Map<string, { college: string; branch: string | null; samples: number[] }>();
	for (const r of records) {
		const key = `${r.college}__${r.branch ?? ""}`;
		const current = map.get(key) ?? { college: r.college, branch: r.branch, samples: [] };
		current.samples.push(r.closing_rank);
		map.set(key, current);
	}
	return Array.from(map.values()).map((v) => {
		const sorted = [...v.samples].sort((a, b) => a - b);
		const median = sorted[Math.floor(sorted.length / 2)] ?? sorted[0] ?? Number.MAX_SAFE_INTEGER;
		const mean = sorted.reduce((a, b) => a + b, 0) / (sorted.length || 1);
		return { college: v.college, branch: v.branch, medianClosingRank: median, meanClosingRank: mean, sampleCount: v.samples.length };
	});
}

export async function POST(request: Request) {
	try {
		const body = await request.json();
		const { rank, category, isObcNcl } = requestSchema.parse(body);

		let rows: HistoricalAllocation[] = [];
		if (supabase) {
			const { data, error } = await supabase
				.from("historical_allocations")
				.select("year, college, branch, category, is_obc_ncl, closing_rank")
				.eq("category", category)
				.or(`is_obc_ncl.is.null,is_obc_ncl.eq.${isObcNcl ? "true" : "false"}`);
			if (error) throw error;
			rows = (data as unknown as HistoricalAllocation[]) ?? [];
		} else {
			rows = mockData.filter((r) => r.category === category && (!!r.is_obc_ncl === !!isObcNcl));
		}

		const aggregates = aggregateByCollege(rows)
			.filter((c) => c.medianClosingRank >= rank)
			.sort((a, b) => a.medianClosingRank - b.medianClosingRank)
			.slice(0, 10);

		const predicted = aggregates[0] ?? null;
		return NextResponse.json({
			input: { rank, category, isObcNcl },
			predicted,
			alternatives: aggregates,
			count: aggregates.length,
			source: supabase ? "supabase" : "mock",
		});
	} catch (err: unknown) {
		const message = err instanceof Error ? err.message : "Unknown error";
		return NextResponse.json({ error: message }, { status: 400 });
	}
}


