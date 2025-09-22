"use client";

import { useState } from "react";
import { z } from "zod";

const formSchema = z.object({
	rank: z.string().regex(/^\d+$/, "Enter a valid rank").transform((v) => parseInt(v, 10)),
	category: z.string().min(1, "Select a category"),
	isObcNcl: z.boolean().default(false),
});

type Prediction = {
	college: string;
	branch: string | null;
	medianClosingRank: number;
	meanClosingRank: number;
	sampleCount: number;
} | null;

export default function Home() {
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [predicted, setPredicted] = useState<Prediction>(null);
	const [alternatives, setAlternatives] = useState<Prediction[]>([]);

	async function onSubmit(formData: FormData) {
		setError(null);
		setLoading(true);
		setPredicted(null);
		setAlternatives([]);
		try {
			const raw = {
				rank: String(formData.get("rank") || ""),
				category: String(formData.get("category") || ""),
				isObcNcl: formData.get("isObcNcl") === "on",
			};
			const parsed = formSchema.parse(raw);
			const res = await fetch("/api/predict", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(parsed),
			});
			const json = await res.json();
			if (!res.ok) throw new Error(json.error || "Failed to predict");
			setPredicted(json.predicted);
			setAlternatives(json.alternatives || []);
		} catch (e: unknown) {
			setError(e instanceof Error ? e.message : "Something went wrong");
		} finally {
			setLoading(false);
		}
	}

	return (
		<main className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-neutral-950 dark:to-black">
			<section className="mx-auto max-w-3xl px-6 py-10">
				<h1 className="text-3xl md:text-4xl font-semibold tracking-tight">CET Mock Seat Allocation</h1>
				<p className="mt-2 text-sm text-muted-foreground">
					Predict your likely college based on CET rank, category, and historical trends.
				</p>

				<form action={onSubmit} className="mt-8 grid grid-cols-1 gap-4 rounded-xl border bg-white/70 p-6 shadow-sm backdrop-blur dark:bg-neutral-900/50 dark:border-neutral-800">
					<label className="grid gap-2">
						<span className="text-sm">CET Rank</span>
						<input name="rank" inputMode="numeric" className="h-10 rounded-md border px-3 dark:bg-neutral-900" placeholder="e.g., 9876" required />
					</label>
					<label className="grid gap-2">
						<span className="text-sm">Category</span>
						<select name="category" className="h-10 rounded-md border px-3 dark:bg-neutral-900" required>
							<option value="">Select</option>
							<option value="GEN">General</option>
							<option value="OBC">OBC</option>
							<option value="SC">SC</option>
							<option value="ST">ST</option>
						</select>
					</label>
					<label className="flex items-center gap-2 text-sm">
						<input name="isObcNcl" type="checkbox" className="size-4" /> OBC-NCL
					</label>
					<button disabled={loading} className="mt-2 h-10 rounded-md bg-black text-white hover:bg-black/90 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-white/90">
						{loading ? "Predicting..." : "Predict"}
					</button>
					{error && <p className="text-sm text-red-600">{error}</p>}
				</form>

				{predicted && (
					<div className="mt-8 rounded-xl border bg-white/70 p-6 shadow-sm backdrop-blur dark:bg-neutral-900/50 dark:border-neutral-800">
						<h2 className="text-xl font-medium">Predicted Allocation</h2>
						<p className="mt-2 text-sm">Likely college based on your input and historical data.</p>
						<div className="mt-4 grid gap-1">
							<p className="text-lg font-semibold">{predicted.college}{predicted.branch ? ` - ${predicted.branch}` : ""}</p>
							<p className="text-sm text-muted-foreground">Median closing rank: {predicted.medianClosingRank.toLocaleString()} (n={predicted.sampleCount})</p>
						</div>
					</div>
				)}

				{alternatives.length > 0 && (
					<div className="mt-6 rounded-xl border bg-white/70 p-6 shadow-sm backdrop-blur dark:bg-neutral-900/50 dark:border-neutral-800">
						<h3 className="text-lg font-medium">Top Alternatives</h3>
						<ul className="mt-3 grid gap-3">
							{alternatives.map((a, i) => (
								<li key={`${a?.college}-${i}`} className="rounded-md border p-3 text-sm dark:border-neutral-800">
									<span className="font-medium">{a?.college}{a?.branch ? ` - ${a.branch}` : ""}</span>
									<span className="ml-2 text-muted-foreground">median {a?.medianClosingRank.toLocaleString()} (n={a?.sampleCount})</span>
								</li>
							))}
						</ul>
					</div>
				)}
			</section>
		</main>
	);
}
