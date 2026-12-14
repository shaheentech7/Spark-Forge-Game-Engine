import React, { useEffect, useMemo, useState } from "react";
import { User } from "firebase/auth";
import {
  ArrowLeft,
  Ban,
  Box,
  CheckCircle2,
  EyeOff,
  Flag,
  Gamepad2,
  Globe,
  Heart,
  MessageSquare,
  Play,
  Search,
  Send,
  Share2,
  ShieldAlert,
  Sparkles,
  Star,
  Upload,
  User as UserIcon,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { SparkProject } from "../types/game";
import { useI18n } from "../i18n";
import { DownloadMenu } from "../download/DownloadMenu";
import { buildPlayableHtmlExport } from "../engine/exporter";
import {
  CommunityCommentRecord,
  CommunityGameRecord,
  CommunityProfileRecord,
  DmMessageRecord,
  DmThreadRecord,
  GlobalChatRecord,
  adminHideCommunityGame,
  getBlockedUserUids,
  incrementGamePlays,
  isCommunityAdmin,
  openOrCreateDmThread,
  parseCommunityGameProject,
  postGameComment,
  publishCommunityGame,
  rateCommunityGame,
  reportCommunityGame,
  sendDmMessage,
  sendGlobalChatMessage,
  setDmTyping,
  subscribeCommunityGames,
  subscribeCommunityProfiles,
  subscribeDmMessages,
  subscribeDmThreads,
  subscribeGameComments,
  subscribeGlobalChat,
  toggleBlockUserUid,
  toggleFollowCreator,
  toggleGameLike,
} from "./communityService";
import { generateProjectThumbnailSvg } from "./moderation";

export interface GalleryGameEntry {
  id: string;
  author: string;
  genre: string;
  accent: string;
  project: SparkProject;
  record?: CommunityGameRecord;
}

interface CommunityGalleryModalProps {
  initialGameId?: string | null;
  initialTab?: "browse" | "share" | "creators" | "chat";
  userProjects?: SparkProject[];
  authorName?: string;
  authUser?: User | null;
  onOpenSignIn?: () => void;
  onPlayRemixInEditor: (project: SparkProject) => void;
  onImportProject: (project: SparkProject) => void;
  onDownloaded: (kind: "html" | "json" | "zip", filename: string) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export const CommunityGalleryModal: React.FC<CommunityGalleryModalProps> = ({
  initialGameId = null,
  initialTab = "browse",
  userProjects = [],
  authorName,
  authUser = null,
  onOpenSignIn,
  onPlayRemixInEditor,
  onImportProject,
  onDownloaded,
  onNotify,
  onClose,
}) => {
  const { t, dir } = useI18n();
  const isAdmin = isCommunityAdmin(authUser);

  const [tab, setTab] = useState<"browse" | "share" | "creators" | "chat">(initialTab);
  const [filter, setFilter] = useState<"all" | "2d" | "3d">("all");
  const [genreFilter, setGenreFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"popular" | "recent" | "top_rated">("popular");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(initialGameId);

  const [communityGames, setCommunityGames] = useState<CommunityGameRecord[]>([]);
  const [profiles, setProfiles] = useState<CommunityProfileRecord[]>([]);
  const [comments, setComments] = useState<CommunityCommentRecord[]>([]);
  const [globalChat, setGlobalChat] = useState<GlobalChatRecord[]>([]);
  const [dmThreads, setDmThreads] = useState<DmThreadRecord[]>([]);
  const [activeDmThreadId, setActiveDmThreadId] = useState<string | null>(null);
  const [dmMessages, setDmMessages] = useState<DmMessageRecord[]>([]);
  const [blockedUids, setBlockedUids] = useState<string[]>(() => getBlockedUserUids());

  const [playInline, setPlayInline] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [activeCreatorUid, setActiveCreatorUid] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());
  const [chatSubTab, setChatSubTab] = useState<"global" | "dms">("global");
  const [chatInput, setChatInput] = useState("");

  // Share form state
  const [shareProjectId, setShareProjectId] = useState<string>(userProjects[0]?.id ?? "");
  const [shareTitle, setShareTitle] = useState<string>(userProjects[0]?.title ?? "");
  const [shareDesc, setShareDesc] = useState<string>(userProjects[0]?.description ?? "");
  const [shareGenre, setShareGenre] = useState<string>(userProjects[0]?.mode2d ?? "arcade");
  const [shareTags, setShareTags] = useState<string>("indie, action");
  const [shareBusy, setShareBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const unsubGames = subscribeCommunityGames(setCommunityGames, isAdmin);
    const unsubProfiles = subscribeCommunityProfiles(setProfiles);
    const unsubChat = subscribeGlobalChat(authUser, setGlobalChat);
    const unsubDms = subscribeDmThreads(authUser, setDmThreads);
    return () => {
      unsubGames();
      unsubProfiles();
      unsubChat();
      unsubDms();
    };
  }, [authUser, isAdmin]);

  useEffect(() => {
    if (!selectedId) {
      setComments([]);
      setPlayInline(false);
      return;
    }
    const cleanId = selectedId.startsWith("builtin_") ? selectedId : selectedId;
    return subscribeGameComments(cleanId, setComments);
  }, [selectedId]);

  useEffect(() => {
    return subscribeDmMessages(activeDmThreadId, setDmMessages);
  }, [activeDmThreadId]);

  const entries: GalleryGameEntry[] = useMemo(() => {
    const mappedCloud: GalleryGameEntry[] = [];
    for (const g of communityGames) {
      if (blockedUids.includes(g.authorUid)) continue;
      const parsed = parseCommunityGameProject(g);
      if (!parsed) continue;
      const stableId = g.isBuiltin ? g.id.replace(/^builtin_/, "") : g.id;
      mappedCloud.push({
        id: stableId,
        author: g.authorName,
        genre: g.genre,
        accent: g.authorAvatar || (g.dimension === "3d" ? "#a855f7" : "#22d3ee"),
        project: parsed,
        record: g,
      });
    }

    const seen = new Set(mappedCloud.map((e) => e.id));
    for (const p of userProjects) {
      if (seen.has(p.id)) continue;
      mappedCloud.push({
        id: p.id,
        author: authorName || "Creator",
        genre: p.mode2d,
        accent: p.dimension === "3d" ? "#f59e0b" : "#38bdf8",
        project: p,
      });
    }
    return mappedCloud;
  }, [communityGames, userProjects, authorName, blockedUids]);

  const genres = useMemo(() => {
    const set = new Set<string>(["all"]);
    for (const e of entries) set.add(e.genre.toLowerCase());
    return Array.from(set);
  }, [entries]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = entries.filter((entry) => {
      if (filter !== "all" && entry.project.dimension !== filter) return false;
      if (genreFilter !== "all" && entry.genre.toLowerCase() !== genreFilter) return false;
      if (!q) return true;
      const hay = `${entry.project.title} ${entry.project.description} ${entry.author} ${(entry.record?.tags ?? []).join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
    return [...list].sort((a, b) => {
      if (sortBy === "recent") {
        return (b.record?.updatedAtMs ?? 0) - (a.record?.updatedAtMs ?? 0);
      }
      if (sortBy === "top_rated") {
        const ra = a.record && a.record.ratingCount > 0 ? a.record.ratingSum / a.record.ratingCount : 4.2;
        const rb = b.record && b.record.ratingCount > 0 ? b.record.ratingSum / b.record.ratingCount : 4.2;
        return rb - ra;
      }
      const pa = (a.record?.likesCount ?? 0) * 3 + (a.record?.playsCount ?? 0);
      const pb = (b.record?.likesCount ?? 0) * 3 + (b.record?.playsCount ?? 0);
      return pb - pa;
    });
  }, [entries, filter, genreFilter, searchQuery, sortBy]);

  const activeEntry = entries.find((e) => e.id === selectedId) ?? null;
  const activePlayableHtml = useMemo(() => {
    if (!activeEntry || !playInline) return "";
    return buildPlayableHtmlExport(activeEntry.project);
  }, [activeEntry, playInline]);

  const activeCreatorProfile = useMemo(() => {
    if (!activeCreatorUid) return null;
    return (
      profiles.find((p) => p.uid === activeCreatorUid) ?? {
        uid: activeCreatorUid,
        displayName:
          entries.find((e) => e.record?.authorUid === activeCreatorUid)?.author || "Spark Creator",
        bio: "Indie game creator on SparkForge.",
        avatarColor: "#22d3ee",
        avatarIcon: "sparkles",
        badges: ["Creator"],
        followersCount: 0,
        followingCount: 0,
        gamesCount: entries.filter((e) => e.record?.authorUid === activeCreatorUid).length,
        onlineAtMs: 0,
        updatedAtMs: Date.now(),
      }
    );
  }, [activeCreatorUid, profiles, entries]);

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetProj = userProjects.find((p) => p.id === shareProjectId) ?? userProjects[0];
    if (!targetProj) {
      onNotify("Create or save a project first before publishing.");
      return;
    }
    setShareBusy(true);
    try {
      const res = await publishCommunityGame(authUser, authorName || "Creator", targetProj, {
        title: shareTitle || targetProj.title,
        description: shareDesc,
        tags: shareTags.split(","),
        genre: shareGenre || targetProj.mode2d,
      });
      if (!res.ok) {
        onNotify(res.error || "Could not publish game.");
      } else {
        onNotify(
          res.mode === "cloud"
            ? `Published "${res.game?.title}" to SparkForge Community!`
            : `Saved "${res.game?.title}" locally (sign in to publish globally).`,
        );
        setTab("browse");
        if (res.game) setSelectedId(res.game.id);
      }
    } finally {
      setShareBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={t("communityGalleryTitle")}
        dir={dir}
        data-testid="community-gallery-modal"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#141A26] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-6xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            {activeEntry ? (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Back to gallery"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                <Globe className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold truncate">
                {activeEntry ? activeEntry.project.title : t("communityGalleryTitle")}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {activeEntry
                  ? `${t("authorLabel")}: ${activeEntry.author} · ${activeEntry.project.dimension.toUpperCase()} · ${activeEntry.genre}`
                  : "Browse playable community games, share your builds, follow creators & chat live"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!activeEntry && (
              <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 rounded-xl p-1 gap-1">
                {(
                  [
                    { id: "browse", label: "Browse", icon: Globe },
                    { id: "share", label: "Share Game", icon: Share2 },
                    { id: "creators", label: "Creators", icon: Users },
                    { id: "chat", label: "Live Chat", icon: MessageSquare },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`community-tab-${item.id}`}
                      onClick={() => setTab(item.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        tab === item.id
                          ? "bg-amber-500 text-slate-950"
                          : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeEntry && (
              <DownloadMenu
                project={activeEntry.project}
                authorName={activeEntry.author}
                onImportProject={(proj) => {
                  onImportProject(proj);
                  onClose();
                }}
                onDownloaded={onDownloaded}
                onNotify={onNotify}
                buttonVariant="card"
                testId="gallery-game-download-menu"
              />
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label={t("close")}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Body */}
        <div className="p-5 overflow-y-auto flex-1">
          {activeEntry ? (
            /* GAME DETAIL VIEW + SANDBOXED PLAY + RATING + COMMENTS */
            <div className="space-y-5" data-testid="gallery-game-page">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-950 p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                      {activeEntry.project.dimension === "3d" ? (
                        <Box className="w-4 h-4 text-amber-400" />
                      ) : (
                        <Gamepad2 className="w-4 h-4 text-sky-400" />
                      )}
                      {activeEntry.project.scenes[0]?.name || "Level 1"}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid="community-play-iframe-btn"
                        onClick={() => {
                          const next = !playInline;
                          setPlayInline(next);
                          if (next && activeEntry.record) {
                            void incrementGamePlays(activeEntry.record);
                          }
                        }}
                        className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[11px] hover:bg-emerald-400 inline-flex items-center gap-1"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        {playInline ? "Show Blueprint Preview" : "Play in Sandbox"}
                      </button>
                    </div>
                  </div>

                  {playInline ? (
                    <iframe
                      title={`Play ${activeEntry.project.title}`}
                      sandbox="allow-scripts"
                      srcDoc={activePlayableHtml}
                      data-testid="community-sandbox-iframe"
                      className="w-full h-80 rounded-xl border border-slate-800 bg-slate-950"
                    />
                  ) : (
                    <svg
                      viewBox="0 0 800 420"
                      className="w-full h-64 rounded-xl border border-slate-800"
                      style={{ background: activeEntry.project.scenes[0]?.backgroundColor || "#0f172a" }}
                    >
                      {(activeEntry.project.scenes[0]?.objects ?? []).map((obj) => {
                        const is3D = activeEntry.project.dimension === "3d";
                        const cx = is3D ? obj.x * 22 + 400 : obj.x;
                        const cy = is3D ? obj.z * 14 + 210 : obj.y * 0.8;
                        const w = Math.max(12, is3D ? obj.width * 18 : obj.width * 0.8);
                        const h = Math.max(12, is3D ? obj.depth * 18 : obj.height * 0.8);
                        return obj.kind === "coin" || obj.shape === "sphere" ? (
                          <circle key={obj.id} cx={cx} cy={cy} r={Math.max(7, w / 2)} fill={obj.color} />
                        ) : (
                          <rect key={obj.id} x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={4} fill={obj.color} opacity={0.92} />
                        );
                      })}
                    </svg>
                  )}

                  {/* Engagement Bar: Like + 5-Star Rating + Plays */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (!activeEntry.record) return;
                          toggleGameLike(authUser, activeEntry.record)
                            .then(({ liked }) => {
                              setLikedIds((prev) => {
                                const next = new Set(prev);
                                if (liked) next.add(activeEntry.id);
                                else next.delete(activeEntry.id);
                                return next;
                              });
                              onNotify(liked ? "Liked game!" : "Removed like");
                            })
                            .catch((err) => onNotify(err instanceof Error ? err.message : "Sign in to like"));
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold ${
                          likedIds.has(activeEntry.id)
                            ? "bg-rose-500/20 border-rose-500 text-rose-300"
                            : "bg-slate-900 border-slate-700 text-slate-200 hover:border-rose-400"
                        }`}
                      >
                        <Heart className="w-3.5 h-3.5" />
                        <span>{(activeEntry.record?.likesCount ?? 0) + (likedIds.has(activeEntry.id) ? 1 : 0)}</span>
                      </button>

                      <div className="flex items-center gap-1 text-amber-400">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => {
                              if (!activeEntry.record) return;
                              rateCommunityGame(authUser, activeEntry.record, star)
                                .then(() => onNotify(`Rated ${star}/5 stars!`))
                                .catch((err) => onNotify(err instanceof Error ? err.message : "Sign in to rate"));
                            }}
                            title={`Rate ${star} stars`}
                            className="hover:scale-110 transition-transform"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                activeEntry.record &&
                                activeEntry.record.ratingCount > 0 &&
                                star <= Math.round(activeEntry.record.ratingSum / activeEntry.record.ratingCount)
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-slate-600"
                              }`}
                            />
                          </button>
                        ))}
                        <span className="text-[11px] text-slate-400 ml-1">
                          {activeEntry.record && activeEntry.record.ratingCount > 0
                            ? `${(activeEntry.record.ratingSum / activeEntry.record.ratingCount).toFixed(1)} (${activeEntry.record.ratingCount})`
                            : "Rate"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-slate-400">
                      <span>{activeEntry.record?.playsCount ?? 1} plays</span>
                      <button
                        type="button"
                        onClick={() => setReportOpen((o) => !o)}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-400"
                      >
                        <Flag className="w-3 h-3" /> Report
                      </button>
                      {isAdmin && activeEntry.record && !activeEntry.record.isBuiltin && (
                        <button
                          type="button"
                          onClick={() => {
                            adminHideCommunityGame(authUser, activeEntry.record!.id, !activeEntry.record!.hidden)
                              .then(() => {
                                onNotify("Moderation status updated.");
                                setSelectedId(null);
                              })
                              .catch((err) => onNotify(err instanceof Error ? err.message : "Failed"));
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[11px]"
                        >
                          <EyeOff className="w-3 h-3" />
                          {activeEntry.record.hidden ? "Unhide" : "Hide"}
                        </button>
                      )}
                    </div>
                  </div>

                  {reportOpen && activeEntry.record && (
                    <div className="p-3 rounded-xl bg-slate-900 border border-rose-500/40 flex items-center gap-2">
                      <input
                        type="text"
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        placeholder="Reason for reporting this game..."
                        className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          reportCommunityGame(authUser, activeEntry.record!.id, reportReason)
                            .then(() => {
                              setReportOpen(false);
                              setReportReason("");
                              onNotify("Report submitted for moderation.");
                            })
                            .catch((err) => onNotify(err instanceof Error ? err.message : "Sign in to report"));
                        }}
                        className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-bold"
                      >
                        Submit
                      </button>
                    </div>
                  )}
                </div>

                {/* Details + Comments Column */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#192030] p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => activeEntry.record && setActiveCreatorUid(activeEntry.record.authorUid)}
                      className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 hover:text-amber-500"
                    >
                      <UserIcon className="w-3.5 h-3.5 text-amber-500" />
                      <span>
                        {t("authorLabel")}:{" "}
                        <strong className="text-slate-900 dark:text-white underline-offset-2 hover:underline">
                          {activeEntry.author}
                        </strong>
                      </span>
                    </button>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeEntry.project.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(activeEntry.record?.tags ?? []).map((tg) => (
                        <span key={tg} className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-[10px] font-semibold">
                          #{tg}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onPlayRemixInEditor(activeEntry.project);
                        onClose();
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-semibold text-sm hover:bg-amber-400"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      {t("playAndRemix")}
                    </button>
                  </div>

                  {/* Live Comments */}
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-2">
                    <div className="text-xs font-bold">Comments ({comments.length})</div>
                    <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                      {comments.length === 0 ? (
                        <div className="text-[11px] text-slate-500">Be the first to comment!</div>
                      ) : (
                        comments.map((c) => (
                          <div key={c.id} className="p-2 rounded-lg bg-white dark:bg-slate-900/70 text-xs">
                            <span className="font-semibold text-amber-500">{c.authorName}: </span>
                            <span>{c.text}</span>
                          </div>
                        ))
                      )}
                    </div>
                    <form
                      className="flex gap-1.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!activeEntry.record) return;
                        postGameComment(authUser, authorName || "Creator", activeEntry.record.id, commentText)
                          .then(() => setCommentText(""))
                          .catch((err) => onNotify(err instanceof Error ? err.message : "Sign in to comment"));
                      }}
                    >
                      <input
                        type="text"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder={authUser ? "Write a comment..." : "Sign in to comment..."}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                      />
                      <button
                        type="submit"
                        aria-label="Send Comment"
                        className="px-2.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          ) : tab === "browse" ? (
            /* BROWSE GAMES GRID */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {(["all", "2d", "3d"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFilter(f)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        filter === f
                          ? "bg-amber-500 text-slate-950"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {f === "all" ? `All (${entries.length})` : `${f.toUpperCase()} Games`}
                    </button>
                  ))}
                  <select
                    value={genreFilter}
                    onChange={(e) => setGenreFilter(e.target.value)}
                    aria-label="Filter by genre"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                  >
                    {genres.map((g) => (
                      <option key={g} value={g}>
                        {g === "all" ? "All Genres" : g}
                      </option>
                    ))}
                  </select>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    aria-label="Sort community games"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
                  >
                    <option value="popular">Popular</option>
                    <option value="recent">Recent</option>
                    <option value="top_rated">Top Rated</option>
                  </select>
                </div>

                <div className="relative min-w-[210px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search title, tag, author..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs border border-transparent focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((entry) => (
                  <div
                    key={entry.id}
                    data-testid={`gallery-card-${entry.id}`}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-[#192030] border border-slate-200 dark:border-slate-700 hover:border-amber-500 transition-colors flex flex-col justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(entry.id)}
                      className="text-left space-y-2.5 flex-1"
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span
                          className="px-2 py-0.5 rounded-md uppercase"
                          style={{ background: `${entry.accent}22`, color: entry.accent }}
                        >
                          {entry.project.dimension} · {entry.genre}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <span>♥ {entry.record?.likesCount ?? 0}</span>
                          <span>▶ {entry.record?.playsCount ?? 0}</span>
                        </span>
                      </div>
                      <img
                        src={entry.record?.thumbnail || generateProjectThumbnailSvg(entry.project)}
                        alt={entry.project.title}
                        className="w-full h-28 object-cover rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900"
                      />
                      <div className="font-display font-bold text-base truncate">{entry.project.title}</div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {entry.project.description}
                      </p>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-amber-500" />
                        <span>by {entry.author}</span>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setSelectedId(entry.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {t("play")}
                      </button>
                      <DownloadMenu
                        project={entry.project}
                        authorName={entry.author}
                        onImportProject={(proj) => {
                          onImportProject(proj);
                          onClose();
                        }}
                        onDownloaded={onDownloaded}
                        onNotify={onNotify}
                        buttonVariant="card"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === "share" ? (
            /* SHARE GAME TAB */
            <form onSubmit={handlePublishSubmit} className="max-w-xl mx-auto space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold">Publish Game to Community</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Share a playable build (max 250 KB compact project JSON).
                  </p>
                </div>
                {!authUser && onOpenSignIn && (
                  <button
                    type="button"
                    onClick={onOpenSignIn}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold"
                  >
                    Sign In for Cloud Publish
                  </button>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Select Project</label>
                <select
                  value={shareProjectId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setShareProjectId(nextId);
                    const found = userProjects.find((p) => p.id === nextId);
                    if (found) {
                      setShareTitle(found.title);
                      setShareDesc(found.description);
                      setShareGenre(found.mode2d);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm"
                >
                  {userProjects.length === 0 ? (
                    <option value="">No local projects yet</option>
                  ) : (
                    userProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.dimension.toUpperCase()})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Game Title</label>
                  <input
                    type="text"
                    required
                    value={shareTitle}
                    onChange={(e) => setShareTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Genre</label>
                  <input
                    type="text"
                    value={shareGenre}
                    onChange={(e) => setShareGenre(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Description</label>
                <textarea
                  rows={3}
                  value={shareDesc}
                  onChange={(e) => setShareDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Tags (comma separated, up to 8)</label>
                <input
                  type="text"
                  value={shareTags}
                  onChange={(e) => setShareTags(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={shareBusy || userProjects.length === 0}
                className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                {shareBusy ? "Publishing..." : "Publish Playable Game"}
              </button>
            </form>
          ) : tab === "creators" ? (
            /* CREATORS DIRECTORY */
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {profiles.length === 0 ? (
                  <div className="col-span-full text-center py-10 text-sm text-slate-500">
                    Sign in & publish a game to appear in the Creator Directory!
                  </div>
                ) : (
                  profiles.map((prof) => (
                    <div
                      key={prof.uid}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-[#192030] border border-slate-200 dark:border-slate-700 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-slate-950"
                            style={{ background: prof.avatarColor }}
                          >
                            {prof.displayName[0]?.toUpperCase() || "S"}
                          </div>
                          <div>
                            <div className="font-bold text-sm">{prof.displayName}</div>
                            <div className="text-[11px] text-slate-400">
                              {prof.followersCount} followers · {prof.gamesCount} games
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveCreatorUid(prof.uid)}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-500 text-xs font-semibold"
                        >
                          Profile
                        </button>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{prof.bio}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            /* LIVE CHAT & 1-ON-1 DMs */
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[520px]">
              <div className="lg:col-span-1 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-2 bg-slate-50 dark:bg-[#0E131D]">
                <button
                  type="button"
                  onClick={() => setChatSubTab("global")}
                  className={`px-3 py-2 rounded-lg text-left text-xs font-bold flex items-center gap-2 ${
                    chatSubTab === "global"
                      ? "bg-amber-500 text-slate-950"
                      : "hover:bg-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  <Globe className="w-4 h-4" /> Global Creator Lounge
                </button>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mt-2">
                  Direct Messages
                </div>
                <div className="flex-1 overflow-y-auto space-y-1">
                  {dmThreads.length === 0 ? (
                    <div className="text-[11px] text-slate-500">
                      Click any creator profile to start a 1-on-1 DM.
                    </div>
                  ) : (
                    dmThreads.map((th) => {
                      const otherUid = th.participants.find((id) => id !== authUser?.uid) || "";
                      const otherName = th.participantNames[otherUid] || "Creator";
                      return (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => {
                            setChatSubTab("dms");
                            setActiveDmThreadId(th.id);
                          }}
                          className={`w-full text-left p-2 rounded-lg text-xs ${
                            chatSubTab === "dms" && activeDmThreadId === th.id
                              ? "bg-cyan-500/20 border border-cyan-500/40"
                              : "hover:bg-slate-200 dark:hover:bg-slate-800"
                          }`}
                        >
                          <div className="font-bold truncate">{otherName}</div>
                          <div className="text-[11px] text-slate-400 truncate">{th.lastMessage}</div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="lg:col-span-3 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col bg-slate-50 dark:bg-[#0E131D]">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                  <div className="font-display font-bold text-sm">
                    {chatSubTab === "global" ? "Global Creator Lounge" : "Direct Message"}
                  </div>
                  <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Safe Chat Filter Active
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto py-3 space-y-2">
                  {chatSubTab === "global" ? (
                    globalChat.filter((m) => !blockedUids.includes(m.authorUid)).length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center px-6 text-xs text-slate-500 dark:text-slate-400 space-y-2">
                        <MessageSquare className="w-7 h-7 text-amber-500/70" />
                        <div className="font-semibold text-slate-700 dark:text-slate-300">
                          Welcome to the Global Creator Lounge!
                        </div>
                        <p>
                          No messages yet — share a tip, ask for playtesters, or say hello below.
                        </p>
                      </div>
                    ) : (
                      globalChat
                        .filter((m) => !blockedUids.includes(m.authorUid))
                        .map((m) => (
                          <div key={m.id} className="p-2.5 rounded-xl bg-white dark:bg-[#161D2C] text-xs">
                            <span className="font-bold text-cyan-400">{m.authorName}: </span>
                            <span>{m.text}</span>
                          </div>
                        ))
                    )
                  ) : dmMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-6 text-xs text-slate-500 dark:text-slate-400">
                      Send a direct message below to start chatting.
                    </div>
                  ) : (
                    dmMessages.map((m) => (
                      <div key={m.id} className="p-2.5 rounded-xl bg-white dark:bg-[#161D2C] text-xs">
                        <span className="font-bold text-amber-400">{m.authorName}: </span>
                        <span>{m.text}</span>
                      </div>
                    ))
                  )}
                </div>

                <form
                  className="flex gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chatInput.trim()) return;
                    if (chatSubTab === "global") {
                      sendGlobalChatMessage(authUser, authorName || "Creator", chatInput)
                        .then(() => setChatInput(""))
                        .catch((err) => onNotify(err instanceof Error ? err.message : "Could not send"));
                    } else if (authUser && activeDmThreadId) {
                      sendDmMessage(authUser, authorName || "Creator", activeDmThreadId, chatInput)
                        .then(() => setChatInput(""))
                        .catch((err) => onNotify(err instanceof Error ? err.message : "Could not send DM"));
                    }
                  }}
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => {
                      setChatInput(e.target.value);
                      if (chatSubTab === "dms" && activeDmThreadId) {
                        void setDmTyping(authUser, activeDmThreadId, e.target.value.length > 0);
                      }
                    }}
                    placeholder={
                      chatSubTab === "global"
                        ? "Chat with the SparkForge community..."
                        : "Send a direct message..."
                    }
                    className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Creator Profile Drawer */}
        {activeCreatorProfile && (
          <div className="fixed inset-0 z-[60] bg-slate-950/60 flex justify-end" onClick={() => setActiveCreatorUid(null)}>
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white dark:bg-[#141A26] h-full p-5 border-l border-slate-200 dark:border-slate-800 flex flex-col justify-between overflow-y-auto"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-slate-950 text-lg"
                      style={{ background: activeCreatorProfile.avatarColor }}
                    >
                      {activeCreatorProfile.displayName[0]?.toUpperCase() || "S"}
                    </div>
                    <div>
                      <div className="font-display font-bold text-base">{activeCreatorProfile.displayName}</div>
                      <div className="text-xs text-slate-500">
                        {activeCreatorProfile.followersCount} followers · {activeCreatorProfile.gamesCount} games
                      </div>
                    </div>
                  </div>
                  <button type="button" onClick={() => setActiveCreatorUid(null)} className="p-1.5 rounded-lg hover:bg-slate-800">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300">{activeCreatorProfile.bio}</p>

                <div className="flex flex-wrap gap-1.5">
                  {activeCreatorProfile.badges.map((b) => (
                    <span key={b} className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-400 text-[11px] font-semibold">
                      {b}
                    </span>
                  ))}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      toggleFollowCreator(authUser, activeCreatorProfile.uid)
                        .then(({ following }) => onNotify(following ? "Following creator!" : "Unfollowed creator"))
                        .catch((err) => onNotify(err instanceof Error ? err.message : "Sign in to follow"));
                    }}
                    className="flex-1 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Follow
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!authUser || !authUser.emailVerified) {
                        onNotify("Sign in with a verified account to send DMs.");
                        return;
                      }
                      openOrCreateDmThread(
                        authUser,
                        authorName || "Creator",
                        activeCreatorProfile.uid,
                        activeCreatorProfile.displayName,
                      )
                        .then((tid) => {
                          setActiveCreatorUid(null);
                          setSelectedId(null);
                          setTab("chat");
                          setChatSubTab("dms");
                          setActiveDmThreadId(tid);
                        })
                        .catch((err) => onNotify(err instanceof Error ? err.message : "Could not open DM"));
                    }}
                    className="flex-1 py-2 rounded-xl bg-cyan-500/20 text-cyan-400 font-bold text-xs flex items-center justify-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Message
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = toggleBlockUserUid(activeCreatorProfile.uid);
                    setBlockedUids(next);
                    setActiveCreatorUid(null);
                    onNotify("Updated blocked creators list.");
                  }}
                  className="w-full py-1.5 rounded-xl border border-rose-500/40 text-rose-400 text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Ban className="w-3.5 h-3.5" />
                  {blockedUids.includes(activeCreatorProfile.uid) ? "Unblock Creator" : "Block Creator"}
                </button>
              </div>

              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-4 border-t border-slate-800">
                <ShieldAlert className="w-3.5 h-3.5" /> Public profiles contain no email or private info.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
