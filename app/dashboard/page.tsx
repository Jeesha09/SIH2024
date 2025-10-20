"use client";
import React, { useEffect, useMemo, useState } from "react";
import { Project, Report } from "@/interfaces/project";
import { AppSidebar } from "@/components/app-sidebar";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import {
    SidebarInset,
    SidebarProvider,
    SidebarTrigger,
} from "@/components/ui/sidebar";
import { fetchAllProjects } from "@/utils/api";
import {
    
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
} from "recharts";
import Link from "next/link";

// colors removed (unused)

function StatCard({ title, value }: { title: string; value: string | number }) {
    return (
        <div className="rounded-lg bg-slate-100/30 dark:bg-slate-900/50 border border-slate-200/10 p-4 shadow-sm">
            <div className="text-sm text-muted-foreground">{title}</div>
            <div className="mt-2 text-2xl font-semibold">{value}</div>
        </div>
    );
}

function TaskList() {
    const [tasks, setTasks] = React.useState<{ id: string; text: string; done: boolean }[]>(() => {
        try {
            const raw = localStorage.getItem("dashboard_tasks");
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });
    const [text, setText] = React.useState("");

    React.useEffect(() => {
        try {
            localStorage.setItem("dashboard_tasks", JSON.stringify(tasks));
        } catch {}
    }, [tasks]);

    function addTask() {
        const t = text.trim();
        if (!t) return;
        setTasks((s) => [{ id: String(Date.now()), text: t, done: false }, ...s]);
        setText("");
    }

    function toggleDone(id: string) {
        setTasks((s) => s.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
    }

    function removeTask(id: string) {
        setTasks((s) => s.filter((t) => t.id !== id));
    }

    return (
        <div className="rounded-lg bg-white/5 p-4">
            <h3 className="mb-2 text-lg font-medium">Pending tasks</h3>
            <div className="flex gap-2">
                <input value={text} onChange={(e) => setText(e.target.value)} className="flex-1 rounded-md border px-3 py-1 bg-transparent" placeholder="Add a task" />
                <button onClick={addTask} className="rounded-md bg-primary px-3 py-1 text-white">Add</button>
            </div>
            <div className="mt-3 space-y-2">
                {tasks.length === 0 ? <div className="text-sm text-muted-foreground">No pending tasks</div> : tasks.map((t) => (
                    <div key={t.id} className="flex items-center justify-between gap-2 rounded-md p-2 hover:bg-white/3">
                        <div className="flex items-center gap-3">
                            <input type="checkbox" checked={t.done} onChange={() => toggleDone(t.id)} />
                            <div className={`${t.done ? "line-through text-muted-foreground" : ""}`}>{t.text}</div>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => removeTask(t.id)} className="text-sm text-red-400">Delete</button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function Dashboard() {
    const [projects, setProjects] = useState<Project[] | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let mounted = true;
        setLoading(true);
        fetchAllProjects()
            .then((data) => {
                if (mounted) setProjects(data);
            })
            .catch((err) => {
                console.error(err);
                if (mounted) setError(String(err));
            })
            .finally(() => mounted && setLoading(false));
        return () => {
            mounted = false;
        };
    }, []);

    const totalProjects = projects?.length ?? 0;

    const avgProgress = useMemo(() => {
        if (!projects || projects.length === 0) return 0;
        const sum = projects.reduce((acc, p) => acc + (p.progress?.percentage ?? 0), 0);
        return Math.round(sum / projects.length);
    }, [projects]);

    const totalTeamMembers = useMemo(() => {
        if (!projects) return 0;
        return projects.reduce((acc, p) => acc + (Array.isArray(p.team) ? p.team.length : 0), 0);
    }, [projects]);

    const totalReports = useMemo(() => {
        if (!projects) return 0;
        return projects.reduce((acc, p) => acc + (Array.isArray(p.reports) ? p.reports.length : 0), 0);
    }, [projects]);

    // removed statusData visualization per UX feedback

    const progressBarData = useMemo(() => {
        if (!projects) return [];
        return projects.map((p) => {
            const name = p.projectName ?? p.details?.nameOfProject ?? "Unnamed";
            const progress = p.progress?.percentage ?? 0;
            const phasesCompleted = Array.isArray(p.progress?.phases) ? p.progress.phases.filter((ph) => ph.status === 100).length : 0;
            let months = 0;
            try {
                const sd = p.details?.startDate ? new Date(p.details.startDate) : null;
                if (sd && !isNaN(sd.getTime())) {
                    const now = new Date();
                    months = Math.max(0, Math.round((now.getTime() - sd.getTime()) / (1000 * 60 * 60 * 24 * 30)));
                }
            } catch {
                months = 0;
            }
            return { _id: p._id, name, progress, phasesCompleted, months };
        });
    }, [projects]);

    const recentReports = useMemo(() => {
        if (!projects) return [] as (Report & { projectName?: string })[];
        const allReports: (Report & { projectName?: string })[] = [];
        for (const p of projects) {
            if (Array.isArray(p.reports)) {
                for (const r of p.reports) {
                    allReports.push({ ...r, projectName: p.projectName });
                }
            }
        }
        allReports.sort((a, b) => {
            const da = new Date(a.date).getTime() || 0;
            const db = new Date(b.date).getTime() || 0;
            return db - da;
        });
        return allReports.slice(0, 6);
    }, [projects]);

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
                    <div className="flex items-center gap-2 px-4">
                        <SidebarTrigger className="-ml-1" />
                        <Separator orientation="vertical" className="mr-2 h-4" />
                        <Breadcrumb>
                            <BreadcrumbList>
                                <BreadcrumbItem className="hidden md:block">
                                    <BreadcrumbLink href="#">Dashboard</BreadcrumbLink>
                                </BreadcrumbItem>
                                <BreadcrumbSeparator className="hidden md:block" />
                                <BreadcrumbItem>
                                    <BreadcrumbPage>Overview</BreadcrumbPage>
                                </BreadcrumbItem>
                            </BreadcrumbList>
                        </Breadcrumb>
                    </div>
                </header>

                <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
                        <StatCard title="Total Projects" value={totalProjects} />
                        <StatCard title="Average Progress" value={`${avgProgress}%`} />
                        <StatCard title="Team Members" value={totalTeamMembers} />
                        <StatCard title="Reports" value={totalReports} />
                    </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <div className="col-span-2 rounded-lg bg-slate-100/30 dark:bg-slate-900/50 border border-slate-200/10 p-4 shadow-sm">
                                <h3 className="mb-3 text-lg font-medium">Project comparison (progress · phases · months)</h3>
                                {loading ? (
                                    <div>Loading projects...</div>
                                ) : error ? (
                                    <div className="text-red-400">Error: {error}</div>
                                ) : projects && projects.length === 0 ? (
                                    <div>No projects found.</div>
                                ) : (
                                    <div style={{ width: "100%", height: 340 }}>
                                        <ResponsiveContainer>
                                            <BarChart data={progressBarData} margin={{ right: 20 }}>
                                                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                                                <YAxis />
                                                <Tooltip />
                                                <Legend />
                                                <Bar dataKey="progress" name="Progress %" fill="#60A5FA" />
                                                <Bar dataKey="phasesCompleted" name="Phases done" fill="#34D399" />
                                                <Bar dataKey="months" name="Months active" fill="#FBBF24" />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}
                            </div>
                            <div className="col-span-1">
                                <div className="rounded-lg bg-slate-100/30 dark:bg-slate-900/50 border border-slate-200/10 p-4 shadow-sm">
                                    <TaskList />
                                </div>
                            </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div className="col-span-2 rounded-lg bg-slate-100/30 dark:bg-slate-900/50 border border-slate-200/10 p-4 shadow-sm">
                            <div className="flex items-center justify-between">
                                <h3 className="mb-3 text-lg font-medium">Recent projects</h3>
                                <Link href="/projects" className="text-sm text-primary">View all</Link>
                            </div>
                            {projects && projects.length > 0 ? (
                                <div className="space-y-3">
                                    {projects
                                        .slice()
                                        .sort((a, b) => (a.progress?.percentage ?? 0) - (b.progress?.percentage ?? 0))
                                        .slice(0, 4)
                                        .map((p) => (
                                            <div key={p._id} className="flex items-center gap-3 rounded-md p-2 hover:bg-white/3">
                                                <img src={p.main_image} alt={p.projectName} className="h-14 w-14 rounded-md object-cover" />
                                                <div className="flex-1">
                                                    <div className="font-semibold">{p.projectName}</div>
                                                    <div className="text-sm text-muted-foreground">{p.progress?.percentage ?? 0}% complete • {Array.isArray(p.progress?.phases) ? p.progress.phases.filter((ph) => ph.status === 100).length : 0} phases done</div>
                                                </div>
                                                <Link className="text-sm text-primary" href={`/projects/${encodeURIComponent(p.projectId ?? p._id)}`}>Open</Link>
                                            </div>
                                        ))}
                                </div>
                            ) : (
                                <div>No projects</div>
                            )}
                        </div>

                        <div className="rounded-lg bg-slate-100/30 dark:bg-slate-900/50 border border-slate-200/10 p-4 shadow-sm">
                            <h3 className="mb-3 text-lg font-medium">Recent Reports</h3>
                            {recentReports.length === 0 ? (
                                <div>No reports</div>
                            ) : (
                                <ul className="space-y-2">
                                    {recentReports.map((r) => {
                                        const slug = encodeURIComponent(`${r.title}||${r.projectName}||${r.date}`);
                                        return (
                                            <li key={r.title + r.date} className="rounded-md p-2 hover:bg-white/3">
                                                <div className="flex items-start justify-between">
                                                    <div>
                                                        <div className="font-semibold">{r.title}</div>
                                                        <div className="text-sm text-muted-foreground">{r.projectName} • {new Date(r.date).toLocaleDateString()}</div>
                                                    </div>
                                                    <Link className="ml-3 text-sm text-primary" href={`/reports/${slug}`}>Open</Link>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}
