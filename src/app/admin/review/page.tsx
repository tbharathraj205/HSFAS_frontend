"use client";

import { useCallback, useEffect, useState } from "react";
import { apiClient } from "@/services/apiClient";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { cx } from "@/lib/utils";
import toast from "react-hot-toast";

interface ReviewPhotoItem {
  id: number;
  pose: "front" | "left" | "right";
  label: string;
  previewUrl: string;
  blurScore: number;
  faceWidth: number;
  similarityToPrimary: number | null;
}

interface ReviewRegistrationItem {
  id: number;
  registrationId: string;
  rollNumber: string;
  fullName: string;
  department: string;
  year: string;
  section: string;
  email: string;
  status: "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "EMBEDDED" | "FAILED";
  submittedAt: string;
  rejectionReason: string | null;
  duplicateFaceWarning: string | null;
  inMasterRoster: boolean;
  reviewedBy: string | null;
  photos: ReviewPhotoItem[];
}

interface ReviewCounts {
  pending: number;
  approved: number;
  embedded: number;
  rejected: number;
  failed: number;
}

const PRESET_REASONS = [
  "Wearing glasses, cap, or mask",
  "Photo is blurry or poorly lit",
  "Incorrect face angle / pose",
  "Photo appears to be of a screen or printed image",
];

export default function AdminReviewRegistrationsPage() {
  const [statusFilter, setStatusFilter] = useState<string>("PENDING_REVIEW");
  const [yearFilter, setYearFilter] = useState<string>("");
  const [sectionFilter, setSectionFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [counts, setCounts] = useState<ReviewCounts>({
    pending: 0,
    approved: 0,
    embedded: 0,
    rejected: 0,
    failed: 0,
  });
  const [items, setItems] = useState<ReviewRegistrationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [busyId, setBusyId] = useState<number | null>(null);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState<string>("");
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [lastResubmitLink, setLastResubmitLink] = useState<string | null>(null);

  const [isImportingCsv, setIsImportingCsv] = useState(false);

  const fetchRegistrations = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<{
        counts: ReviewCounts;
        results: ReviewRegistrationItem[];
      }>("/api/admin/registrations/", {
        params: {
          status: statusFilter,
          year: yearFilter || undefined,
          section: sectionFilter || undefined,
          q: searchQuery.trim() || undefined,
        },
      });
      setCounts(res.data.counts);
      setItems(res.data.results);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load registrations."
      );
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, yearFilter, sectionFilter, searchQuery]);

  useEffect(() => {
    fetchRegistrations();
  }, [fetchRegistrations]);

  async function handleApprove(item: ReviewRegistrationItem) {
    setBusyId(item.id);
    try {
      await apiClient.post(`/api/admin/registrations/${item.id}/approve/`);
      toast.success(`Approved ${item.rollNumber} & queued for embedding.`);
      await fetchRegistrations();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Approval failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectSubmit(item: ReviewRegistrationItem) {
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      toast.error("Please select or enter a rejection reason.");
      return;
    }
    setBusyId(item.id);
    try {
      const res = await apiClient.post<{ resubmitLink: string }>(
        `/api/admin/registrations/${item.id}/reject/`,
        { reason: trimmed }
      );
      toast.success(`Rejected ${item.rollNumber}. Resubmit link generated.`);
      setLastResubmitLink(res.data.resubmitLink);
      setRejectingId(null);
      setRejectReason("");
      await fetchRegistrations();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Rejection failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImportingCsv(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiClient.post<{
        created: number;
        updated: number;
        total: number;
      }>("/api/admin/roster/import/", formData);
      toast.success(
        `Roster imported: ${res.data.created} added, ${res.data.updated} updated (${res.data.total} total).`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "CSV import failed.");
    } finally {
      setIsImportingCsv(false);
      e.target.value = "";
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
      {/* Progress Counters */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatusFilter("PENDING_REVIEW")}
          className={cx(
            "rounded-2xl border p-3 text-left transition-colors",
            statusFilter === "PENDING_REVIEW"
              ? "border-brand-blue bg-brand-blue-light"
              : "border-surface-border bg-white"
          )}
        >
          <p className="text-[11px] font-bold uppercase text-surface-muted">
            Pending
          </p>
          <p className="mt-0.5 text-2xl font-extrabold text-navy">
            {counts.pending}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("APPROVED")}
          className={cx(
            "rounded-2xl border p-3 text-left transition-colors",
            statusFilter === "APPROVED"
              ? "border-brand-blue bg-brand-blue-light"
              : "border-surface-border bg-white"
          )}
        >
          <p className="text-[11px] font-bold uppercase text-surface-muted">
            Queued
          </p>
          <p className="mt-0.5 text-2xl font-extrabold text-brand-blue">
            {counts.approved}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("EMBEDDED")}
          className={cx(
            "rounded-2xl border p-3 text-left transition-colors",
            statusFilter === "EMBEDDED"
              ? "border-success bg-success-light"
              : "border-surface-border bg-white"
          )}
        >
          <p className="text-[11px] font-bold uppercase text-surface-muted">
            Embedded
          </p>
          <p className="mt-0.5 text-2xl font-extrabold text-success">
            {counts.embedded}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("REJECTED")}
          className={cx(
            "rounded-2xl border p-3 text-left transition-colors",
            statusFilter === "REJECTED"
              ? "border-danger bg-danger-light"
              : "border-surface-border bg-white"
          )}
        >
          <p className="text-[11px] font-bold uppercase text-surface-muted">
            Rejected
          </p>
          <p className="mt-0.5 text-2xl font-extrabold text-danger">
            {counts.rejected}
          </p>
        </button>
      </div>

      {/* Filters & CSV Import */}
      <Card className="p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search roll no, name, or email..."
            className="flex-1 min-w-[160px] rounded-xl border border-surface-border bg-surface px-3 py-2 text-xs font-medium text-navy outline-none focus:border-brand-blue"
          />
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="rounded-xl border border-surface-border bg-white px-2.5 py-2 text-xs font-semibold text-navy"
          >
            <option value="">All Years</option>
            <option value="1">Year 1</option>
            <option value="2">Year 2</option>
            <option value="3">Year 3</option>
            <option value="4">Year 4</option>
          </select>
          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="rounded-xl border border-surface-border bg-white px-2.5 py-2 text-xs font-semibold text-navy"
          >
            <option value="">All Sec</option>
            {["A", "B", "C", "D", "E"].map((s) => (
              <option key={s} value={s}>
                Sec {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between border-t border-surface-border pt-2.5">
          <button
            type="button"
            onClick={() => fetchRegistrations()}
            className="text-xs font-bold text-brand-blue hover:underline"
          >
            Refresh List
          </button>

          <label className="cursor-pointer rounded-xl border border-surface-border bg-surface px-3 py-1.5 text-xs font-bold text-navy hover:bg-surface-border/40">
            {isImportingCsv ? "Importing CSV..." : "Import Master Roster CSV"}
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleCsvUpload}
              disabled={isImportingCsv}
            />
          </label>
        </div>
      </Card>

      {lastResubmitLink && (
        <div className="rounded-2xl border border-gold bg-gold-light/30 p-3 text-xs text-navy">
          <p className="font-bold">Latest Rejection Resubmission Link:</p>
          <p className="mt-1 break-all font-mono text-[11px]">{lastResubmitLink}</p>
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-14">
          <LoadingSpinner className="text-brand-blue" />
          <p className="mt-3 text-xs font-medium text-surface-muted">
            Loading registration queue...
          </p>
        </div>
      ) : error ? (
        <ErrorState
          title="Could Not Load Queue"
          message={error}
          onRetry={fetchRegistrations}
        />
      ) : items.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-bold text-navy">No registrations found</p>
          <p className="mt-1 text-xs text-surface-muted">
            Nothing matches the current filter ({statusFilter}).
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {items.map((item) => {
            const isRejectOpen = rejectingId === item.id;
            const isBusy = busyId === item.id;

            return (
              <Card key={item.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-extrabold text-navy">
                        {item.fullName}
                      </span>
                      <span
                        className={cx(
                          "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                          item.inMasterRoster
                            ? "bg-success-light text-success"
                            : "bg-brand-blue-light text-brand-blue"
                        )}
                      >
                        {item.inMasterRoster ? "Master Roster" : "Self-Entered"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-surface-muted">
                      {item.rollNumber} • {item.department} Year {item.year} -{" "}
                      {item.section}
                    </p>
                    <p className="text-[11px] text-surface-muted truncate">
                      {item.email}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full bg-surface px-2.5 py-1 text-[10px] font-bold text-navy">
                    {item.registrationId}
                  </span>
                </div>

                {item.duplicateFaceWarning && (
                  <div className="rounded-xl border border-danger/30 bg-danger-light px-3 py-2 text-xs font-semibold text-danger">
                    Warning: {item.duplicateFaceWarning}
                  </div>
                )}

                {item.rejectionReason && (
                  <div className="rounded-xl border border-danger/20 bg-danger-light/60 px-3 py-2 text-xs text-danger">
                    <span className="font-bold">Rejected:</span>{" "}
                    {item.rejectionReason}
                  </div>
                )}

                {/* 3-Photo Thumbnails */}
                <div className="grid grid-cols-3 gap-2">
                  {item.photos.map((photo) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setLightboxUrl(photo.previewUrl)}
                      className="group overflow-hidden rounded-xl border border-surface-border bg-surface text-left"
                    >
                      <div className="aspect-[3/4] w-full overflow-hidden bg-black/5">
                        <img
                          src={photo.previewUrl}
                          alt={`${item.rollNumber} ${photo.label}`}
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                        />
                      </div>
                      <div className="p-1.5">
                        <p className="text-[11px] font-bold text-navy">
                          {photo.label}
                        </p>
                        <p className="text-[10px] text-surface-muted">
                          {photo.faceWidth}px • Blur {Math.round(photo.blurScore)}
                          {photo.similarityToPrimary !== null &&
                          photo.pose !== "front"
                            ? ` • ${Math.round(photo.similarityToPrimary * 100)}%`
                            : ""}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Action Buttons */}
                {item.status === "PENDING_REVIEW" && (
                  <div className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-2 gap-2.5">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectingId(isRejectOpen ? null : item.id);
                          setRejectReason("");
                        }}
                        className="border-danger text-danger hover:bg-danger-light"
                      >
                        Reject
                      </Button>
                      <Button
                        type="button"
                        isLoading={isBusy}
                        disabled={isBusy}
                        onClick={() => handleApprove(item)}
                        className="bg-success hover:bg-success/90"
                      >
                        Approve &amp; Queue
                      </Button>
                    </div>

                    {isRejectOpen && (
                      <div className="rounded-2xl border border-surface-border bg-surface p-3 space-y-2">
                        <p className="text-xs font-bold text-navy">
                          Select or write rejection reason:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {PRESET_REASONS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setRejectReason(preset)}
                              className={cx(
                                "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                                rejectReason === preset
                                  ? "border-danger bg-danger text-white"
                                  : "border-surface-border bg-white text-navy hover:bg-surface-border/40"
                              )}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                        <textarea
                          rows={2}
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Custom instructions for student..."
                          className="w-full rounded-xl border border-surface-border bg-white p-2 text-xs text-navy outline-none focus:border-danger"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setRejectingId(null)}
                            className="w-auto px-4 py-1.5 text-xs"
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            isLoading={isBusy}
                            onClick={() => handleRejectSubmit(item)}
                            className="w-auto bg-danger px-4 py-1.5 text-xs hover:bg-danger/90"
                          >
                            Confirm Rejection
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="relative max-w-md w-full">
            <img
              src={lightboxUrl}
              alt="Full photo inspection"
              className="w-full rounded-2xl object-contain max-h-[80vh]"
            />
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              className="mt-3 w-full rounded-xl bg-white py-2 text-sm font-bold text-navy"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
