"use client";
import React from "react";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";
import { useParams } from "next/navigation";

export default function ReportPage() {
  const params = useParams();
  const slug = params?.slug as string | undefined;
  let title = "Report";
  let projectName = "";
  let date = "";

  if (slug) {
    try {
      const decoded = decodeURIComponent(slug);
      const parts = decoded.split("||");
      title = parts[0] || title;
      projectName = parts[1] || "";
      date = parts[2] || "";
    } catch {
      // ignore
    }
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 items-center gap-2 px-4">
          <SidebarTrigger />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <div className="text-lg font-semibold">{title}</div>
        </header>
        <div className="p-6">
          <div className="mb-4 text-sm text-muted-foreground">{projectName} • {date && new Date(date).toLocaleDateString()}</div>
          <div className="rounded-lg bg-white/5 p-6">
            <h2 className="mb-3 text-xl font-bold">{title}</h2>
            <p className="mb-4">This is a generated report for <strong>{projectName}</strong>. The report below is a dummy summary compiled from the project's latest progress and images.</p>

            <section className="mb-4">
              <h3 className="font-semibold">Summary</h3>
              <p className="text-sm mt-2">Overall progress: <strong>—</strong></p>
              <p className="text-sm mt-2">Phases completed: <strong>—</strong></p>
            </section>

            <section className="mb-4">
              <h3 className="font-semibold">Observations</h3>
              <ul className="list-disc pl-6 mt-2 text-sm">
                <li>Inspection images processed and analyzed.</li>
                <li>Predicted activity: Vegetation Removal (example).</li>
                <li>Suggested next steps: Continue earthwork and drainage checks.</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold">Attachments</h3>
              <div className="mt-2 text-sm">No attachments for this dummy report.</div>
            </section>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
