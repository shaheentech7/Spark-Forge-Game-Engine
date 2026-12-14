import { User } from "firebase/auth";
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { SparkProject } from "../types/game";
import { GAME_TEMPLATES } from "../templates/presets";
import { db } from "../firebase/client";
import { sanitizeFirestoreId } from "../firebase/projectSync";
import {
  CooldownTracker,
  filterProfanity,
  generateProjectThumbnailSvg,
  validateAndPackCommunityProject,
} from "./moderation";

export const ADMIN_EMAIL = "academyshaheentech@gmail.com";

export interface CommunityGameRecord {
  id: string;
  title: string;
  description: string;
  tags: string[];
  genre: string;
  dimension: "2d" | "3d";
  thumbnail: string;
  projectJson: string;
  project?: SparkProject;
  authorUid: string;
  authorName: string;
  authorAvatar: string;
  likesCount: number;
  ratingSum: number;
  ratingCount: number;
  playsCount: number;
  hidden: boolean;
  createdAtMs: number;
  updatedAtMs: number;
  isBuiltin?: boolean;
}

export interface CommunityProfileRecord {
  uid: string;
  displayName: string;
  bio: string;
  avatarColor: string;
  avatarIcon: string;
  badges: string[];
  followersCount: number;
  followingCount: number;
  gamesCount: number;
  onlineAtMs: number;
  updatedAtMs: number;
}

export interface CommunityCommentRecord {
  id: string;
  gameId: string;
  authorUid: string;
  authorName: string;
  text: string;
  createdAtMs: number;
}

export interface GlobalChatRecord {
  id: string;
  authorUid: string;
  authorName: string;
  authorAvatar: string;
  text: string;
  createdAtMs: number;
}

export interface DmThreadRecord {
  id: string;
  participants: string[];
  participantNames: Record<string, string>;
  lastMessage: string;
  typingUid?: string;
  updatedAtMs: number;
}

export interface DmMessageRecord {
  id: string;
  authorUid: string;
  authorName: string;
  text: string;
  createdAtMs: number;
}

const LOCAL_GAMES_KEY = "sparkforge_community_local_games_v1";
const LOCAL_CHAT_KEY = "sparkforge_community_local_chat_v1";
const BLOCKED_USERS_KEY = "sparkforge_blocked_users_v1";
const cooldown = new CooldownTracker();

function toMs(val: unknown, fallback = Date.now()): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (val && typeof val === "object" && "toMillis" in val && typeof (val as { toMillis: () => number }).toMillis === "function") {
    return (val as { toMillis: () => number }).toMillis();
  }
  return fallback;
}

export function isCommunityAdmin(user: User | null): boolean {
  return Boolean(user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL);
}

export function getBlockedUserUids(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(BLOCKED_USERS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function toggleBlockUserUid(uid: string): string[] {
  const cur = new Set(getBlockedUserUids());
  if (cur.has(uid)) cur.delete(uid);
  else cur.add(uid);
  const list = Array.from(cur);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(BLOCKED_USERS_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }
  return list;
}

export function parseCommunityGameProject(rec: CommunityGameRecord): SparkProject | null {
  if (rec.project) return rec.project;
  try {
    const parsed = JSON.parse(rec.projectJson) as SparkProject;
    if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export function getBuiltinCommunitySeeds(): CommunityGameRecord[] {
  const now = Date.now();
  return GAME_TEMPLATES.map((tpl, idx) => {
    const proj = tpl.create();
    return {
      id: `builtin_${tpl.id}`,
      title: proj.title,
      description: proj.description,
      tags: [tpl.dimension, tpl.genre.toLowerCase(), "featured"],
      genre: tpl.genre,
      dimension: tpl.dimension,
      thumbnail: generateProjectThumbnailSvg(proj),
      projectJson: JSON.stringify(proj),
      project: proj,
      authorUid: "sparkforge_studio",
      authorName: "SparkForge Studio",
      authorAvatar: tpl.accent,
      likesCount: 42 - idx * 4,
      ratingSum: (4.8 * (10 + idx)) | 0,
      ratingCount: 10 + idx,
      playsCount: 380 - idx * 30,
      hidden: false,
      createdAtMs: now - (idx + 1) * 86_400_000,
      updatedAtMs: now - (idx + 1) * 86_400_000,
      isBuiltin: true,
    };
  });
}

function loadLocalPublishedGames(): CommunityGameRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_GAMES_KEY);
    return raw ? (JSON.parse(raw) as CommunityGameRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalPublishedGames(games: CommunityGameRecord[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_GAMES_KEY, JSON.stringify(games.slice(0, 30)));
  } catch {
    // ignore
  }
}

export function subscribeCommunityGames(
  onUpdate: (games: CommunityGameRecord[]) => void,
  includeHidden = false,
): () => void {
  const seeds = getBuiltinCommunitySeeds();
  const emitMerged = (cloudList: CommunityGameRecord[]) => {
    const locals = loadLocalPublishedGames();
    const map = new Map<string, CommunityGameRecord>();
    for (const s of seeds) map.set(s.id, s);
    for (const l of locals) map.set(l.id, l);
    for (const c of cloudList) map.set(c.id, c);
    const merged = Array.from(map.values()).filter((g) => includeHidden || !g.hidden);
    onUpdate(merged);
  };

  emitMerged([]);

  try {
    const q = includeHidden
      ? query(collection(db, "community_games"), orderBy("updatedAt", "desc"), limit(80))
      : query(collection(db, "community_games"), where("hidden", "==", false), orderBy("updatedAt", "desc"), limit(80));
    return onSnapshot(
      q,
      (snap) => {
        const list: CommunityGameRecord[] = [];
        snap.forEach((d) => {
          const v = d.data() as Record<string, unknown>;
          list.push({
            id: d.id,
            title: String(v.title || "Untitled Game"),
            description: String(v.description || ""),
            tags: Array.isArray(v.tags) ? (v.tags as string[]) : [],
            genre: String(v.genre || "Arcade"),
            dimension: v.dimension === "3d" ? "3d" : "2d",
            thumbnail: String(v.thumbnail || ""),
            projectJson: String(v.projectJson || "{}"),
            authorUid: String(v.authorUid || ""),
            authorName: String(v.authorName || "Creator"),
            authorAvatar: String(v.authorAvatar || "#22d3ee"),
            likesCount: Number(v.likesCount || 0),
            ratingSum: Number(v.ratingSum || 0),
            ratingCount: Number(v.ratingCount || 0),
            playsCount: Number(v.playsCount || 0),
            hidden: Boolean(v.hidden),
            createdAtMs: toMs(v.createdAt),
            updatedAtMs: toMs(v.updatedAt),
          });
        });
        emitMerged(list);
      },
      () => {
        emitMerged([]);
      },
    );
  } catch {
    return () => {};
  }
}

export async function publishCommunityGame(
  user: User | null,
  authorName: string,
  project: SparkProject,
  meta: {
    title: string;
    description: string;
    tags: string[];
    genre: string;
    thumbnail?: string;
  },
): Promise<{ ok: boolean; game?: CommunityGameRecord; error?: string; mode: "cloud" | "local" }> {
  const gate = cooldown.canRun("publish_game", 5000);
  if (!gate.ok) {
    return {
      ok: false,
      error: `Please wait ${Math.ceil(gate.remainingMs / 1000)}s before publishing again.`,
      mode: "local",
    };
  }

  const packed = validateAndPackCommunityProject(project, meta);
  if (!packed.ok) {
    return { ok: false, error: packed.error, mode: "local" };
  }

  const gameId = sanitizeFirestoreId(`cg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, "cg");
  const cleanAuthor = (authorName.trim() || "Spark Creator").slice(0, 60);

  if (user && user.emailVerified) {
    try {
      const ref = doc(db, "community_games", gameId);
      await setDoc(ref, {
        id: gameId,
        title: packed.title,
        description: packed.description,
        tags: packed.tags,
        genre: packed.genre,
        dimension: project.dimension === "3d" ? "3d" : "2d",
        thumbnail: packed.thumbnail,
        projectJson: packed.projectJson,
        authorUid: user.uid,
        authorName: cleanAuthor,
        authorAvatar: "#22d3ee",
        likesCount: 0,
        ratingSum: 0,
        ratingCount: 0,
        playsCount: 0,
        hidden: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await upsertCommunityProfile(user, { displayName: cleanAuthor, incrementGames: true });
      const record: CommunityGameRecord = {
        id: gameId,
        title: packed.title,
        description: packed.description,
        tags: packed.tags,
        genre: packed.genre,
        dimension: project.dimension === "3d" ? "3d" : "2d",
        thumbnail: packed.thumbnail,
        projectJson: packed.projectJson,
        authorUid: user.uid,
        authorName: cleanAuthor,
        authorAvatar: "#22d3ee",
        likesCount: 0,
        ratingSum: 0,
        ratingCount: 0,
        playsCount: 0,
        hidden: false,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      return { ok: true, game: record, mode: "cloud" };
    } catch {
      // Fall back cleanly to local storage cache if offline/rules blocked
    }
  }

  const localRecord: CommunityGameRecord = {
    id: gameId,
    title: packed.title,
    description: packed.description,
    tags: packed.tags,
    genre: packed.genre,
    dimension: project.dimension === "3d" ? "3d" : "2d",
    thumbnail: packed.thumbnail,
    projectJson: packed.projectJson,
    authorUid: user?.uid || "local_creator",
    authorName: cleanAuthor,
    authorAvatar: "#22d3ee",
    likesCount: 0,
    ratingSum: 0,
    ratingCount: 0,
    playsCount: 0,
    hidden: false,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
  const existingLocals = loadLocalPublishedGames();
  saveLocalPublishedGames([localRecord, ...existingLocals]);
  return { ok: true, game: localRecord, mode: "local" };
}

export async function toggleGameLike(
  user: User | null,
  game: CommunityGameRecord,
): Promise<{ liked: boolean }> {
  if (game.isBuiltin) return { liked: true };
  if (!user || !user.emailVerified) {
    throw new Error("Sign in with a verified account to like community games.");
  }
  const likeId = sanitizeFirestoreId(`${game.id}_${user.uid}`, "like");
  const likeRef = doc(db, "community_game_likes", likeId);
  const gameRef = doc(db, "community_games", game.id);
  const snap = await getDoc(likeRef);
  if (snap.exists()) {
    await deleteDoc(likeRef);
    await updateDoc(gameRef, { likesCount: increment(-1), updatedAt: serverTimestamp() });
    return { liked: false };
  }
  await setDoc(likeRef, {
    id: likeId,
    gameId: game.id,
    userUid: user.uid,
    createdAt: serverTimestamp(),
  });
  await updateDoc(gameRef, { likesCount: increment(1), updatedAt: serverTimestamp() });
  return { liked: true };
}

export async function rateCommunityGame(
  user: User | null,
  game: CommunityGameRecord,
  stars: number,
): Promise<void> {
  if (game.isBuiltin) return;
  if (!user || !user.emailVerified) {
    throw new Error("Sign in with a verified account to rate games.");
  }
  const cleanStars = Math.max(1, Math.min(5, Math.round(stars)));
  const ratingId = sanitizeFirestoreId(`${game.id}_${user.uid}`, "rat");
  const ref = doc(db, "community_game_ratings", ratingId);
  const gameRef = doc(db, "community_games", game.id);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const prev = Number(snap.data().rating || 0);
    await updateDoc(ref, { rating: cleanStars, updatedAt: serverTimestamp() });
    await updateDoc(gameRef, {
      ratingSum: increment(cleanStars - prev),
      updatedAt: serverTimestamp(),
    });
  } else {
    await setDoc(ref, {
      id: ratingId,
      gameId: game.id,
      userUid: user.uid,
      rating: cleanStars,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(gameRef, {
      ratingSum: increment(cleanStars),
      ratingCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }
}

export async function incrementGamePlays(game: CommunityGameRecord): Promise<void> {
  if (game.isBuiltin) return;
  try {
    await updateDoc(doc(db, "community_games", game.id), {
      playsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // ignore if offline or guest
  }
}

export function subscribeGameComments(
  gameId: string,
  onComments: (comments: CommunityCommentRecord[]) => void,
): () => void {
  if (gameId.startsWith("builtin_")) {
    onComments([]);
    return () => {};
  }
  try {
    const q = query(
      collection(db, "community_games", gameId, "comments"),
      orderBy("createdAt", "desc"),
      limit(40),
    );
    return onSnapshot(
      q,
      (snap) => {
        const list: CommunityCommentRecord[] = [];
        snap.forEach((d) => {
          const v = d.data() as Record<string, unknown>;
          list.push({
            id: d.id,
            gameId,
            authorUid: String(v.authorUid || ""),
            authorName: String(v.authorName || "Creator"),
            text: String(v.text || ""),
            createdAtMs: toMs(v.createdAt),
          });
        });
        onComments(list);
      },
      () => onComments([]),
    );
  } catch {
    onComments([]);
    return () => {};
  }
}

export async function postGameComment(
  user: User | null,
  authorName: string,
  gameId: string,
  rawText: string,
): Promise<void> {
  if (!user || !user.emailVerified) {
    throw new Error("Sign in with a verified account to post comments.");
  }
  const gate = cooldown.canRun(`comment_${gameId}`, 3000);
  if (!gate.ok) {
    throw new Error(`Wait ${Math.ceil(gate.remainingMs / 1000)}s before commenting again.`);
  }
  const text = filterProfanity(rawText.trim()).slice(0, 400);
  if (!text) throw new Error("Comment cannot be empty.");
  const cid = sanitizeFirestoreId(`cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, "cmt");
  await setDoc(doc(db, "community_games", gameId, "comments", cid), {
    id: cid,
    gameId,
    authorUid: user.uid,
    authorName: authorName.trim().slice(0, 60) || "Spark Creator",
    text,
    createdAt: serverTimestamp(),
  });
}

export async function reportCommunityGame(
  user: User | null,
  gameId: string,
  reason: string,
): Promise<void> {
  if (!user) throw new Error("Sign in to submit a report.");
  const clean = filterProfanity(reason.trim()).slice(0, 300);
  if (clean.length < 3) throw new Error("Please enter a short reason.");
  const rid = sanitizeFirestoreId(`rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, "rep");
  await setDoc(doc(db, "community_reports", rid), {
    id: rid,
    gameId,
    reporterUid: user.uid,
    reason: clean,
    createdAt: serverTimestamp(),
  });
}

export async function adminHideCommunityGame(
  user: User | null,
  gameId: string,
  hidden: boolean,
): Promise<void> {
  if (!isCommunityAdmin(user)) throw new Error("Moderator permissions required.");
  await updateDoc(doc(db, "community_games", gameId), {
    hidden,
    updatedAt: serverTimestamp(),
  });
}

export async function upsertCommunityProfile(
  user: User,
  opts: {
    displayName?: string;
    bio?: string;
    avatarColor?: string;
    avatarIcon?: string;
    incrementGames?: boolean;
  },
): Promise<void> {
  if (!user.emailVerified) return;
  const uid = sanitizeFirestoreId(user.uid, "usr");
  const ref = doc(db, "community_profiles", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      uid,
      displayName: (opts.displayName || user.displayName || "Spark Creator").slice(0, 60),
      bio: (opts.bio || "Building worlds with SparkForge!").slice(0, 280),
      avatarColor: opts.avatarColor || "#22d3ee",
      avatarIcon: opts.avatarIcon || "sparkles",
      badges: ["Creator"],
      followersCount: 0,
      followingCount: 0,
      gamesCount: opts.incrementGames ? 1 : 0,
      onlineAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    const patch: Record<string, unknown> = {
      onlineAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (opts.displayName) patch.displayName = opts.displayName.slice(0, 60);
    if (opts.bio !== undefined) patch.bio = filterProfanity(opts.bio).slice(0, 280);
    if (opts.avatarColor) patch.avatarColor = opts.avatarColor.slice(0, 24);
    if (opts.avatarIcon) patch.avatarIcon = opts.avatarIcon.slice(0, 32);
    if (opts.incrementGames) patch.gamesCount = increment(1);
    await updateDoc(ref, patch);
  }
}

export function subscribeCommunityProfiles(
  onProfiles: (profiles: CommunityProfileRecord[]) => void,
): () => void {
  try {
    const q = query(collection(db, "community_profiles"), orderBy("updatedAt", "desc"), limit(50));
    return onSnapshot(
      q,
      (snap) => {
        const list: CommunityProfileRecord[] = [];
        snap.forEach((d) => {
          const v = d.data() as Record<string, unknown>;
          list.push({
            uid: String(v.uid || d.id),
            displayName: String(v.displayName || "Spark Creator"),
            bio: String(v.bio || ""),
            avatarColor: String(v.avatarColor || "#22d3ee"),
            avatarIcon: String(v.avatarIcon || "sparkles"),
            badges: Array.isArray(v.badges) ? (v.badges as string[]) : [],
            followersCount: Number(v.followersCount || 0),
            followingCount: Number(v.followingCount || 0),
            gamesCount: Number(v.gamesCount || 0),
            onlineAtMs: toMs(v.onlineAt, 0),
            updatedAtMs: toMs(v.updatedAt),
          });
        });
        onProfiles(list);
      },
      () => onProfiles([]),
    );
  } catch {
    return () => {};
  }
}

export async function toggleFollowCreator(
  user: User | null,
  targetUid: string,
): Promise<{ following: boolean }> {
  if (!user || !user.emailVerified) {
    throw new Error("Sign in with a verified account to follow creators.");
  }
  if (targetUid === user.uid) throw new Error("You cannot follow yourself.");
  const followId = sanitizeFirestoreId(`${user.uid}_${targetUid}`, "fol");
  const followRef = doc(db, "community_follows", followId);
  const targetProfileRef = doc(db, "community_profiles", targetUid);
  const snap = await getDoc(followRef);
  if (snap.exists()) {
    await deleteDoc(followRef);
    await updateDoc(targetProfileRef, { followersCount: increment(-1), updatedAt: serverTimestamp() }).catch(() => {});
    return { following: false };
  }
  await setDoc(followRef, {
    id: followId,
    followerUid: user.uid,
    targetUid,
    createdAt: serverTimestamp(),
  });
  await updateDoc(targetProfileRef, { followersCount: increment(1), updatedAt: serverTimestamp() }).catch(() => {});
  return { following: true };
}

export function subscribeGlobalChat(
  user: User | null,
  onMessages: (msgs: GlobalChatRecord[]) => void,
): () => void {
  const loadLocal = (): GlobalChatRecord[] => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(LOCAL_CHAT_KEY);
      return raw ? (JSON.parse(raw) as GlobalChatRecord[]) : [];
    } catch {
      return [];
    }
  };

  if (!user) {
    onMessages(loadLocal());
    return () => {};
  }

  try {
    const q = query(collection(db, "global_chat"), orderBy("createdAt", "desc"), limit(60));
    return onSnapshot(
      q,
      (snap) => {
        const list: GlobalChatRecord[] = [];
        snap.forEach((d) => {
          const v = d.data() as Record<string, unknown>;
          list.push({
            id: d.id,
            authorUid: String(v.authorUid || ""),
            authorName: String(v.authorName || "Creator"),
            authorAvatar: String(v.authorAvatar || "#22d3ee"),
            text: String(v.text || ""),
            createdAtMs: toMs(v.createdAt),
          });
        });
        list.reverse();
        onMessages(list);
      },
      () => onMessages(loadLocal()),
    );
  } catch {
    onMessages(loadLocal());
    return () => {};
  }
}

export async function sendGlobalChatMessage(
  user: User | null,
  authorName: string,
  rawText: string,
): Promise<void> {
  const gate = cooldown.canRun("global_chat", 1500);
  if (!gate.ok) {
    throw new Error(`Slow down! Wait ${Math.ceil(gate.remainingMs / 1000)}s.`);
  }
  const text = filterProfanity(rawText.trim()).slice(0, 400);
  if (!text) throw new Error("Message cannot be empty.");
  const mid = sanitizeFirestoreId(`msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, "msg");
  const cleanAuthor = authorName.trim().slice(0, 60) || "Creator";

  if (user && user.emailVerified) {
    await setDoc(doc(db, "global_chat", mid), {
      id: mid,
      authorUid: user.uid,
      authorName: cleanAuthor,
      authorAvatar: "#22d3ee",
      text,
      createdAt: serverTimestamp(),
    });
    return;
  }

  // Local fallback chat log when signed out
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(LOCAL_CHAT_KEY);
      const list = raw ? (JSON.parse(raw) as GlobalChatRecord[]) : [];
      const next = [
        ...list.slice(-39),
        {
          id: mid,
          authorUid: "guest",
          authorName: `${cleanAuthor} (Local)`,
          authorAvatar: "#94a3b8",
          text,
          createdAtMs: Date.now(),
        },
      ];
      window.localStorage.setItem(LOCAL_CHAT_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
}

export function subscribeDmThreads(
  user: User | null,
  onThreads: (threads: DmThreadRecord[]) => void,
): () => void {
  if (!user) {
    onThreads([]);
    return () => {};
  }
  try {
    const q = query(
      collection(db, "dm_threads"),
      where("participants", "array-contains", user.uid),
      limit(30),
    );
    return onSnapshot(
      q,
      (snap) => {
        const list: DmThreadRecord[] = [];
        snap.forEach((d) => {
          const v = d.data() as Record<string, unknown>;
          list.push({
            id: d.id,
            participants: Array.isArray(v.participants) ? (v.participants as string[]) : [],
            participantNames:
              v.participantNames && typeof v.participantNames === "object"
                ? (v.participantNames as Record<string, string>)
                : {},
            lastMessage: String(v.lastMessage || ""),
            typingUid: typeof v.typingUid === "string" ? v.typingUid : undefined,
            updatedAtMs: toMs(v.updatedAt),
          });
        });
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        onThreads(list);
      },
      () => onThreads([]),
    );
  } catch {
    return () => {};
  }
}

export async function openOrCreateDmThread(
  user: User,
  myName: string,
  targetUid: string,
  targetName: string,
): Promise<string> {
  if (!user.emailVerified) throw new Error("Verified sign-in required for DMs.");
  const pair = [user.uid, targetUid].sort();
  const threadId = sanitizeFirestoreId(`dm_${pair[0].slice(0, 18)}_${pair[1].slice(0, 18)}`, "dm");
  const ref = doc(db, "dm_threads", threadId);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      id: threadId,
      participants: pair,
      participantNames: {
        [user.uid]: myName.slice(0, 60) || "Creator",
        [targetUid]: targetName.slice(0, 60) || "Creator",
      },
      lastMessage: "Started conversation",
      updatedAt: serverTimestamp(),
    });
  }
  return threadId;
}

export function subscribeDmMessages(
  threadId: string | null,
  onMessages: (msgs: DmMessageRecord[]) => void,
): () => void {
  if (!threadId) {
    onMessages([]);
    return () => {};
  }
  try {
    const q = query(
      collection(db, "dm_threads", threadId, "messages"),
      orderBy("createdAt", "desc"),
      limit(50),
    );
    return onSnapshot(
      q,
      (snap) => {
        const list: DmMessageRecord[] = [];
        snap.forEach((d) => {
          const v = d.data() as Record<string, unknown>;
          list.push({
            id: d.id,
            authorUid: String(v.authorUid || ""),
            authorName: String(v.authorName || "Creator"),
            text: String(v.text || ""),
            createdAtMs: toMs(v.createdAt),
          });
        });
        list.reverse();
        onMessages(list);
      },
      () => onMessages([]),
    );
  } catch {
    return () => {};
  }
}

export async function sendDmMessage(
  user: User,
  authorName: string,
  threadId: string,
  rawText: string,
): Promise<void> {
  if (!user.emailVerified) throw new Error("Verified sign-in required for DMs.");
  const text = filterProfanity(rawText.trim()).slice(0, 400);
  if (!text) return;
  const mid = sanitizeFirestoreId(`dmm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, "dmm");
  await setDoc(doc(db, "dm_threads", threadId, "messages", mid), {
    id: mid,
    authorUid: user.uid,
    authorName: authorName.slice(0, 60) || "Creator",
    text,
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, "dm_threads", threadId), {
    lastMessage: text.slice(0, 240),
    typingUid: "",
    updatedAt: serverTimestamp(),
  });
}

export async function setDmTyping(user: User | null, threadId: string | null, isTyping: boolean) {
  if (!user || !user.emailVerified || !threadId) return;
  try {
    await updateDoc(doc(db, "dm_threads", threadId), {
      typingUid: isTyping ? user.uid : "",
      updatedAt: serverTimestamp(),
    });
  } catch {
    // ignore typing update failures
  }
}
